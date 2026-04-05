import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId, buildStatsForRange } from "@/lib/aggregates";
import { getTodayTotals } from "@/lib/today";
import { updateAndGetAvatarState, getStoredAvatarState } from "@/lib/avatar";
import { startOfDay, addDays } from "@/lib/date-utils";
import {
  classifyIntent,
  parseMealFromTranscript,
  sumParsedMeal,
  coachReply,
  nutritionAdvisorReply,
} from "@/lib/claude";
import type { AppMode, ParsedBloodReport, LabValue, DayBreakdown } from "@/lib/claude";
import { updateGameAfterMeal } from "@/lib/streaks";
import { BADGE_MAP } from "@/lib/badges";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { message?: string; childId?: string; mode?: string };
    const message = body.message?.trim();
    if (!message) {
      return NextResponse.json({ error: "message required" }, { status: 400 });
    }

    const childId = body.childId ?? (await getDefaultChildId());
    const child = await prisma.child.findUnique({ where: { id: childId } });
    if (!child) {
      return NextResponse.json({ error: "Child not found" }, { status: 404 });
    }

    const mode = (body.mode ?? child.mode ?? "kid") as AppMode;

    const [today, avatar, intentResult] = await Promise.all([
      getTodayTotals(childId),
      getStoredAvatarState(childId),
      classifyIntent(message),
    ]);

    const { intent, days, periodLabel } = intentResult;

    const latestReport = await prisma.bloodReport.findFirst({
      where: { childId },
      orderBy: { uploadedAt: "desc" },
    });

    let deficiencies: string[] = [];
    if (latestReport) {
      try {
        const labData = JSON.parse(latestReport.labJson) as ParsedBloodReport;
        deficiencies = labData.labValues
          .filter((v: LabValue) => v.flag === "low" || v.flag === "high")
          .map((v: LabValue) => `${v.testName}: ${v.value} ${v.unit} (${v.flag}, ref: ${v.referenceRange})`);
      } catch {
        // skip
      }
    }

    const targetCaloriesPerDay = Math.round(child.demoWeightKg * 55);
    const remainingCaloriesToday = Math.max(
      0,
      targetCaloriesPerDay - today.caloriesIn + Math.round(today.totalBurnEstimate * 0.3),
    );

    let reply: string;
    let mealLogged = false;
    let gameUpdate = null;
    let overrideAvatar: { stateKey: string; transitionHint: string } | null = null;

    if (intent === "log_meal") {
      const parsed = await parseMealFromTranscript(message);
      const sums = sumParsedMeal(parsed);

      const junkKeywords = /\b(coke|pepsi|soda|cola|sprite|fanta|mountain dew|candy|gummy|skittles|m&m|chocolate bar|chips|cheetos|doritos|lays|donut|doughnut|cake|brownie|cookie|ice cream|sundae|milkshake|fries|french fries|pizza|burger|cheeseburger|hot dog|corn dog|nuggets|fried chicken|nachos|cupcake|pastry|pop tart|energy drink|redbull|monster|juice box|frappuccino|slushie|slurpee|oreo|twix|snickers|kit kat|waffle house|mcdonalds|kfc|taco bell|wendys)\b/i;
      const highSugarOrFat = parsed.flags.high_sat_fat || (sums.carbsG > 50 && sums.fiberG < 2 && sums.proteinG < 5);
      const mealIsJunk = junkKeywords.test(message) || highSugarOrFat;

      await prisma.mealLog.create({
        data: {
          childId,
          rawTranscript: message,
          parsedJson: JSON.stringify(parsed),
          calories: sums.calories,
          proteinG: sums.proteinG,
          carbsG: sums.carbsG,
          fatG: sums.fatG,
          satFatG: sums.satFatG,
          fiberG: sums.fiberG,
          sodiumMg: sums.sodiumMg,
          vitaminAMcg: sums.vitaminAMcg,
          vitaminCMg: sums.vitaminCMg,
          vitaminDMcg: sums.vitaminDMcg,
          calciumMg: sums.calciumMg,
          ironMg: sums.ironMg,
          confidence: parsed.confidence,
          isJunk: mealIsJunk,
        },
      });
      mealLogged = true;

      if (mode === "kid") {
        gameUpdate = await updateGameAfterMeal(childId, sums);
      }

      const postMealAvatar = await updateAndGetAvatarState(childId, {
        rawTranscript: message,
        calories: sums.calories,
        proteinG: sums.proteinG,
        carbsG: sums.carbsG,
        fatG: sums.fatG,
        satFatG: sums.satFatG,
        fiberG: sums.fiberG,
        isJunk: mealIsJunk,
      });
      overrideAvatar = postMealAvatar;

      reply = await coachReply({
        childName: child.name,
        todayIn: today.caloriesIn + sums.calories,
        todayBurn: today.totalBurnEstimate,
        lastMealSummary: `${message.slice(0, 120)} (~${Math.round(sums.calories)} kcal)`,
        avatarState: postMealAvatar.stateKey,
        mealIsJunk,
        mode,
        streak: gameUpdate?.currentStreak,
        newBadges: gameUpdate?.newBadges.map((id) => BADGE_MAP.get(id)?.name ?? id),
      });
    } else if (intent === "ask_nutrition") {
      const rangeEnd = startOfDay(new Date());
      const rangeStart = addDays(rangeEnd, -(days - 1));
      const { days: rangedDays } = await buildStatsForRange(childId, rangeStart, rangeEnd);

      const dayBreakdown: DayBreakdown[] = rangedDays.map((d) => ({
        date: d.date,
        caloriesIn: d.caloriesIn,
        proteinG: d.proteinG,
        carbsG: d.carbsG,
        fatG: d.fatG,
        fiberG: d.fiberG,
        sodiumMg: d.sodiumMg,
        satFatG: d.satFatG,
        totalBurnEstimate: d.totalBurnEstimate,
        steps: d.steps,
        exerciseMinutes: d.exerciseMinutes,
      }));

      const n = dayBreakdown.length || 1;
      const totals = {
        caloriesIn: dayBreakdown.reduce((s, d) => s + d.caloriesIn, 0),
        caloriesBurned: dayBreakdown.reduce((s, d) => s + d.totalBurnEstimate, 0),
        proteinG: dayBreakdown.reduce((s, d) => s + d.proteinG, 0),
        carbsG: dayBreakdown.reduce((s, d) => s + d.carbsG, 0),
        fatG: dayBreakdown.reduce((s, d) => s + d.fatG, 0),
        fiberG: dayBreakdown.reduce((s, d) => s + d.fiberG, 0),
        sodiumMg: dayBreakdown.reduce((s, d) => s + d.sodiumMg, 0),
        satFatG: dayBreakdown.reduce((s, d) => s + d.satFatG, 0),
        steps: dayBreakdown.reduce((s, d) => s + d.steps, 0),
        exerciseMinutes: dayBreakdown.reduce((s, d) => s + d.exerciseMinutes, 0),
      };

      const dailyAvg = {
        caloriesIn: totals.caloriesIn / n,
        caloriesBurned: totals.caloriesBurned / n,
        proteinG: totals.proteinG / n,
        carbsG: totals.carbsG / n,
        fatG: totals.fatG / n,
      };

      reply = await nutritionAdvisorReply({
        childName: child.name,
        question: message,
        periodLabel,
        days,
        mode,
        totals,
        dailyAvg,
        remainingCaloriesToday,
        dayBreakdown,
        deficiencies,
        avatarState: avatar.stateKey,
        targetCaloriesPerDay,
      });
    } else {
      reply = await coachReply({
        childName: child.name,
        todayIn: today.caloriesIn,
        todayBurn: today.totalBurnEstimate,
        lastMealSummary: today.meals[0]
          ? `${today.meals[0].rawTranscript.slice(0, 120)} (~${Math.round(today.meals[0].calories)} kcal)`
          : "Nothing logged yet today!",
        avatarState: avatar.stateKey,
        mode,
      });
    }

    const updatedAvatar = overrideAvatar ?? avatar;

    return NextResponse.json({
      message: reply,
      intent,
      periodLabel,
      days,
      avatar: updatedAvatar,
      mealLogged,
      gameUpdate,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
