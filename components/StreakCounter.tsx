"use client";

export function StreakCounter({ streak, longestStreak }: { streak: number; longestStreak: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <span className={`text-3xl ${streak > 0 ? "animate-bounce" : ""}`}>
          {streak > 0 ? "🔥" : "💤"}
        </span>
        <div>
          <p className="text-2xl font-extrabold text-orange-600 dark:text-orange-400 leading-none">
            {streak}
          </p>
          <p className="text-[10px] text-zinc-500 font-medium">day streak</p>
        </div>
      </div>
      {longestStreak > streak && (
        <div className="text-xs text-zinc-400">
          Best: {longestStreak}
        </div>
      )}
    </div>
  );
}
