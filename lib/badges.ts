export type Badge = {
  id: string;
  name: string;
  emoji: string;
  description: string;
};

export const ALL_BADGES: Badge[] = [
  { id: "first_meal", name: "First Bite!", emoji: "🍽️", description: "Log your very first meal" },
  { id: "streak_3", name: "3-Day Champ", emoji: "🔥", description: "3-day healthy eating streak" },
  { id: "streak_7", name: "Week Warrior", emoji: "⚡", description: "7-day healthy eating streak" },
  { id: "streak_14", name: "Fortnight Hero", emoji: "🏆", description: "14-day healthy eating streak" },
  { id: "veggie_lover", name: "Veggie Hero", emoji: "🥦", description: "Log 5 meals with veggies" },
  { id: "protein_power", name: "Muscle Builder", emoji: "💪", description: "Hit protein goal 3 days" },
  { id: "balanced_plate", name: "Perfect Plate", emoji: "🌈", description: "Log a perfectly balanced meal" },
];

export const BADGE_MAP = new Map(ALL_BADGES.map((b) => [b.id, b]));

export function getEarnedBadges(badgesJson: string): Badge[] {
  try {
    const ids = JSON.parse(badgesJson) as string[];
    return ids.map((id) => BADGE_MAP.get(id)).filter((b): b is Badge => !!b);
  } catch {
    return [];
  }
}

export function getLockedBadges(badgesJson: string): Badge[] {
  const earned = new Set<string>();
  try {
    const ids = JSON.parse(badgesJson) as string[];
    ids.forEach((id) => earned.add(id));
  } catch {
    // empty
  }
  return ALL_BADGES.filter((b) => !earned.has(b.id));
}
