import { NextResponse } from "next/server";
import { getTodayTotals } from "@/lib/today";
import { getStoredAvatarState } from "@/lib/avatar";
import { prisma } from "@/lib/prisma";
import { getOrCreateDefaultChild } from "@/lib/bootstrap";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const paramId = searchParams.get("childId");
    const paramMode = searchParams.get("mode");
    let child;
    if (paramId) {
      child = await prisma.child.findUnique({ where: { id: paramId } });
    } else if (paramMode) {
      child = await prisma.child.findFirst({ where: { mode: paramMode }, orderBy: { createdAt: "asc" } });
    } else {
      child = await getOrCreateDefaultChild();
    }
    if (!child) {
      return NextResponse.json({ error: "Child not found" }, { status: 404 });
    }
    const childId = child.id;
    const today = await getTodayTotals(childId);
    const avatar = await getStoredAvatarState(childId);
    return NextResponse.json({
      child: { id: child.id, name: child.name, demoWeightKg: child.demoWeightKg },
      ...today,
      avatar,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
