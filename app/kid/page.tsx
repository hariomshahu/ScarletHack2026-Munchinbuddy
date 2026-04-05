"use client";

import { useCallback, useEffect, useState } from "react";
import { ChildAvatar } from "@/components/ChildAvatar";
import { ChatInput } from "@/components/ChatInput";
import type { ChatMessage, ChatResponseData } from "@/components/ChatInput";
import type { AvatarStateKey } from "@/lib/avatar";

type Summary = {
  child: { id: string; name: string; demoWeightKg: number };
  caloriesIn: number;
  totalBurnEstimate: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  avatar: { stateKey: AvatarStateKey; transitionHint: string };
};

type GameData = {
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  badgesJson: string;
};

export default function KidHome() {
  const [data, setData] = useState<Summary | null>(null);
  const [game, setGame] = useState<GameData | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, gameRes] = await Promise.all([
        fetch("/api/today-summary"),
        fetch("/api/game"),
      ]);
      if (summaryRes.ok) setData(await summaryRes.json());
      if (gameRes.ok) setGame(await gameRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const handleChatResponse = useCallback(
    (_msg: ChatMessage, mealLogged: boolean, chatData?: ChatResponseData) => {
      if (chatData?.avatar) {
        setData((prev) =>
          prev
            ? { ...prev, avatar: chatData.avatar as Summary["avatar"] }
            : prev,
        );
      }
      if (mealLogged) void refresh();
    },
    [refresh],
  );

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <div className="text-4xl animate-bounce">🎮</div>
        <div className="animate-pulse text-zinc-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (!data) return null;

  const earnedBadges: string[] = game ? JSON.parse(game.badgesJson) : [];

  return (
    <div className="max-w-md mx-auto space-y-5 pb-6">
      {/* Avatar */}
      <div className="flex justify-center pt-2">
        <ChildAvatar stateKey={data.avatar.stateKey} childName={data.child.name} />
      </div>

      {/* Streak + Level — single compact line */}
      {game && (
        <div className="flex items-center justify-center gap-4 text-sm">
          <span className="flex items-center gap-1">
            <span className="text-lg">🔥</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-200">{game.currentStreak}</span>
            <span className="text-zinc-400">day streak</span>
          </span>
          <span className="text-zinc-300 dark:text-zinc-600">·</span>
          <span className="text-zinc-500">Lv {game.level}</span>
          <span className="text-zinc-300 dark:text-zinc-600">·</span>
          <span className="text-zinc-500">{game.xp} XP</span>
        </div>
      )}

      {/* Earned badges — inline pills */}
      {earnedBadges.length > 0 && (
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {earnedBadges.slice(0, 6).map((id) => {
            const emojiMap: Record<string, string> = {
              first_bite: "🍽️", streak_3: "🔥", streak_7: "⚔️",
              streak_14: "🏰", veggie_hero: "🥦", muscle_builder: "💪", sugar_free_day: "🍬",
            };
            return (
              <span
                key={id}
                className="text-lg"
                title={id.replace(/_/g, " ")}
              >
                {emojiMap[id] ?? "🏅"}
              </span>
            );
          })}
        </div>
      )}

      {/* Chat */}
      <section className="rounded-2xl bg-white dark:bg-zinc-900 border border-teal-200 dark:border-teal-800 p-3 shadow-sm">
        <ChatInput onResponse={handleChatResponse} mode="kid" childId={data.child.id} />
      </section>
    </div>
  );
}
