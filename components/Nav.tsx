"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const modeLinks: Record<string, Array<{ href: string; label: string }>> = {
  kid: [
    { href: "/kid", label: "Home" },
    { href: "/kid/leaderboard", label: "Leaderboard" },
  ],
  parent: [
    { href: "/parent", label: "Dashboard" },
    { href: "/log", label: "Meal Log" },
    { href: "/activity", label: "Activity" },
    { href: "/blood-report", label: "Health" },
    { href: "/reports", label: "Reports" },
  ],
};

function detectMode(pathname: string): string | null {
  if (pathname.startsWith("/kid")) return "kid";
  if (pathname.startsWith("/parent") || pathname.startsWith("/log") || pathname.startsWith("/reports") || pathname.startsWith("/activity") || pathname.startsWith("/blood-report")) return "parent";
  return null;
}

export function Nav() {
  const pathname = usePathname();
  const mode = detectMode(pathname);
  const links = mode ? modeLinks[mode] ?? [] : [];

  const modeLabel: Record<string, string> = {
    kid: "Kid Mode",
    parent: "Parent Mode",
  };

  return (
    <header className="border-b border-teal-200/60 dark:border-teal-900/40 bg-gradient-to-r from-teal-50/90 via-white/90 to-amber-50/90 dark:from-teal-950/80 dark:via-zinc-950/90 dark:to-amber-950/80 backdrop-blur-md sticky top-0 z-50">
      <div className="mx-auto max-w-5xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-teal-700 dark:text-teal-400 text-lg tracking-tight">
          <span className="text-2xl" aria-hidden>🍎</span>
          MunchkinLog
        </Link>
        <div className="flex items-center gap-4">
          {mode && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300">
              {modeLabel[mode]}
            </span>
          )}
          <nav className="flex flex-wrap gap-5 text-sm font-medium">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`transition-colors ${
                  pathname === l.href
                    ? "text-teal-700 dark:text-teal-300 font-semibold"
                    : "text-zinc-600 hover:text-teal-600 dark:text-zinc-400 dark:hover:text-teal-400"
                }`}
              >
                {l.label}
              </Link>
            ))}
            {mode && (
              <Link
                href="/"
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
                title="Switch mode"
              >
                Switch
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
