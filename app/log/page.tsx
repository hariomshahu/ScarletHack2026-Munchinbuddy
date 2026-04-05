"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Meal = {
  id: string;
  rawTranscript: string;
  calories: number;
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
  createdAt: string;
};

type WearableDay = {
  date: string;
  activeEnergyKcal: number;
  restingEnergyKcal: number | null;
  steps: number;
};

type ChildProfile = { name: string; demoWeightKg: number };

function dateKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dateLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dateKey(d.toISOString()) === dateKey(today.toISOString())) return "Today";
  if (dateKey(d.toISOString()) === dateKey(yesterday.toISOString())) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function recommendedDaily(weightKg: number) {
  const cal = Math.round(weightKg * 55);
  return {
    calories: cal,
    proteinG: Math.round(weightKg * 1.0),
    carbsG: Math.round((cal * 0.55) / 4),
    fatG: Math.round((cal * 0.30) / 9),
    satFatG: Math.round((cal * 0.08) / 9),
    fiberG: 25,
    sodiumMg: 1500,
    vitaminAMcg: 500,
    vitaminCMg: 35,
    vitaminDMcg: 15,
    calciumMg: 1000,
    ironMg: 10,
  };
}

type NutrientKey = keyof ReturnType<typeof recommendedDaily>;

const NUTRIENT_META: { key: NutrientKey; label: string; unit: string; decimals?: number }[] = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "proteinG", label: "Protein", unit: "g" },
  { key: "carbsG", label: "Carbs", unit: "g" },
  { key: "fatG", label: "Fat", unit: "g" },
  { key: "satFatG", label: "Sat Fat", unit: "g" },
  { key: "fiberG", label: "Fiber", unit: "g" },
  { key: "sodiumMg", label: "Sodium", unit: "mg" },
  { key: "vitaminAMcg", label: "Vit A", unit: "mcg" },
  { key: "vitaminCMg", label: "Vit C", unit: "mg" },
  { key: "vitaminDMcg", label: "Vit D", unit: "mcg", decimals: 1 },
  { key: "calciumMg", label: "Calcium", unit: "mg" },
  { key: "ironMg", label: "Iron", unit: "mg", decimals: 1 },
];

function NutrientBar({ actual, target, label, unit, decimals }: {
  actual: number; target: number; label: string; unit: string; decimals?: number;
}) {
  const pct = target > 0 ? Math.min((actual / target) * 100, 150) : 0;
  const isOver = label === "Sodium" || label === "Sat Fat";
  const ratio = target > 0 ? actual / target : 0;

  let barColor = "bg-teal-400";
  if (isOver) {
    barColor = ratio > 1 ? "bg-red-400" : ratio > 0.8 ? "bg-amber-400" : "bg-teal-400";
  } else {
    barColor = ratio >= 0.8 ? "bg-teal-400" : ratio >= 0.5 ? "bg-amber-400" : "bg-red-400";
  }

  const fmt = (v: number) => decimals ? v.toFixed(decimals) : Math.round(v).toString();

  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-14 text-right text-zinc-500 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <span className="w-24 text-right shrink-0 tabular-nums">
        <span className="text-zinc-700 dark:text-zinc-300 font-medium">{fmt(actual)}</span>
        <span className="text-zinc-400"> / {fmt(target)}{unit}</span>
      </span>
    </div>
  );
}

type DayGroup = {
  key: string;
  label: string;
  meals: Meal[];
  totals: Record<NutrientKey, number>;
  burned: number;
  steps: number;
};

function groupByDay(meals: Meal[], wearableDays: WearableDay[]): DayGroup[] {
  const burnMap = new Map<string, { burned: number; steps: number }>();
  for (const w of wearableDays) {
    const k = dateKey(w.date);
    burnMap.set(k, {
      burned: (w.activeEnergyKcal || 0) + (w.restingEnergyKcal || 0),
      steps: w.steps || 0,
    });
  }

  const groups = new Map<string, Meal[]>();
  for (const m of meals) {
    const k = dateKey(m.createdAt);
    const arr = groups.get(k) ?? [];
    arr.push(m);
    groups.set(k, arr);
  }

  return [...groups.entries()].map(([key, dayMeals]) => {
    const totals: Record<NutrientKey, number> = {
      calories: 0, proteinG: 0, carbsG: 0, fatG: 0, satFatG: 0, fiberG: 0,
      sodiumMg: 0, vitaminAMcg: 0, vitaminCMg: 0, vitaminDMcg: 0, calciumMg: 0, ironMg: 0,
    };
    for (const m of dayMeals) {
      totals.calories += m.calories || 0;
      totals.proteinG += m.proteinG || 0;
      totals.carbsG += m.carbsG || 0;
      totals.fatG += m.fatG || 0;
      totals.satFatG += m.satFatG || 0;
      totals.fiberG += m.fiberG || 0;
      totals.sodiumMg += m.sodiumMg || 0;
      totals.vitaminAMcg += m.vitaminAMcg || 0;
      totals.vitaminCMg += m.vitaminCMg || 0;
      totals.vitaminDMcg += m.vitaminDMcg || 0;
      totals.calciumMg += m.calciumMg || 0;
      totals.ironMg += m.ironMg || 0;
    }
    const wData = burnMap.get(key);
    return {
      key,
      label: dateLabel(dayMeals[0].createdAt),
      meals: dayMeals,
      totals,
      burned: wData?.burned ?? 0,
      steps: wData?.steps ?? 0,
    };
  });
}

export default function LogPage() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [wearable, setWearable] = useState<WearableDay[]>([]);
  const [child, setChild] = useState<ChildProfile | null>(null);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/meals");
      const j = await res.json();
      if (res.ok) {
        setMeals(j.meals);
        setWearable(j.wearableDays ?? []);
        setChild(j.child ?? null);
      }
    })();
  }, []);

  const rec = recommendedDaily(child?.demoWeightKg ?? 32);
  const days = groupByDay(meals, wearable);

  return (
    <div className="max-w-lg mx-auto space-y-5 pb-8">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Meal Log</h1>
        <Link href="/kid" className="text-teal-600 text-sm font-medium hover:underline">
          Back
        </Link>
      </div>

      {meals.length === 0 && (
        <p className="text-center text-zinc-400 py-12">No meals logged yet.</p>
      )}

      {days.map((day) => {
        const isOpen = expandedDay === day.key;
        return (
          <div key={day.key} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
            {/* Day header */}
            <button
              type="button"
              onClick={() => setExpandedDay(isOpen ? null : day.key)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">{day.label}</span>
                <span className="text-[11px] text-zinc-400">{day.meals.length} meal{day.meals.length !== 1 ? "s" : ""}</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                <span>{Math.round(day.totals.calories)} kcal</span>
                {day.burned > 0 && <span className="text-orange-500">🔥 {Math.round(day.burned)}</span>}
                <span className="text-zinc-300">{isOpen ? "▲" : "▼"}</span>
              </div>
            </button>

            {/* Daily nutrient comparison */}
            <div className="px-4 pb-3 space-y-1 border-t border-zinc-100 dark:border-zinc-800 pt-2">
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Eaten vs Recommended</p>
              {NUTRIENT_META.map((n) => (
                <NutrientBar
                  key={n.key}
                  actual={day.totals[n.key]}
                  target={rec[n.key]}
                  label={n.label}
                  unit={n.unit}
                  decimals={n.decimals}
                />
              ))}
            </div>

            {/* Individual meals (collapsible) */}
            {isOpen && (
              <div className="border-t border-zinc-100 dark:border-zinc-800">
                {day.meals.map((m) => (
                  <div key={m.id} className="px-4 py-2.5 border-b last:border-b-0 border-zinc-50 dark:border-zinc-800/50">
                    <div className="flex justify-between items-start gap-2">
                      <p className="text-sm text-zinc-700 dark:text-zinc-300">{m.rawTranscript}</p>
                      <span className="text-[10px] text-zinc-400 shrink-0">{timeLabel(m.createdAt)}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 mt-1 text-[10px] text-zinc-400">
                      <span>{Math.round(m.calories)} kcal</span>
                      <span>P {Math.round(m.proteinG)}g</span>
                      <span>C {Math.round(m.carbsG)}g</span>
                      <span>F {Math.round(m.fatG)}g</span>
                      <span>Vit A {Math.round(m.vitaminAMcg || 0)}mcg</span>
                      <span>Vit C {Math.round(m.vitaminCMg || 0)}mg</span>
                      <span>Fe {(m.ironMg || 0).toFixed(1)}mg</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
