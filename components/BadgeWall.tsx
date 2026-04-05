"use client";

import { ALL_BADGES, getEarnedBadges, getLockedBadges } from "@/lib/badges";
import type { Badge } from "@/lib/badges";

function BadgeItem({ badge, earned }: { badge: Badge; earned: boolean }) {
  return (
    <div
      className={`flex flex-col items-center gap-1 min-w-[72px] p-2 rounded-xl transition-all ${
        earned
          ? "bg-amber-50 dark:bg-amber-950/40 shadow-sm scale-100"
          : "bg-zinc-100 dark:bg-zinc-800/50 opacity-40 grayscale"
      }`}
      title={badge.description}
    >
      <span className={`text-2xl ${earned ? "animate-pulse" : ""}`}>
        {earned ? badge.emoji : "🔒"}
      </span>
      <span className="text-[10px] font-medium text-center leading-tight">
        {badge.name}
      </span>
    </div>
  );
}

export function BadgeWall({ badgesJson }: { badgesJson: string }) {
  const earned = getEarnedBadges(badgesJson);
  const locked = getLockedBadges(badgesJson);
  const earnedIds = new Set(earned.map((b) => b.id));

  return (
    <div>
      <h3 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
        <span>🏅</span> Badges
        <span className="text-xs text-zinc-400 font-normal">
          {earned.length}/{ALL_BADGES.length}
        </span>
      </h3>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {ALL_BADGES.map((b) => (
          <BadgeItem key={b.id} badge={b} earned={earnedIds.has(b.id)} />
        ))}
      </div>
    </div>
  );
}
