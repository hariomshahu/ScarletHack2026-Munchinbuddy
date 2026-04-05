import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const progress = await prisma.gameProgress.findMany({
      include: { child: { select: { name: true } } },
      orderBy: { currentStreak: "desc" },
      take: 20,
    });

    const entries = progress.map((p) => {
      let badgeCount = 0;
      try {
        badgeCount = (JSON.parse(p.badgesJson) as string[]).length;
      } catch {
        // skip
      }
      return {
        id: p.id,
        name: p.child.name,
        currentStreak: p.currentStreak,
        longestStreak: p.longestStreak,
        level: p.level,
        xp: p.xp,
        badgeCount,
      };
    });

    return NextResponse.json(entries);
  } catch (e) {
    console.error(e);
    return NextResponse.json([], { status: 500 });
  }
}
