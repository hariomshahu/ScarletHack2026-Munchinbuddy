"use client";

import { useCallback, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from "recharts";

type Audience = "family" | "pediatrician";

type Recommended = {
  calories: number; proteinG: number; carbsG: number; fatG: number;
  satFatG: number; fiberG: number; sodiumMg: number;
  vitaminAMcg: number; vitaminCMg: number; vitaminDMcg: number;
  calciumMg: number; ironMg: number;
};

type BloodFlag = { testName: string; value: number | string; unit: string; flag: string; referenceRange: string };

type DayStat = {
  date: string; caloriesIn: number; proteinG: number; carbsG: number; fatG: number;
  satFatG: number; fiberG: number; sodiumMg: number;
  vitaminAMcg: number; vitaminCMg: number; vitaminDMcg: number;
  calciumMg: number; ironMg: number;
  totalBurnEstimate: number; steps: number; exerciseMinutes: number; balanceEstimate: number;
};

type Stats = {
  period: string; start: string; end: string;
  childName: string; weightKg: number;
  recommended: Recommended; bloodFlags: BloodFlag[];
  days: DayStat[]; totals: Record<string, number>;
};

const PIE_COLORS = ["#0d9488", "#f59e0b", "#ef4444"];

function AdequacyBar({ label, avg, target, unit, invert }: {
  label: string; avg: number; target: number; unit: string; invert?: boolean;
}) {
  const pct = target > 0 ? (avg / target) * 100 : 0;
  const capped = Math.min(pct, 150);
  const isOk = invert ? pct <= 100 : pct >= 80;
  const isWarn = invert ? pct > 100 && pct <= 130 : pct >= 50 && pct < 80;
  const color = isOk ? "bg-teal-400" : isWarn ? "bg-amber-400" : "bg-red-400";
  const status = invert
    ? (pct <= 100 ? "OK" : pct <= 130 ? "HIGH" : "EXCESS")
    : (pct >= 80 ? "OK" : pct >= 50 ? "LOW" : "DEFICIENT");
  const statusColor = status === "OK" ? "text-teal-600" : status === "LOW" || status === "HIGH" ? "text-amber-600" : "text-red-600";

  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-16 text-right text-zinc-500 shrink-0">{label}</span>
      <div className="flex-1 h-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden relative">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(capped / 1.5, 100)}%` }} />
        <div className="absolute top-0 h-full w-px bg-zinc-400 dark:bg-zinc-500" style={{ left: `${100 / 1.5}%` }} />
      </div>
      <span className="w-28 text-right shrink-0 tabular-nums">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">{avg < 10 ? avg.toFixed(1) : Math.round(avg)}</span>
        <span className="text-zinc-400"> / {target}{unit}</span>
      </span>
      <span className={`w-16 text-[10px] font-bold ${statusColor}`}>{status}</span>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-center">
      <p className="text-lg font-bold text-zinc-800 dark:text-zinc-200">{value}</p>
      <p className="text-[11px] text-zinc-500">{label}</p>
      {sub && <p className="text-[10px] text-zinc-400 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [audience, setAudience] = useState<Audience>("pediatrician");
  const [loading, setLoading] = useState(false);
  const [md, setMd] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [dataQuality, setDataQuality] = useState<string | null>(null);

  const generate = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        const res = await fetch("/api/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ period, audience, force }),
        });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error);
        setMd(j.report.summaryMarkdown);
        setDataQuality(j.report.dataQualityNotes ?? null);
        setStats(j.stats ?? null);
      } catch (e) {
        setMd(e instanceof Error ? e.message : "Error");
      } finally {
        setLoading(false);
      }
    },
    [period, audience],
  );

  const rec = stats?.recommended;
  const t = stats?.totals;
  const n = t?.days ?? 1;

  const chartData = stats?.days.map((d) => ({
    date: d.date.slice(5),
    in: Math.round(d.caloriesIn),
    out: Math.round(d.totalBurnEstimate),
    balance: Math.round(d.balanceEstimate),
  })) ?? [];

  const macroPie = t ? [
    { name: "Protein", value: Math.round((t.proteinG || 0) / n), pct: 0 },
    { name: "Carbs", value: Math.round((t.carbsG || 0) / n), pct: 0 },
    { name: "Fat", value: Math.round((t.fatG || 0) / n), pct: 0 },
  ] : [];
  if (macroPie.length) {
    const totalG = macroPie.reduce((s, m) => s + m.value, 0) || 1;
    macroPie.forEach((m) => { m.pct = Math.round((m.value / totalG) * 100); });
  }

  return (
    <div className="space-y-6 print:max-w-none max-w-3xl mx-auto pb-8" id="report-root">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-bold">Reports</h1>
          <p className="text-xs text-zinc-500 mt-0.5">AI-generated nutrition report for pediatrician review</p>
        </div>
        <button type="button" onClick={() => window.print()}
          className="rounded-lg py-1.5 px-3 text-xs border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800">
          Print / PDF
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end no-print">
        <div>
          <span className="block text-[10px] text-zinc-500 mb-1">Period</span>
          <div className="flex rounded-lg border border-zinc-300 dark:border-zinc-700 overflow-hidden text-xs">
            {(["week", "month"] as const).map((p) => (
              <button key={p} type="button" onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 font-medium ${period === p ? "bg-teal-600 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
                {p === "week" ? "Week" : "Month"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="block text-[10px] text-zinc-500 mb-1">Audience</span>
          <div className="flex rounded-lg border border-zinc-300 dark:border-zinc-700 overflow-hidden text-xs">
            {(["family", "pediatrician"] as const).map((a) => (
              <button key={a} type="button" onClick={() => setAudience(a)}
                className={`px-3 py-1.5 font-medium ${audience === a ? "bg-teal-600 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
                {a === "family" ? "Family" : "Pediatrician"}
              </button>
            ))}
          </div>
        </div>
        <button type="button" onClick={() => void generate(true)} disabled={loading}
          className="rounded-lg py-1.5 px-4 bg-teal-600 text-white text-xs font-semibold disabled:opacity-50 shadow hover:bg-teal-500">
          {loading ? "Generating..." : "Generate Report"}
        </button>
      </div>

      {!stats && !loading && (
        <p className="text-center text-zinc-400 text-sm py-12">
          Choose a period and audience, then tap <strong>Generate Report</strong>.
        </p>
      )}

      {stats && rec && t && (
        <>
          {/* Patient overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <StatCard label="Patient" value={stats.childName} sub={`${stats.weightKg} kg`} />
            <StatCard label="Avg Calories/day" value={`${Math.round(t.avgDailyCaloriesIn)}`} sub={`target: ${rec.calories}`} />
            <StatCard label="Avg Burn/day" value={`${Math.round(t.avgDailyBurn)}`} sub={`balance: ${t.avgBalance > 0 ? "+" : ""}${Math.round(t.avgBalance)}`} />
            <StatCard label="Avg Steps/day" value={`${Math.round(t.avgDailySteps).toLocaleString()}`} sub={`${Math.round(t.avgDailyExerciseMin)} min exercise`} />
          </div>

          {/* Energy chart */}
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <h2 className="text-xs font-semibold mb-2">Energy In vs Burn (kcal/day)</h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="in" name="Eaten" fill="#0d9488" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="out" name="Burned" fill="#f97316" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Macro split pie + daily macro table */}
          <div className="grid md:grid-cols-2 gap-4">
            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
              <h2 className="text-xs font-semibold mb-2">Avg Daily Macro Split</h2>
              <div className="h-44 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={macroPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} label={({ name, pct }) => `${name} ${pct}%`}>
                      {macroPie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v}g/day`} contentStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
              <h2 className="text-xs font-semibold mb-2">Avg Daily Macronutrients</h2>
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                    <th className="text-left py-1 font-medium">Nutrient</th>
                    <th className="text-right py-1 font-medium">Avg/day</th>
                    <th className="text-right py-1 font-medium">Target</th>
                    <th className="text-right py-1 font-medium">%</th>
                  </tr>
                </thead>
                <tbody className="text-zinc-700 dark:text-zinc-300">
                  {([
                    ["Calories", t.avgDailyCaloriesIn, rec.calories, "kcal"],
                    ["Protein", t.avgDailyProteinG, rec.proteinG, "g"],
                    ["Carbs", t.avgDailyCarbsG, rec.carbsG, "g"],
                    ["Fat", t.avgDailyFatG, rec.fatG, "g"],
                    ["Sat Fat", t.avgDailySatFatG, rec.satFatG, "g"],
                    ["Fiber", t.avgDailyFiberG, rec.fiberG, "g"],
                    ["Sodium", t.avgDailySodiumMg, rec.sodiumMg, "mg"],
                  ] as [string, number, number, string][]).map(([name, avg, target, unit]) => {
                    const pct = target > 0 ? Math.round((avg / target) * 100) : 0;
                    const isOver = name === "Sodium" || name === "Sat Fat";
                    const color = isOver
                      ? (pct > 120 ? "text-red-500" : pct > 100 ? "text-amber-500" : "text-teal-500")
                      : (pct >= 80 ? "text-teal-500" : pct >= 50 ? "text-amber-500" : "text-red-500");
                    return (
                      <tr key={name} className="border-b border-zinc-50 dark:border-zinc-800/50">
                        <td className="py-1">{name}</td>
                        <td className="text-right font-medium">{avg < 10 ? avg.toFixed(1) : Math.round(avg)} {unit}</td>
                        <td className="text-right text-zinc-400">{target} {unit}</td>
                        <td className={`text-right font-bold ${color}`}>{pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </div>

          {/* Micronutrient adequacy */}
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-1.5">
            <h2 className="text-xs font-semibold mb-1">Micronutrient Adequacy (avg/day vs RDA)</h2>
            <AdequacyBar label="Vit A" avg={t.avgDailyVitaminAMcg} target={rec.vitaminAMcg} unit="mcg" />
            <AdequacyBar label="Vit C" avg={t.avgDailyVitaminCMg} target={rec.vitaminCMg} unit="mg" />
            <AdequacyBar label="Vit D" avg={t.avgDailyVitaminDMcg} target={rec.vitaminDMcg} unit="mcg" />
            <AdequacyBar label="Calcium" avg={t.avgDailyCalciumMg} target={rec.calciumMg} unit="mg" />
            <AdequacyBar label="Iron" avg={t.avgDailyIronMg} target={rec.ironMg} unit="mg" />
            <AdequacyBar label="Sodium" avg={t.avgDailySodiumMg} target={rec.sodiumMg} unit="mg" invert />
          </section>

          {/* Blood report flags */}
          {stats.bloodFlags.length > 0 && (
            <section className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4">
              <h2 className="text-xs font-semibold text-red-700 dark:text-red-300 mb-2">Blood Report Flags</h2>
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-red-400 border-b border-red-200 dark:border-red-800">
                    <th className="text-left py-1 font-medium">Test</th>
                    <th className="text-right py-1 font-medium">Value</th>
                    <th className="text-right py-1 font-medium">Ref Range</th>
                    <th className="text-right py-1 font-medium">Flag</th>
                  </tr>
                </thead>
                <tbody className="text-red-700 dark:text-red-300">
                  {stats.bloodFlags.map((f) => (
                    <tr key={f.testName} className="border-b border-red-100 dark:border-red-900/50">
                      <td className="py-1">{f.testName}</td>
                      <td className="text-right font-medium">{f.value} {f.unit}</td>
                      <td className="text-right text-red-400">{f.referenceRange}</td>
                      <td className="text-right font-bold uppercase">{f.flag}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Daily breakdown line chart */}
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <h2 className="text-xs font-semibold mb-2">Daily Protein & Fiber Trend</h2>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData.map((c, i) => ({
                  ...c,
                  protein: Math.round(stats.days[i]?.proteinG ?? 0),
                  fiber: Math.round(stats.days[i]?.fiberG ?? 0),
                }))}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="protein" name="Protein (g)" stroke="#7c3aed" strokeWidth={2} dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="fiber" name="Fiber (g)" stroke="#22c55e" strokeWidth={2} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      {/* Data quality note */}
      {dataQuality && (
        <p className="text-[10px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg p-2.5">
          <strong>Data quality:</strong> {dataQuality}
        </p>
      )}

      {/* AI narrative */}
      {md && (
        <article className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <ReactMarkdown
            components={{
              h1: ({ children }) => <h1 className="text-lg font-bold mt-3 mb-2 text-zinc-900 dark:text-zinc-100">{children}</h1>,
              h2: ({ children }) => <h2 className="text-sm font-semibold mt-3 mb-1.5 text-zinc-800 dark:text-zinc-200">{children}</h2>,
              h3: ({ children }) => <h3 className="text-xs font-semibold mt-2 mb-1 text-zinc-700 dark:text-zinc-300">{children}</h3>,
              p: ({ children }) => <p className="text-xs leading-relaxed mb-2 text-zinc-700 dark:text-zinc-300">{children}</p>,
              ul: ({ children }) => <ul className="list-disc list-inside text-xs mb-2 space-y-0.5 text-zinc-700 dark:text-zinc-300">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal list-inside text-xs mb-2 space-y-0.5 text-zinc-700 dark:text-zinc-300">{children}</ol>,
              li: ({ children }) => <li className="leading-relaxed">{children}</li>,
              strong: ({ children }) => <strong className="font-semibold text-zinc-900 dark:text-zinc-100">{children}</strong>,
              blockquote: ({ children }) => (
                <blockquote className="border-l-3 border-teal-400 pl-3 my-2 text-xs italic text-zinc-600 dark:text-zinc-400">{children}</blockquote>
              ),
              hr: () => <hr className="my-3 border-zinc-200 dark:border-zinc-700" />,
            }}
          >
            {md}
          </ReactMarkdown>
        </article>
      )}
    </div>
  );
}
