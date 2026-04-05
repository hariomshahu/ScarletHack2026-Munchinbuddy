import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const children = await prisma.child.findMany({
      select: { id: true, name: true, demoWeightKg: true, mode: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(children);
  } catch (e) {
    console.error(e);
    return NextResponse.json([], { status: 500 });
  }
}
