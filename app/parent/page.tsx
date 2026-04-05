"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChatInput } from "@/components/ChatInput";
import { ChildAvatar } from "@/components/ChildAvatar";
import { StreakCounter } from "@/components/StreakCounter";
import { BadgeWall } from "@/components/BadgeWall";
import type { ChatMessage } from "@/components/ChatInput";
import type { AvatarStateKey } from "@/lib/avatar";

type ChildInfo = { id: string; name: string; demoWeightKg: number };

type Summary = {
  child: ChildInfo;
  caloriesIn: number;
  totalBurnEstimate: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  satFatG: number;
  activeBurn: number;
  restingBurn: number;
  steps: number;
  exerciseMinutes: number;
  avatar: { stateKey: AvatarStateKey; transitionHint: string };
};

type GameData = {
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  badgesJson: string;
};

function MacroBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div className="flex justify-between text-xs mb-0.5">
        <span className="font-medium">{label}</span>
        <span className="text-zinc-500">{Math.round(value)}g</span>
      </div>
      <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function ParentDashboard() {
  const [children, setChildren] = useState<ChildInfo[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [data, setData] = useState<Summary | null>(null);
  const [game, setGame] = useState<GameData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/children")
      .then((r) => r.json())
      .then((kids: ChildInfo[]) => {
        setChildren(kids);
        if (kids.length > 0 && !selectedChildId) {
          setSelectedChildId(kids[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    if (!selectedChildId) return;
    setLoading(true);
    try {
      const q = `?childId=${selectedChildId}`;
      const [summaryRes, gameRes] = await Promise.all([
        fetch(`/api/today-summary${q}`),
        fetch(`/api/game${q}`),
      ]);
      if (summaryRes.ok) setData(await summaryRes.json());
      if (gameRes.ok) setGame(await gameRes.json());
    } finally {
      setLoading(false);
    }
  }, [selectedChildId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const handleChatResponse = useCallback(
    (_msg: ChatMessage, mealLogged: boolean) => {
      if (mealLogged) void refresh();
    },
    [refresh],
  );

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <div className="text-4xl animate-pulse">📊</div>
        <p className="text-zinc-500 animate-pulse">Loading dashboard...</p>
      </div>
    );
  }

  if (!data) return null;

  const targetCal = Math.round(data.child.demoWeightKg * 55);
  const remaining = Math.max(0, targetCal - data.caloriesIn + Math.round(data.totalBurnEstimate * 0.3));
  const calPct = Math.min((data.caloriesIn / targetCal) * 100, 100);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold bg-gradient-to-r from-amber-600 to-orange-500 bg-clip-text text-transparent">
            Parent Dashboard
          </h1>
          <p className="text-sm text-zinc-500">Detailed nutrition tracking</p>
        </div>
        {children.length > 1 && (
          <select
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-sm"
            value={selectedChildId ?? ""}
            onChange={(e) => setSelectedChildId(e.target.value)}
          >
            {children.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left column: Avatar + Game */}
        <div className="space-y-4">
          <div className="flex justify-center">
            <ChildAvatar stateKey={data.avatar.stateKey} childName={data.child.name} />
          </div>
          {game && (
            <div className="space-y-3 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4">
              <StreakCounter streak={game.currentStreak} longestStreak={game.longestStreak} />
              <BadgeWall badgesJson={game.badgesJson} />
            </div>
          )}
        </div>

        {/* Center column: Today's numbers */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
            <h2 className="font-semibold mb-3">Today's Nutrition</h2>
            <div className="space-y-1 mb-4">
              <div className="flex justify-between text-sm">
                <span>Calories</span>
                <span className="font-mono font-bold">{Math.round(data.caloriesIn)} / {targetCal}</span>
              </div>
              <div className="h-3 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${calPct > 90 ? "bg-red-500" : calPct > 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                  style={{ width: `${calPct}%` }}
                />
              </div>
              <p className="text-xs text-zinc-500">{remaining} kcal remaining</p>
            </div>
            <div className="space-y-3">
              <MacroBar label="Protein" value={data.proteinG} max={60} color="bg-blue-500" />
              <MacroBar label="Carbs" value={data.carbsG} max={250} color="bg-amber-500" />
              <MacroBar label="Fat" value={data.fatG} max={70} color="bg-rose-500" />
              <MacroBar label="Sat. Fat" value={data.satFatG} max={20} color="bg-red-600" />
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
            <h2 className="font-semibold mb-3">Activity</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-3">
                <dt className="text-xs text-zinc-500">Active Burn</dt>
                <dd className="font-mono font-bold text-blue-700 dark:text-blue-300">
                  {Math.round(data.activeBurn)} kcal
                </dd>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-3">
                <dt className="text-xs text-zinc-500">Steps</dt>
                <dd className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {data.steps.toLocaleString()}
                </dd>
              </div>
              <div className="bg-violet-50 dark:bg-violet-950/30 rounded-xl p-3">
                <dt className="text-xs text-zinc-500">Exercise</dt>
                <dd className="font-mono font-bold text-violet-700 dark:text-violet-300">
                  {data.exerciseMinutes} min
                </dd>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl p-3">
                <dt className="text-xs text-zinc-500">Total Burn</dt>
                <dd className="font-mono font-bold text-amber-700 dark:text-amber-300">
                  {Math.round(data.totalBurnEstimate)} kcal
                </dd>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Chat + links */}
        <div className="space-y-4">
          <section className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm">
            <h2 className="font-semibold mb-2">Ask the AI</h2>
            <ChatInput onResponse={handleChatResponse} mode="parent" />
          </section>

          <div className="space-y-2">
            {[
              { href: "/log", label: "View Meal Log", icon: "📝" },
              { href: "/reports", label: "AI Reports", icon: "📊" },
              { href: "/blood-report", label: "Blood Reports", icon: "🩸" },
              { href: "/activity", label: "Activity Data", icon: "⌚" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-medium"
              >
                <span>{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
