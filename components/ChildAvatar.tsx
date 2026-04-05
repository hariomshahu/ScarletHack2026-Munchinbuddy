"use client";

import type { AvatarStateKey } from "@/lib/avatar";

const stateLabels: Record<AvatarStateKey, string> = {
  baseline: "Balanced buddy",
  strong: "Protein power!",
  energy_high: "Super active!",
  heavy: "Ugh, tummy hurts!",
  tired_low_fuel: "So sleepy...",
};

const stateEmoji: Record<AvatarStateKey, string> = {
  baseline: "😊",
  strong: "💪",
  energy_high: "⚡",
  heavy: "🤢",
  tired_low_fuel: "😴",
};

function wrapClass(stateKey: AvatarStateKey): string {
  const base = "avatar-svg-wrap";
  if (stateKey === "heavy") return `${base} avatar-svg-wrap--heavy`;
  if (stateKey === "energy_high") return `${base} avatar-svg-wrap--energy`;
  if (stateKey === "tired_low_fuel") return `${base} avatar-svg-wrap--tired`;
  if (stateKey === "strong") return `${base} avatar-svg-wrap--strong`;
  return base;
}

export function ChildAvatar({
  stateKey,
  childName,
}: {
  stateKey: AvatarStateKey;
  childName: string;
}) {
  const strong = stateKey === "strong";
  const tired = stateKey === "tired_low_fuel";
  const energetic = stateKey === "energy_high";
  const bulky = stateKey === "heavy";

  const skin = "url(#kidSkin)";
  const shirtColor = bulky ? "#e11d48" : strong ? "#7c3aed" : energetic ? "#f59e0b" : "#14b8a6";
  const shirtColorDark = bulky ? "#be123c" : strong ? "#6d28d9" : energetic ? "#d97706" : "#0d9488";
  const shorts = bulky ? "#fb923c" : "#fcd34d";
  const hair = "#78350f";

  const torsoPath = bulky
    ? "M 56 100 Q 100 78 144 100 L 140 174 L 60 174 Z"
    : strong
      ? "M 72 98 Q 100 88 128 98 L 124 168 L 76 168 Z"
      : "M 76 102 Q 100 92 124 102 L 122 168 L 78 168 Z";

  const headY = tired ? 32 : 26;
  const headRx = bulky ? 50 : 42;
  const headRy = bulky ? 50 : 46;
  const cheekOpacity = bulky ? 0.65 : 0.35;
  const cheekRx = bulky ? 14 : 8;
  const cheekRy = bulky ? 9 : 5;

  const legWidth = bulky ? 32 : 24;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`relative avatar-scene rounded-3xl px-2 pt-4 ${
          energetic
            ? "bg-gradient-to-b from-amber-100 via-yellow-50 to-teal-50 dark:from-amber-950/40 dark:via-zinc-900 dark:to-teal-950/50"
            : strong
              ? "bg-gradient-to-b from-violet-100 via-purple-50 to-indigo-50 dark:from-violet-950/50 dark:via-zinc-900 dark:to-indigo-950/40"
              : bulky
                ? "bg-gradient-to-b from-rose-50 via-orange-50 to-amber-50 dark:from-rose-950/40 dark:via-zinc-900 dark:to-amber-950/40"
                : tired
                  ? "bg-gradient-to-b from-slate-100 via-zinc-100 to-slate-50 dark:from-slate-900/50 dark:via-zinc-900 dark:to-slate-950/50"
                  : "bg-gradient-to-b from-teal-50/90 via-emerald-50/80 to-cyan-50/90 dark:from-teal-950/50 dark:via-zinc-900 dark:to-emerald-950/40"
        } shadow-xl border border-teal-200/50 dark:border-teal-900/60`}
        aria-label={`Avatar for ${childName}, ${stateLabels[stateKey]}`}
      >
        {energetic && (
          <div className="absolute inset-0 overflow-visible pointer-events-none z-10">
            <span className="avatar-sparkle" style={{ top: "4%", right: "10%" }} aria-hidden>⚡</span>
            <span className="avatar-sparkle" style={{ top: "18%", left: "8%" }} aria-hidden>✨</span>
            <span className="avatar-sparkle" style={{ bottom: "32%", right: "2%" }} aria-hidden>⭐</span>
          </div>
        )}

        {strong && (
          <div className="absolute inset-0 overflow-visible pointer-events-none z-10">
            <span className="avatar-sparkle" style={{ top: "6%", right: "8%" }} aria-hidden>💪</span>
            <span className="avatar-sparkle" style={{ top: "22%", left: "6%" }} aria-hidden>🏋️</span>
          </div>
        )}

        <div className="avatar-shadow-oval" aria-hidden />
        <div className={wrapClass(stateKey)}>
          <svg
            viewBox="0 0 200 240"
            className="w-full h-[220px] drop-shadow-md"
            role="img"
            aria-hidden
          >
            <defs>
              <linearGradient id="kidSkin" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fde4d0" />
                <stop offset="100%" stopColor="#f5c9a8" />
              </linearGradient>
              <linearGradient id="shirtGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={shirtColor} />
                <stop offset="100%" stopColor={shirtColorDark} />
              </linearGradient>
            </defs>

            {/* Feet */}
            <ellipse cx="88" cy="208" rx="14" ry="20" fill={skin} />
            <ellipse cx="112" cy="208" rx="14" ry="20" fill={skin} />

            {/* Legs */}
            <rect x={100 - legWidth / 2 - 12} y="170" width={legWidth} height="44" rx="8" fill={shorts} />
            <rect x={100 + 12 - legWidth / 2} y="170" width={legWidth} height="44" rx="8" fill={shorts} />

            {/* Torso */}
            <path d={torsoPath} fill="url(#shirtGrad)" className="avatar-morph-transition" />

            {/* Belly bulge for heavy state */}
            {bulky && (
              <>
                <ellipse cx="100" cy="148" rx="36" ry="24" fill={shirtColorDark} opacity="0.3" />
                <ellipse cx="100" cy="152" rx="30" ry="18" fill={shirtColorDark} opacity="0.15" />
              </>
            )}

            {/* Left arm */}
            <g className={strong ? "avatar-arm-l avatar-arm-l--strong" : "avatar-arm-l"}>
              <path
                d={strong
                  ? "M 72 108 L 50 132 Q 44 138 48 148 L 56 145 Q 50 138 60 125 L 74 112 Z"
                  : "M 76 108 L 58 145 Q 54 155 62 162 L 68 158 Q 64 148 72 128 L 78 112 Z"
                }
                fill={skin}
              />
              {strong && (
                <ellipse cx="56" cy="130" rx="8" ry="6" fill={skin} opacity="0.8" />
              )}
            </g>

            {/* Right arm */}
            <g className={strong ? "avatar-arm-r avatar-arm-r--strong" : "avatar-arm-r"}>
              <path
                d={strong
                  ? "M 128 108 L 150 132 Q 156 138 152 148 L 144 145 Q 150 138 140 125 L 126 112 Z"
                  : "M 124 108 L 142 145 Q 146 155 138 162 L 132 158 Q 136 148 128 128 L 122 112 Z"
                }
                fill={skin}
              />
              {strong && (
                <ellipse cx="144" cy="130" rx="8" ry="6" fill={skin} opacity="0.8" />
              )}
            </g>

            {/* Neck */}
            <rect x="92" y="96" width="16" height="14" rx="4" fill={skin} />

            {/* Head */}
            <ellipse cx="100" cy={72 + (headY - 26)} rx={headRx} ry={headRy} fill={skin} className="avatar-morph-transition" />

            {/* Hair */}
            <path
              d={`M 58 ${64 + (headY - 26)} Q 58 ${28 + (headY - 26)} 100 ${24 + (headY - 26)} Q 142 ${28 + (headY - 26)} 142 ${64 + (headY - 26)} Q 140 ${48 + (headY - 26)} 100 ${44 + (headY - 26)} Q 60 ${48 + (headY - 26)} 58 ${64 + (headY - 26)} Z`}
              fill={hair}
            />
            <ellipse cx="100" cy={58 + (headY - 26)} rx="38" ry="22" fill={hair} opacity="0.9" />

            {/* Cheeks */}
            <ellipse cx="74" cy={78 + (headY - 26)} rx={cheekRx} ry={cheekRy} fill="#fb7185" opacity={cheekOpacity} className="avatar-morph-transition" />
            <ellipse cx="126" cy={78 + (headY - 26)} rx={cheekRx} ry={cheekRy} fill="#fb7185" opacity={cheekOpacity} className="avatar-morph-transition" />

            {/* Eyes */}
            <g className={tired ? "avatar-eye avatar-eye--tired" : bulky ? "avatar-eye avatar-eye--heavy" : "avatar-eye"}>
              <ellipse cx="84" cy={70 + (headY - 26)} rx="8" ry={tired ? 3 : bulky ? 5 : 8} fill="white" />
              <ellipse cx="116" cy={70 + (headY - 26)} rx="8" ry={tired ? 3 : bulky ? 5 : 8} fill="white" />
              {/* Heavy: droopy eyelids */}
              {bulky && (
                <>
                  <path d={`M 76 ${65 + (headY - 26)} Q 84 ${62 + (headY - 26)} 92 ${65 + (headY - 26)}`} fill="#f5c9a8" />
                  <path d={`M 108 ${65 + (headY - 26)} Q 116 ${62 + (headY - 26)} 124 ${65 + (headY - 26)}`} fill="#f5c9a8" />
                </>
              )}
            </g>

            {!tired && (
              <>
                <circle cx="86" cy={70 + (headY - 26)} r={energetic ? 5 : bulky ? 3 : 4} fill="#1e293b" />
                <circle cx="118" cy={70 + (headY - 26)} r={energetic ? 5 : bulky ? 3 : 4} fill="#1e293b" />
                {!bulky && (
                  <>
                    <circle cx="87" cy={68 + (headY - 26)} r="1.2" fill="white" />
                    <circle cx="119" cy={68 + (headY - 26)} r="1.2" fill="white" />
                  </>
                )}
                {energetic && (
                  <>
                    <circle cx="85" cy={66 + (headY - 26)} r="0.8" fill="white" />
                    <circle cx="117" cy={66 + (headY - 26)} r="0.8" fill="white" />
                  </>
                )}
              </>
            )}

            {tired && (
              <>
                <line x1="78" y1={70 + (headY - 26)} x2="90" y2={70 + (headY - 26)} stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
                <line x1="110" y1={70 + (headY - 26)} x2="122" y2={70 + (headY - 26)} stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
              </>
            )}

            {/* Mouth */}
            {bulky ? (
              <ellipse
                cx="100"
                cy={92 + (headY - 26)}
                rx="7"
                ry="5"
                fill="#9a3412"
                opacity="0.8"
              />
            ) : (
              <path
                d={
                  strong
                    ? `M 82 ${92 + (headY - 26)} Q 100 ${106 + (headY - 26)} 118 ${92 + (headY - 26)}`
                    : tired
                      ? `M 90 ${90 + (headY - 26)} Q 100 ${84 + (headY - 26)} 110 ${90 + (headY - 26)}`
                      : energetic
                        ? `M 80 ${88 + (headY - 26)} Q 100 ${106 + (headY - 26)} 120 ${88 + (headY - 26)}`
                        : `M 84 ${88 + (headY - 26)} Q 100 ${100 + (headY - 26)} 116 ${88 + (headY - 26)}`
                }
                fill="none"
                stroke="#9a3412"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}

            {/* Tired: Z-z-z */}
            {tired && (
              <g className="avatar-zzz" opacity="0.6">
                <text x="140" y="46" fontSize="14" fill="#64748b" fontWeight="bold">z</text>
                <text x="150" y="34" fontSize="11" fill="#64748b" fontWeight="bold">z</text>
                <text x="158" y="24" fontSize="9" fill="#64748b" fontWeight="bold">z</text>
              </g>
            )}

            {/* Heavy: sweat drops and food coma indicators */}
            {bulky && (
              <g opacity="0.7">
                <text x="144" y={52 + (headY - 26)} fontSize="12" fill="#38bdf8">💧</text>
                <text x="48" y={60 + (headY - 26)} fontSize="10" fill="#38bdf8">💧</text>
                <circle cx="148" cy={48 + (headY - 26)} r="3" fill="#7dd3fc" opacity="0.6" />
                <circle cx="52" cy={56 + (headY - 26)} r="2.5" fill="#7dd3fc" opacity="0.5" />
              </g>
            )}

            {/* Strong: headband */}
            {strong && (
              <rect x="62" y={56 + (headY - 26)} width="76" height="5" rx="2.5" fill="#ef4444" opacity="0.85" />
            )}
          </svg>
        </div>
        <p className="text-center text-xs font-semibold text-teal-900 dark:text-teal-200 pb-2 -mt-1">
          {childName}
        </p>
      </div>

      <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
        {stateEmoji[stateKey]} {stateLabels[stateKey]}
      </p>
    </div>
  );
}
