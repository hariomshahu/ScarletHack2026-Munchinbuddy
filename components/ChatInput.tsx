"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { speak, isMuted, toggleMute } from "@/lib/speak";

type RecognitionCtor = new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: Event) => void) | null;
  onerror: ((ev: Event) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  intent?: string;
  periodLabel?: string;
  mealLogged?: boolean;
  timestamp: number;
};

const PLACEHOLDER_HINTS = [
  "I had pizza for lunch...",
  "What should I eat next?",
  "I need more protein...",
  "I ate cereal and milk",
  "How many calories left?",
  "Tell me a food fact!",
];

export type ChatResponseData = {
  message: string;
  intent: string;
  mealLogged?: boolean;
  avatar?: { stateKey: string; transitionHint: string };
  gameUpdate?: Record<string, unknown>;
};

export function ChatInput({
  onResponse,
  mode,
  childId,
}: {
  onResponse?: (msg: ChatMessage, mealLogged: boolean, data?: ChatResponseData) => void;
  mode?: "kid" | "parent";
  childId?: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [speaking_, setSpeaking] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [voiceSupported, setVoiceSupported] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMutedState(isMuted());
    const w = typeof window !== "undefined" ? window : undefined;
    const Ctor =
      w &&
      ((w as unknown as { SpeechRecognition?: RecognitionCtor }).SpeechRecognition ||
        (w as unknown as { webkitSpeechRecognition?: RecognitionCtor }).webkitSpeechRecognition);
    setVoiceSupported(!!Ctor);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDER_HINTS.length);
    }, 3500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text: trimmed,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setSending(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed, mode, childId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");

        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.message,
          intent: data.intent,
          periodLabel: data.periodLabel,
          mealLogged: data.mealLogged,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, aiMsg]);

        setSpeaking(true);
        speak(data.message).finally(() => setSpeaking(false));

        onResponse?.(aiMsg, !!data.mealLogged, data as ChatResponseData);
      } catch (e) {
        const errMsg: ChatMessage = {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: e instanceof Error ? e.message : "Something went wrong. Try again!",
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errMsg]);
      } finally {
        setSending(false);
      }
    },
    [sending, onResponse],
  );

  const [micError, setMicError] = useState<string | null>(null);

  const startListen = useCallback(() => {
    setMicError(null);
    const w = window as unknown as {
      SpeechRecognition?: RecognitionCtor;
      webkitSpeechRecognition?: RecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setMicError("Speech recognition not supported. Use Chrome or Edge.");
      return;
    }

    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";
    setListening(true);

    rec.onresult = (ev: Event) => {
      const sev = ev as unknown as {
        results: { [k: number]: { [k: number]: { transcript: string } } };
      };
      const text = sev.results[0]?.[0]?.transcript ?? "";
      setListening(false);
      if (text) void sendMessage(text);
    };
    rec.onerror = (ev: Event) => {
      setListening(false);
      const errorEvent = ev as unknown as { error?: string };
      const code = errorEvent.error ?? "unknown";
      const messages: Record<string, string> = {
        "not-allowed": "Mic permission denied. Allow microphone access in browser settings.",
        "no-speech": "No speech detected. Try again and speak clearly.",
        "audio-capture": "No microphone found. Check your mic is connected.",
        "network": "Network error — speech recognition needs an internet connection (Chrome sends audio to Google servers).",
        "aborted": "Listening was cancelled.",
      };
      setMicError(messages[code] ?? `Mic error: ${code}. Try Chrome and check mic permissions.`);
    };
    rec.onend = () => setListening(false);

    try {
      rec.start();
    } catch (e) {
      setListening(false);
      setMicError(e instanceof Error ? e.message : "Failed to start mic.");
    }
  }, [sendMessage]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const intentBadge = (intent?: string, periodLabel?: string) => {
    if (!intent) return null;
    const map: Record<string, { emoji: string; label: string; color: string }> = {
      log_meal: { emoji: "🍽️", label: "Logged", color: "bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300" },
      ask_nutrition: { emoji: "🥗", label: "Nutrition", color: "bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300" },
      general_chat: { emoji: "💬", label: "Chat", color: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300" },
    };
    const info = map[intent];
    if (!info) return null;
    const label = intent === "ask_nutrition" && periodLabel
      ? `${info.label} · ${periodLabel}`
      : info.label;
    return (
      <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${info.color}`}>
        {info.emoji} {label}
      </span>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat history */}
      <div className="flex-1 overflow-y-auto space-y-3 px-1 py-2 min-h-[120px] max-h-[350px]">
        {messages.length === 0 && (
          <p className="text-center text-xs text-zinc-400 py-6">
            Tell me what you ate or ask anything!
          </p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-teal-500 text-white rounded-br-md"
                  : "bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-bl-md shadow-sm"
              }`}
            >
              <p>{msg.text}</p>
              {msg.role === "assistant" && (
                <div className="flex items-center gap-2 mt-1.5">
                  {intentBadge(msg.intent, msg.periodLabel)}
                  {msg.mealLogged && (
                    <span className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">
                      ✅ Meal saved
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <div className="flex gap-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-zinc-200 dark:border-zinc-700 pt-3 mt-2">
        {!voiceSupported && (
          <p className="text-[11px] text-amber-600 dark:text-amber-400 mb-2">
            Voice works best in Chrome / Edge. You can still type!
          </p>
        )}
        {micError && (
          <div className="flex items-start gap-2 mb-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-2">
            <span className="text-red-500 shrink-0 mt-0.5">⚠️</span>
            <p className="text-[11px] text-red-700 dark:text-red-300">{micError}</p>
            <button type="button" onClick={() => setMicError(null)} className="ml-auto shrink-0 text-red-400 hover:text-red-600 text-xs">✕</button>
          </div>
        )}
        <div className="flex items-center gap-2">
          {/* Mic button */}
          {voiceSupported && (
            <button
              type="button"
              onClick={startListen}
              disabled={listening || sending}
              className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                listening
                  ? "bg-red-500 text-white animate-pulse scale-110"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-teal-100 dark:hover:bg-teal-900/40 hover:text-teal-600"
              }`}
              aria-label={listening ? "Listening..." : "Voice input"}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>
          )}

          {/* Text input */}
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={PLACEHOLDER_HINTS[placeholderIdx]}
            disabled={sending}
            className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm focus:ring-2 focus:ring-teal-400 focus:border-teal-400 outline-none transition-all disabled:opacity-50"
          />

          {/* Send button */}
          <button
            type="button"
            onClick={() => void sendMessage(input)}
            disabled={!input.trim() || sending}
            className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white flex items-center justify-center disabled:opacity-40 hover:shadow-lg hover:scale-105 transition-all"
            aria-label="Send"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>

          {/* Mute toggle */}
          <button
            type="button"
            onClick={() => {
              const nowMuted = toggleMute();
              setMutedState(nowMuted);
            }}
            className="shrink-0 p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label={muted ? "Unmute voice" : "Mute voice"}
            title={muted ? "Unmute" : "Mute"}
          >
            {muted ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={speaking_ ? "text-teal-500 animate-pulse" : "text-teal-600 dark:text-teal-400"}>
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
