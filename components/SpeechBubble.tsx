"use client";

import { useEffect, useState } from "react";
import { speak, isMuted, toggleMute } from "@/lib/speak";

export function SpeechBubble({
  message,
  speaking: externalSpeaking,
}: {
  message: string | null;
  speaking?: boolean;
}) {
  const [muted, setMutedState] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setMutedState(isMuted());
  }, []);

  useEffect(() => {
    if (!message) return;
    setIsSpeaking(true);
    speak(message).finally(() => setIsSpeaking(false));
  }, [message]);

  if (!message) return null;

  const animating = externalSpeaking ?? isSpeaking;

  return (
    <div className="speech-bubble-enter relative max-w-sm">
      <div className="rounded-2xl bg-white dark:bg-zinc-900 border-2 border-teal-300 dark:border-teal-700 shadow-lg p-4 relative">
        <div className="absolute -bottom-2 left-8 w-4 h-4 bg-white dark:bg-zinc-900 border-b-2 border-r-2 border-teal-300 dark:border-teal-700 rotate-45" />

        <div className="flex items-start gap-2">
          <div className="flex-1">
            <p className={`text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 ${animating ? "speech-bubble-talking" : ""}`}>
              {message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const nowMuted = toggleMute();
              setMutedState(nowMuted);
            }}
            className="shrink-0 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label={muted ? "Unmute voice" : "Mute voice"}
            title={muted ? "Unmute voice" : "Mute voice"}
          >
            {muted ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-teal-600 dark:text-teal-400">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
