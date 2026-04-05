import type { MealLog, WearableDay } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AvatarStateKey =
  | "baseline"
  | "strong"
  | "energy_high"
  | "heavy"
  | "tired_low_fuel";

export type AvatarResult = {
  stateKey: AvatarStateKey;
  transitionHint: string;
};

const JUNK_PATTERN = /\b(coke|pepsi|soda|cola|sprite|fanta|mountain dew|candy|gummy|skittles|chocolate bar|chips|cheetos|doritos|lays|donut|doughnut|cake|brownie|cookie|ice cream|sundae|milkshake|fries|french fries|pizza|burger|cheeseburger|hot dog|corn dog|nachos|cupcake|pastry|pop tart|energy drink|redbull|monster|juice box|frappuccino|slushie|slurpee|oreo|twix|snickers|kit kat|nuggets|fried chicken|mcdonalds|kfc|taco bell|wendys)\b/i;

/**
 * Determine avatar state from a single meal's nutritional profile.
 * This is called right after a meal is logged.
 */
export function avatarStateFromMeal(meal: {
  rawTranscript: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  satFatG: number;
  fiberG: number;
  isJunk?: boolean;
}): AvatarResult {
  const isJunk =
    meal.isJunk ||
    JUNK_PATTERN.test(meal.rawTranscript) ||
    meal.satFatG > 10 ||
    (meal.carbsG > 40 && meal.fiberG < 2 && meal.proteinG < 5);

  if (isJunk) {
    return {
      stateKey: "heavy",
      transitionHint: "Junk food makes buddy feel heavy and sick!",
    };
  }

  if (meal.proteinG >= 15) {
    return {
      stateKey: "strong",
      transitionHint: "Protein power — buddy is getting stronger!",
    };
  }

  if (meal.fiberG >= 3 && meal.calories < 300) {
    return {
      stateKey: "energy_high",
      transitionHint: "Healthy light snack — buddy feels energized!",
    };
  }

  if (meal.calories < 100) {
    return {
      stateKey: "tired_low_fuel",
      transitionHint: "That wasn't much — buddy needs more fuel!",
    };
  }

  return {
    stateKey: "energy_high",
    transitionHint: "Good balanced meal — buddy feels great!",
  };
}

/**
 * Persist the avatar state on the Child record and return it.
 */
export async function updateAndGetAvatarState(
  childId: string,
  meal: Parameters<typeof avatarStateFromMeal>[0],
): Promise<AvatarResult> {
  const result = avatarStateFromMeal(meal);
  await prisma.child.update({
    where: { id: childId },
    data: { avatarState: result.stateKey },
  });
  return result;
}

/**
 * Read the stored avatar state for a child (used by today-summary).
 * Falls back to "baseline" if never set.
 */
export async function getStoredAvatarState(
  childId: string,
): Promise<AvatarResult> {
  const child = await prisma.child.findUnique({
    where: { id: childId },
    select: { avatarState: true },
  });
  const stateKey = (child?.avatarState ?? "baseline") as AvatarStateKey;
  const hints: Record<AvatarStateKey, string> = {
    baseline: "Steady and balanced — keep exploring foods.",
    strong: "Protein power — buddy is showing strength!",
    energy_high: "Great energy — buddy feels amazing!",
    heavy: "Buddy feels heavy — eat something healthy next!",
    tired_low_fuel: "Low fuel — buddy needs a snack!",
  };
  return { stateKey, transitionHint: hints[stateKey] };
}
