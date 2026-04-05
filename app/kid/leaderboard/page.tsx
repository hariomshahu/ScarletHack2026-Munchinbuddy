"use client";

import { useEffect, useState } from "react";

type LeaderEntry = {
  id: string;
  name: string;
  currentStreak: number;
  longestStreak: number;
  level: number;
  xp: number;
  badgeCount: number;
};

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setEntries(data);
      })
      .finally(() => setLoading(false));
  }, []);

  const medals = ["🥇", "🥈", "🥉"];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <div className="text-4xl animate-bounce">🏆</div>
        <p className="text-zinc-500 animate-pulse">Loading leaderboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
          School Leaderboard
        </h1>
        <p className="text-sm text-zinc-500">Who has the longest healthy eating streak?</p>
      </div>

      <div className="space-y-3">
        {entries.map((entry, i) => (
          <div
            key={entry.id}
            className={`flex items-center gap-4 rounded-2xl p-4 transition-all ${
              i === 0
                ? "bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/40 dark:to-yellow-950/30 border-2 border-amber-300 dark:border-amber-700 shadow-lg"
                : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm"
            }`}
          >
            <div className="text-2xl w-8 text-center font-bold">
              {i < 3 ? medals[i] : <span className="text-zinc-400 text-lg">{i + 1}</span>}
            </div>

            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-white font-bold text-sm shadow">
              {entry.name[0]}
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{entry.name}</p>
              <p className="text-xs text-zinc-500">
                Level {entry.level} &middot; {entry.badgeCount} badges
              </p>
            </div>

            <div className="text-right">
              <p className="text-lg font-extrabold text-orange-600 dark:text-orange-400 flex items-center gap-1">
                🔥 {entry.currentStreak}
              </p>
              <p className="text-[10px] text-zinc-400">day streak</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
