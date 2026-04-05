import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";
import { generateWearableDays, type ScenarioName } from "@/lib/mock-watch/generate";
import { startOfDay } from "@/lib/date-utils";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      childId?: string;
      scenario?: ScenarioName;
      days?: number;
      seed?: number;
    };
    const childId = body.childId ?? (await getDefaultChildId());
    const scenario = body.scenario ?? "average";
    const numDays = Math.min(Math.max(body.days ?? 14, 7), 60);
    const seed = body.seed ?? Math.floor(Math.random() * 1e6);

    await prisma.wearableDay.deleteMany({ where: { childId } });
    const end = startOfDay(new Date());
    const gen = generateWearableDays(childId, scenario, numDays, end, seed);
    await prisma.wearableDay.createMany({
      data: gen.map((d) => ({ ...d, childId })),
    });
    const rows = await prisma.wearableDay.findMany({
      where: { childId },
      orderBy: { date: "asc" },
    });
    return NextResponse.json({ ok: true, scenario, seed, count: rows.length });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
