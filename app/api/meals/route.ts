import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const childId = searchParams.get("childId") ?? (await getDefaultChildId());
    const limit = Math.min(Number(searchParams.get("limit")) || 50, 200);

    const [child, meals, wearableDays] = await Promise.all([
      prisma.child.findUnique({ where: { id: childId }, select: { name: true, demoWeightKg: true } }),
      prisma.mealLog.findMany({ where: { childId }, orderBy: { createdAt: "desc" }, take: limit }),
      prisma.wearableDay.findMany({
        where: { childId },
        orderBy: { date: "desc" },
        take: 30,
        select: { date: true, activeEnergyKcal: true, restingEnergyKcal: true, steps: true },
      }),
    ]);

    return NextResponse.json({ child, meals, wearableDays });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
