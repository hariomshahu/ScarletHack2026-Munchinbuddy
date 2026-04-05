"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const modes = [
  {
    id: "kid",
    href: "/kid",
    emoji: "🧒",
    title: "I'm a Kid!",
    subtitle: "Play the food game",
    description: "Feed your buddy, earn badges, and climb the leaderboard!",
    gradient: "from-teal-400 to-emerald-500",
    bg: "bg-teal-50 dark:bg-teal-950/40",
    border: "border-teal-200 dark:border-teal-800",
    hoverScale: "hover:scale-105",
  },
  {
    id: "parent",
    href: "/parent",
    emoji: "👨‍👩‍👧",
    title: "I'm a Parent",
    subtitle: "Detailed dashboard",
    description: "See nutrition data, reports, streaks, and blood report insights.",
    gradient: "from-amber-400 to-orange-500",
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-200 dark:border-amber-800",
    hoverScale: "hover:scale-105",
  },
];

export default function Home() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-10">
      <div className="text-center space-y-3">
        <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-teal-600 via-emerald-500 to-amber-500 bg-clip-text text-transparent">
          MunchkinLog
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
          Gamified nutrition tracking for diabetes prevention
        </p>
        <p className="text-sm text-zinc-500">Who are you?</p>
      </div>

      <div className={`grid gap-6 md:grid-cols-2 w-full max-w-2xl transition-all duration-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        {modes.map((m) => (
          <Link
            key={m.id}
            href={m.href}
            className={`group relative rounded-3xl ${m.bg} border-2 ${m.border} p-6 text-center shadow-lg ${m.hoverScale} hover:shadow-2xl transition-all duration-300 cursor-pointer`}
          >
            <div className="text-5xl mb-4 group-hover:scale-110 transition-transform duration-300">
              {m.emoji}
            </div>
            <h2 className="text-xl font-bold mb-1">{m.title}</h2>
            <p className={`text-sm font-semibold bg-gradient-to-r ${m.gradient} bg-clip-text text-transparent mb-2`}>
              {m.subtitle}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {m.description}
            </p>
            <div className={`absolute inset-x-0 bottom-0 h-1 rounded-b-3xl bg-gradient-to-r ${m.gradient} opacity-0 group-hover:opacity-100 transition-opacity`} />
          </Link>
        ))}
      </div>

      <p className="text-xs text-zinc-400 text-center max-w-sm">
        Demo for hackathon. Not medical advice. Parental consent assumed.
      </p>
    </div>
  );
}
