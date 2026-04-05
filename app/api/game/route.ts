import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    let childId = searchParams.get("childId");
    if (!childId) {
      const mode = searchParams.get("mode");
      if (mode) {
        const child = await prisma.child.findFirst({ where: { mode }, orderBy: { createdAt: "asc" } });
        childId = child?.id ?? (await getDefaultChildId());
      } else {
        childId = await getDefaultChildId();
      }
    }

    let progress = await prisma.gameProgress.findUnique({ where: { childId } });
    if (!progress) {
      progress = await prisma.gameProgress.create({
        data: { childId, xp: 0, level: 1, currentStreak: 0, longestStreak: 0, badgesJson: "[]" },
      });
    }

    return NextResponse.json(progress);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Server error" }, { status: 500 });
  }
}
