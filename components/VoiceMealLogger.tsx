"use client";

import { useCallback, useEffect, useState } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RecognitionCtor = new () => any;

export function VoiceMealLogger({
  onLogged,
}: {
  onLogged?: (transcript: string) => void;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const w = typeof window !== "undefined" ? window : undefined;
    const Ctor = w &&
      ((w as unknown as { SpeechRecognition?: RecognitionCtor }).SpeechRecognition ||
        (w as unknown as { webkitSpeechRecognition?: RecognitionCtor })
          .webkitSpeechRecognition);
    setSupported(!!Ctor);
  }, []);

  const logMeal = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      setStatus("Saving...");
      setError(null);
      try {
        const res = await fetch("/api/log-meal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript: text }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to log");
        setStatus("Logged! Your buddy is checking it out...");
        const loggedText = text;
        setTranscript("");
        onLogged?.(loggedText);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error");
        setStatus("");
      }
    },
    [onLogged],
  );

  const startListen = useCallback(() => {
    setError(null);
    setStatus("");
    const w = window as unknown as {
      SpeechRecognition?: RecognitionCtor;
      webkitSpeechRecognition?: RecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Speech recognition not available in this browser.");
      return;
    }
    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (ev: Event) => {
      const sev = ev as unknown as { results: { [k: number]: { [k: number]: { transcript: string } } } };
      const text = sev.results[0]?.[0]?.transcript ?? "";
      setTranscript(text);
      setListening(false);
      void logMeal(text);
    };
    rec.onerror = () => {
      setListening(false);
      setError("Mic error — try again or type below.");
    };
    rec.onend = () => setListening(false);
    rec.start();
  }, [logMeal]);

  return (
    <div className="space-y-3 w-full">
      {!supported && (
        <p className="text-amber-700 dark:text-amber-400 text-sm rounded-lg bg-amber-50 dark:bg-amber-950/40 p-2">
          Voice works best in Chrome / Edge. You can still type below!
        </p>
      )}
      <button
        type="button"
        onClick={startListen}
        disabled={listening}
        className={`w-full rounded-2xl py-4 px-6 font-semibold text-white shadow-lg transition-all ${
          listening
            ? "bg-red-500 animate-pulse scale-105"
            : "bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 hover:shadow-xl hover:scale-[1.02]"
        }`}
      >
        {listening ? "🎙️ Listening..." : "🎤 Tell me what you ate!"}
      </button>
      <div>
        <label className="block text-xs text-zinc-500 mb-1">Or type it</label>
        <textarea
          className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm min-h-[72px] focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all"
          placeholder='e.g. "Two slices of pizza and apple juice"'
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
        />
        <button
          type="button"
          onClick={() => void logMeal(transcript)}
          disabled={!transcript.trim()}
          className="mt-2 rounded-xl py-2 px-4 text-sm font-medium bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 disabled:opacity-40 transition-colors"
        >
          Log meal
        </button>
      </div>
      {status && (
        <p className="text-sm text-teal-600 dark:text-teal-400 flex items-center gap-1.5">
          <span>✅</span> {status}
        </p>
      )}
      {error && (
        <p className="text-sm text-red-600 flex items-center gap-1.5">
          <span>⚠️</span> {error}
        </p>
      )}
      <p className="text-xs text-zinc-400">
        Estimates only — not medical advice.
      </p>
    </div>
  );
}
