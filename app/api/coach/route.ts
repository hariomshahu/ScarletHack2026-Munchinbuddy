import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";
import { getTodayTotals } from "@/lib/today";
import { getStoredAvatarState } from "@/lib/avatar";
import { coachReply } from "@/lib/claude";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { childId?: string; lastMealTranscript?: string };
    const childId = body.childId ?? (await getDefaultChildId());
    const child = await prisma.child.findUnique({ where: { id: childId } });
    if (!child) {
      return NextResponse.json({ error: "Child not found" }, { status: 404 });
    }
    const today = await getTodayTotals(childId);
    const avatar = await getStoredAvatarState(childId);

    let lastSummary: string;
    if (body.lastMealTranscript) {
      const match = today.meals.find((m) => m.rawTranscript === body.lastMealTranscript);
      lastSummary = match
        ? `${match.rawTranscript.slice(0, 120)} (~${Math.round(match.calories)} kcal)`
        : `${body.lastMealTranscript.slice(0, 120)}`;
    } else {
      const last = today.meals[0];
      lastSummary = last
        ? `${last.rawTranscript.slice(0, 120)} (~${Math.round(last.calories)} kcal)`
        : "Nothing logged yet today — tell me what you ate!";
    }

    const message = await coachReply({
      childName: child.name,
      todayIn: today.caloriesIn,
      todayBurn: today.totalBurnEstimate,
      lastMealSummary: lastSummary,
      avatarState: avatar.stateKey,
    });

    return NextResponse.json({ message, avatar });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
