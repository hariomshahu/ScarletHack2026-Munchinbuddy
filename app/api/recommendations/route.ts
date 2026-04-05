import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultChildId } from "@/lib/aggregates";
import { getTodayTotals } from "@/lib/today";
import { dailyRecommendation } from "@/lib/claude";
import type { ParsedBloodReport, LabValue } from "@/lib/claude";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const childId = searchParams.get("childId") ?? (await getDefaultChildId());

    const child = await prisma.child.findUnique({ where: { id: childId } });
    if (!child) {
      return NextResponse.json({ error: "Child not found" }, { status: 404 });
    }

    const today = await getTodayTotals(childId);

    const latestReport = await prisma.bloodReport.findFirst({
      where: { childId },
      orderBy: { uploadedAt: "desc" },
    });

    let bloodSummary: string | null = null;
    let deficiencies: string[] = [];

    if (latestReport) {
      try {
        const labData = JSON.parse(latestReport.labJson) as ParsedBloodReport;
        bloodSummary = labData.summary;
        deficiencies = labData.labValues
          .filter((v: LabValue) => v.flag === "low" || v.flag === "high")
          .map((v: LabValue) => `${v.testName}: ${v.value} ${v.unit} (${v.flag}, ref: ${v.referenceRange})`);
      } catch {
        // malformed JSON, skip
      }
    }

    const recommendation = await dailyRecommendation({
      childName: child.name,
      weightKg: child.demoWeightKg,
      caloriesEaten: today.caloriesIn,
      caloriesBurned: today.totalBurnEstimate,
      proteinG: today.proteinG,
      carbsG: today.carbsG,
      fatG: today.fatG,
      bloodReportSummary: bloodSummary,
      deficiencies,
    });

    return NextResponse.json({
      recommendation,
      hasBloodReport: !!latestReport,
      deficiencyCount: deficiencies.length,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
