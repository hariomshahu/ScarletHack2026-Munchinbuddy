import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId, buildStatsForRange, DATA_QUALITY_NOTES } from "@/lib/aggregates";
import { reportNarrative } from "@/lib/claude";
import { startOfDay, addDays } from "@/lib/date-utils";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      childId?: string;
      audience?: "family" | "pediatrician";
      period?: "week" | "month";
      force?: boolean;
    };
    const childId = body.childId ?? (await getDefaultChildId());
    const audience = body.audience ?? "family";
    const period = body.period ?? "week";
    const end = startOfDay(new Date());
    const start = period === "month" ? addDays(end, -29) : addDays(end, -6);

    const [child, { days, totals }, latestBloodReport] = await Promise.all([
      prisma.child.findUnique({ where: { id: childId }, select: { name: true, demoWeightKg: true } }),
      buildStatsForRange(childId, start, end),
      prisma.bloodReport.findFirst({ where: { childId }, orderBy: { uploadedAt: "desc" } }),
    ]);

    const weightKg = child?.demoWeightKg ?? 32;
    const targetCalories = Math.round(weightKg * 55);

    const recommended = {
      calories: targetCalories,
      proteinG: Math.round(weightKg * 1.0),
      carbsG: Math.round((targetCalories * 0.55) / 4),
      fatG: Math.round((targetCalories * 0.30) / 9),
      satFatG: Math.round((targetCalories * 0.08) / 9),
      fiberG: 25,
      sodiumMg: 1500,
      vitaminAMcg: 500,
      vitaminCMg: 35,
      vitaminDMcg: 15,
      calciumMg: 1000,
      ironMg: 10,
    };

    let bloodFlags: { testName: string; value: number | string; unit: string; flag: string; referenceRange: string }[] = [];
    if (latestBloodReport) {
      try {
        const lab = JSON.parse(latestBloodReport.labJson) as { labValues: typeof bloodFlags };
        bloodFlags = lab.labValues.filter((v) => v.flag === "low" || v.flag === "high");
      } catch { /* skip */ }
    }

    const statsPayload = {
      period,
      start: start.toISOString(),
      end: end.toISOString(),
      childName: child?.name ?? "Child",
      weightKg,
      recommended,
      bloodFlags,
      days,
      totals,
    };

    if (!body.force) {
      const cached = await prisma.report.findFirst({
        where: { childId, audience, period, start, end },
        orderBy: { generatedAt: "desc" },
      });
      if (cached && Date.now() - cached.generatedAt.getTime() < 1000 * 60 * 30) {
        return NextResponse.json({
          cached: true,
          report: cached,
          stats: JSON.parse(cached.statsJson),
        });
      }
    }

    const limitations = DATA_QUALITY_NOTES;
    const summaryMarkdown = await reportNarrative({
      audience,
      statsJson: statsPayload,
      limitations,
    });

    const report = await prisma.report.create({
      data: {
        childId,
        period,
        start,
        end,
        audience,
        summaryMarkdown,
        statsJson: JSON.stringify(statsPayload),
        dataQualityNotes: limitations,
      },
    });

    return NextResponse.json({
      cached: false,
      report,
      stats: statsPayload,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
