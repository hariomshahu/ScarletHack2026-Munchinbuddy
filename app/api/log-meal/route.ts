import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";
import { parseMealFromTranscript, sumParsedMeal } from "@/lib/claude";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      transcript?: string;
      childId?: string;
    };
    const transcript = body.transcript?.trim();
    if (!transcript) {
      return NextResponse.json({ error: "transcript required" }, { status: 400 });
    }
    const childId = body.childId ?? (await getDefaultChildId());
    const parsed = await parseMealFromTranscript(transcript);
    const sums = sumParsedMeal(parsed);

    const meal = await prisma.mealLog.create({
      data: {
        childId,
        rawTranscript: transcript,
        parsedJson: JSON.stringify(parsed),
        calories: sums.calories,
        proteinG: sums.proteinG,
        carbsG: sums.carbsG,
        fatG: sums.fatG,
        satFatG: sums.satFatG,
        fiberG: sums.fiberG,
        sodiumMg: sums.sodiumMg,
        confidence: parsed.confidence,
      },
    });

    return NextResponse.json({ meal, parsed });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
