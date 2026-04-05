import { prisma } from "@/lib/prisma";
import { dayKey, startOfDay, addDays } from "@/lib/date-utils";

export type DayStat = {
  date: string;
  caloriesIn: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  satFatG: number;
  fiberG: number;
  sodiumMg: number;
  vitaminAMcg: number;
  vitaminCMg: number;
  vitaminDMcg: number;
  calciumMg: number;
  ironMg: number;
  activeEnergyKcal: number;
  restingEnergyKcal: number;
  totalBurnEstimate: number;
  steps: number;
  exerciseMinutes: number;
  balanceEstimate: number;
};

export const DATA_QUALITY_NOTES =
  "Intake is estimated from child voice descriptions processed by an LLM (not weighed or verified). " +
  "Apple Watch metrics are simulated in this demo, not imported from HealthKit. " +
  "Not for diagnosis or treatment decisions.";

export function emptyDayStat(date: string): DayStat {
  return {
    date,
    caloriesIn: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    satFatG: 0,
    fiberG: 0,
    sodiumMg: 0,
    vitaminAMcg: 0,
    vitaminCMg: 0,
    vitaminDMcg: 0,
    calciumMg: 0,
    ironMg: 0,
    activeEnergyKcal: 0,
    restingEnergyKcal: 0,
    totalBurnEstimate: 0,
    steps: 0,
    exerciseMinutes: 0,
    balanceEstimate: 0,
  };
}

/** Inclusive range by calendar day (local). */
export async function buildStatsForRange(
  childId: string,
  rangeStart: Date,
  rangeEnd: Date,
): Promise<{ days: DayStat[]; totals: Record<string, number> }> {
  const start = startOfDay(rangeStart);
  const end = startOfDay(rangeEnd);
  const meals = await prisma.mealLog.findMany({
    where: {
      childId,
      createdAt: { gte: start, lt: addDays(end, 1) },
    },
    orderBy: { createdAt: "asc" },
  });
  const wearRows = await prisma.wearableDay.findMany({
    where: {
      childId,
      date: { gte: start, lte: end },
    },
  });

  const days: DayStat[] = [];
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const key = dayKey(d);
    days.push(emptyDayStat(key));
  }

  const dayMap = new Map(days.map((x) => [x.date, x] as const));

  for (const m of meals) {
    const key = dayKey(m.createdAt);
    const row = dayMap.get(key);
    if (!row) continue;
    row.caloriesIn += m.calories;
    row.proteinG += m.proteinG;
    row.carbsG += m.carbsG;
    row.fatG += m.fatG;
    row.satFatG += m.satFatG;
    row.fiberG += m.fiberG;
    row.sodiumMg += m.sodiumMg;
    row.vitaminAMcg += m.vitaminAMcg ?? 0;
    row.vitaminCMg += m.vitaminCMg ?? 0;
    row.vitaminDMcg += m.vitaminDMcg ?? 0;
    row.calciumMg += m.calciumMg ?? 0;
    row.ironMg += m.ironMg ?? 0;
  }

  for (const w of wearRows) {
    const key = dayKey(w.date);
    const row = dayMap.get(key);
    if (!row) continue;
    row.activeEnergyKcal = w.activeEnergyKcal;
    row.restingEnergyKcal = w.restingEnergyKcal ?? 0;
    row.steps = w.steps;
    row.exerciseMinutes = w.exerciseMinutes;
    row.totalBurnEstimate = row.activeEnergyKcal + row.restingEnergyKcal;
    row.balanceEstimate = row.caloriesIn - row.totalBurnEstimate;
  }

  const n = days.length || 1;
  const sum = (fn: (d: DayStat) => number) => days.reduce((s, d) => s + fn(d), 0);

  const totals = {
    days: n,
    caloriesIn: sum((d) => d.caloriesIn),
    proteinG: sum((d) => d.proteinG),
    carbsG: sum((d) => d.carbsG),
    fatG: sum((d) => d.fatG),
    satFatG: sum((d) => d.satFatG),
    fiberG: sum((d) => d.fiberG),
    sodiumMg: sum((d) => d.sodiumMg),
    vitaminAMcg: sum((d) => d.vitaminAMcg),
    vitaminCMg: sum((d) => d.vitaminCMg),
    vitaminDMcg: sum((d) => d.vitaminDMcg),
    calciumMg: sum((d) => d.calciumMg),
    ironMg: sum((d) => d.ironMg),
    activeEnergyTotal: sum((d) => d.activeEnergyKcal),
    stepsTotal: sum((d) => d.steps),
    exerciseMinutesTotal: sum((d) => d.exerciseMinutes),
    avgDailyCaloriesIn: sum((d) => d.caloriesIn) / n,
    avgDailyBurn: sum((d) => d.totalBurnEstimate) / n,
    avgBalance: sum((d) => d.balanceEstimate) / n,
    avgDailyProteinG: sum((d) => d.proteinG) / n,
    avgDailyCarbsG: sum((d) => d.carbsG) / n,
    avgDailyFatG: sum((d) => d.fatG) / n,
    avgDailySatFatG: sum((d) => d.satFatG) / n,
    avgDailyFiberG: sum((d) => d.fiberG) / n,
    avgDailySodiumMg: sum((d) => d.sodiumMg) / n,
    avgDailyVitaminAMcg: sum((d) => d.vitaminAMcg) / n,
    avgDailyVitaminCMg: sum((d) => d.vitaminCMg) / n,
    avgDailyVitaminDMcg: sum((d) => d.vitaminDMcg) / n,
    avgDailyCalciumMg: sum((d) => d.calciumMg) / n,
    avgDailyIronMg: sum((d) => d.ironMg) / n,
    avgDailySteps: sum((d) => d.steps) / n,
    avgDailyExerciseMin: sum((d) => d.exerciseMinutes) / n,
  };

  return { days, totals };
}

export async function getDefaultChildId(): Promise<string> {
  const { getOrCreateDefaultChild } = await import("@/lib/bootstrap");
  const c = await getOrCreateDefaultChild();
  return c.id;
}
