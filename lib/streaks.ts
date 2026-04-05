import { prisma } from "@/lib/prisma";
import { dayKey, startOfDay } from "@/lib/date-utils";

const XP_PER_MEAL = 10;
const XP_BALANCED_MEAL = 25;
const XP_STREAK_3 = 50;
const XP_STREAK_7 = 100;
const XP_STREAK_14 = 200;

function xpToLevel(xp: number): number {
  if (xp < 50) return 1;
  if (xp < 150) return 2;
  if (xp < 300) return 3;
  if (xp < 500) return 4;
  if (xp < 800) return 5;
  if (xp < 1200) return 6;
  if (xp < 1800) return 7;
  if (xp < 2500) return 8;
  if (xp < 3500) return 9;
  return 10;
}

export function isMealBalanced(meal: {
  proteinG: number;
  carbsG: number;
  fatG: number;
  satFatG: number;
}): boolean {
  const hasProtein = meal.proteinG > 5;
  const hasCarbs = meal.carbsG > 5;
  const totalFat = meal.fatG || 1;
  const satRatio = meal.satFatG / totalFat;
  return hasProtein && hasCarbs && satRatio < 0.6;
}

export async function isDayBalanced(childId: string, date: Date): Promise<boolean> {
  const start = startOfDay(date);
  const end = new Date(start.getTime() + 86400000);
  const meals = await prisma.mealLog.findMany({
    where: { childId, createdAt: { gte: start, lt: end } },
    select: { proteinG: true, carbsG: true, fatG: true, satFatG: true },
  });
  if (meals.length === 0) return false;
  const totals = meals.reduce(
    (acc, m) => ({
      proteinG: acc.proteinG + m.proteinG,
      carbsG: acc.carbsG + m.carbsG,
      fatG: acc.fatG + m.fatG,
      satFatG: acc.satFatG + m.satFatG,
    }),
    { proteinG: 0, carbsG: 0, fatG: 0, satFatG: 0 },
  );
  return isMealBalanced(totals);
}

export type GameUpdate = {
  xpGained: number;
  newBadges: string[];
  currentStreak: number;
  longestStreak: number;
  totalXp: number;
  level: number;
};

export async function updateGameAfterMeal(
  childId: string,
  meal: { proteinG: number; carbsG: number; fatG: number; satFatG: number },
): Promise<GameUpdate> {
  let progress = await prisma.gameProgress.findUnique({ where: { childId } });
  if (!progress) {
    progress = await prisma.gameProgress.create({
      data: { childId, xp: 0, level: 1, currentStreak: 0, longestStreak: 0, badgesJson: "[]" },
    });
  }

  let xpGained = XP_PER_MEAL;
  const balanced = isMealBalanced(meal);
  if (balanced) xpGained += XP_BALANCED_MEAL;

  const todayKey = dayKey(new Date());
  let { currentStreak, longestStreak } = progress;

  if (balanced && progress.lastStreakDate !== todayKey) {
    const yesterdayKey = dayKey(new Date(Date.now() - 86400000));
    if (progress.lastStreakDate === yesterdayKey) {
      currentStreak += 1;
    } else if (!progress.lastStreakDate) {
      currentStreak = 1;
    } else {
      currentStreak = 1;
    }
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  const earnedBadges: string[] = JSON.parse(progress.badgesJson);
  const newBadges: string[] = [];

  const totalMeals = await prisma.mealLog.count({ where: { childId } });

  const checks: [string, boolean][] = [
    ["first_meal", totalMeals >= 1],
    ["streak_3", currentStreak >= 3],
    ["streak_7", currentStreak >= 7],
    ["streak_14", currentStreak >= 14],
    ["balanced_plate", balanced],
    ["protein_power", meal.proteinG >= 20],
  ];

  for (const [badgeId, condition] of checks) {
    if (condition && !earnedBadges.includes(badgeId)) {
      earnedBadges.push(badgeId);
      newBadges.push(badgeId);
      xpGained += 30;
    }
  }

  if (currentStreak === 3) xpGained += XP_STREAK_3;
  if (currentStreak === 7) xpGained += XP_STREAK_7;
  if (currentStreak === 14) xpGained += XP_STREAK_14;

  const totalXp = progress.xp + xpGained;
  const level = xpToLevel(totalXp);

  await prisma.gameProgress.update({
    where: { id: progress.id },
    data: {
      xp: totalXp,
      level,
      currentStreak,
      longestStreak,
      lastStreakDate: balanced ? todayKey : progress.lastStreakDate,
      badgesJson: JSON.stringify(earnedBadges),
    },
  });

  return { xpGained, newBadges, currentStreak, longestStreak, totalXp, level };
}
