"use client";

import { useCallback, useEffect, useState } from "react";
import type { ScenarioName } from "@/lib/mock-watch/generate";

type WearRow = {
  id: string;
  date: string;
  activeEnergyKcal: number;
  steps: number;
  exerciseMinutes: number;
  moveGoalKcal: number;
  exerciseGoalMin: number;
  standHours: number;
  standGoalHours: number;
};

export default function ActivityPage() {
  const [rows, setRows] = useState<WearRow[]>([]);
  const [today, setToday] = useState<WearRow | null>(null);
  const [scenario, setScenario] = useState<ScenarioName>("average");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/wearable?days=14");
    const j = await res.json();
    if (res.ok) {
      setRows(j.rows);
      setToday(j.today ?? null);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const regenerate = async () => {
    setBusy(true);
    try {
      await fetch("/api/wearable/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, days: 14 }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const t = today;
  const movePct = t ? Math.min(1, t.activeEnergyKcal / (t.moveGoalKcal || 400)) : 0;
  const exPct = t ? Math.min(1, t.exerciseMinutes / (t.exerciseGoalMin || 30)) : 0;
  const stPct = t ? Math.min(1, t.standHours / (t.standGoalHours || 12)) : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <span>⌚</span> Activity Tracker
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Simulated Apple Watch data for the demo</p>
      </div>

      <p className="text-sm text-amber-800 dark:text-amber-200 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-4 py-3">
        These rings and metrics are <strong>mock data</strong> for the hackathon — not from HealthKit or a real device.
      </p>

      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-zinc-500 mb-1">Scenario</label>
          <select
            className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
            value={scenario}
            onChange={(e) => setScenario(e.target.value as ScenarioName)}
          >
            <option value="average">Typical school week</option>
            <option value="sports">Sports week</option>
            <option value="sedentary">Mostly indoors</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => void regenerate()}
          disabled={busy}
          className="rounded-xl py-2 px-5 bg-teal-600 text-white font-semibold disabled:opacity-50 shadow-md hover:shadow-lg hover:bg-teal-500 transition-all"
        >
          {busy ? "Generating..." : "Regenerate 14 days"}
        </button>
      </div>

      <div className="flex items-center gap-10 flex-wrap">
        <div className="relative w-44 h-44">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#e4e4e7" strokeWidth="10" />
            <circle cx="50" cy="50" r="42" fill="none" stroke="#f43f5e" strokeWidth="10"
              strokeDasharray={`${movePct * 264} 264`} strokeLinecap="round" className="transition-all duration-700" />
            <circle cx="50" cy="50" r="32" fill="none" stroke="#e4e4e7" strokeWidth="8" />
            <circle cx="50" cy="50" r="32" fill="none" stroke="#22c55e" strokeWidth="8"
              strokeDasharray={`${exPct * 201} 201`} strokeLinecap="round" className="transition-all duration-700" />
            <circle cx="50" cy="50" r="22" fill="none" stroke="#e4e4e7" strokeWidth="6" />
            <circle cx="50" cy="50" r="22" fill="none" stroke="#38bdf8" strokeWidth="6"
              strokeDasharray={`${stPct * 138} 138`} strokeLinecap="round" className="transition-all duration-700" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs text-zinc-500 pointer-events-none font-medium">
            Rings
          </span>
        </div>
        {t && (
          <dl className="text-sm space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <div>
                <dt className="text-zinc-500 text-xs">Move (active kcal)</dt>
                <dd className="font-mono font-semibold">{Math.round(t.activeEnergyKcal)} / {Math.round(t.moveGoalKcal)}</dd>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              <div>
                <dt className="text-zinc-500 text-xs">Exercise min</dt>
                <dd className="font-mono font-semibold">{t.exerciseMinutes} / {t.exerciseGoalMin}</dd>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-sky-400" />
              <div>
                <dt className="text-zinc-500 text-xs">Stand hours</dt>
                <dd className="font-mono font-semibold">{t.standHours} / {t.standGoalHours}</dd>
              </div>
            </div>
            <div>
              <dt className="text-zinc-500 text-xs">Steps (today)</dt>
              <dd className="font-mono font-semibold">{t.steps.toLocaleString()}</dd>
            </div>
          </dl>
        )}
      </div>

      <section>
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <span>📅</span> Recent Days
        </h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 dark:bg-zinc-900">
              <tr>
                <th className="text-left p-3 font-medium">Date</th>
                <th className="text-right p-3 font-medium">Active kcal</th>
                <th className="text-right p-3 font-medium">Steps</th>
                <th className="text-right p-3 font-medium">Exercise</th>
              </tr>
            </thead>
            <tbody>
              {rows
                .slice()
                .reverse()
                .slice(0, 7)
                .map((r) => (
                  <tr key={r.id} className="border-t border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                    <td className="p-3">{new Date(r.date).toLocaleDateString()}</td>
                    <td className="text-right p-3 font-mono">{Math.round(r.activeEnergyKcal)}</td>
                    <td className="text-right p-3 font-mono">{r.steps.toLocaleString()}</td>
                    <td className="text-right p-3 font-mono">{r.exerciseMinutes}m</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
