import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";
import { startOfDay, addDays, dayKey } from "@/lib/date-utils";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const childId = searchParams.get("childId") ?? (await getDefaultChildId());
    const days = Math.min(Number(searchParams.get("days")) || 14, 60);
    const end = startOfDay(new Date());
    const start = addDays(end, -(days - 1));
    const rows = await prisma.wearableDay.findMany({
      where: { childId, date: { gte: start, lte: end } },
      orderBy: { date: "asc" },
    });
    const endKey = dayKey(end);
    const today = rows.find((r) => dayKey(r.date) === endKey) ?? null;
    return NextResponse.json({
      rows,
      today,
      disclaimer: "Simulated Apple Watch data (demo only).",
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
