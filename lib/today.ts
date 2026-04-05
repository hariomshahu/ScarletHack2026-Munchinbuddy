import { prisma } from "@/lib/prisma";
import { buildStatsForRange } from "@/lib/aggregates";
import { startOfDay } from "@/lib/date-utils";

export async function getTodayTotals(childId: string) {
  const today = startOfDay(new Date());
  const { days } = await buildStatsForRange(childId, today, today);
  const day = days[0] ?? null;
  const meals = await prisma.mealLog.findMany({
    where: {
      childId,
      createdAt: { gte: today, lt: new Date(today.getTime() + 86400000) },
    },
    orderBy: { createdAt: "desc" },
  });
  return {
    caloriesIn: day?.caloriesIn ?? 0,
    proteinG: day?.proteinG ?? 0,
    carbsG: day?.carbsG ?? 0,
    fatG: day?.fatG ?? 0,
    satFatG: day?.satFatG ?? 0,
    activeBurn: day?.activeEnergyKcal ?? 0,
    restingBurn: day?.restingEnergyKcal ?? 0,
    totalBurnEstimate: day?.totalBurnEstimate ?? 0,
    steps: day?.steps ?? 0,
    exerciseMinutes: day?.exerciseMinutes ?? 0,
    meals,
  };
}
