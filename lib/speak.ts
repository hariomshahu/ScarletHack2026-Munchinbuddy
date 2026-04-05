let muted = false;
let currentAudio: HTMLAudioElement | null = null;

export function isMuted(): boolean {
  return muted;
}

export function setMuted(v: boolean): void {
  muted = v;
  if (v) stop();
}

export function toggleMute(): boolean {
  setMuted(!muted);
  return muted;
}

export function stop(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowserTTS(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!window.speechSynthesis) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.pitch = 1.5;
    utter.rate = 0.92;
    utter.volume = 1;
    const voices = window.speechSynthesis.getVoices();
    const english = voices.filter((v) => v.lang.startsWith("en"));
    const preferred = ["Samantha", "Karen", "Moira", "Fiona", "Google US English", "Microsoft Zira"];
    for (const name of preferred) {
      const match = english.find((v) => v.name.includes(name));
      if (match) { utter.voice = match; break; }
    }
    if (!utter.voice && english[0]) utter.voice = english[0];
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
  });
}

async function speakWithElevenLabs(text: string): Promise<boolean> {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.slice(0, 500) }),
    });

    if (!res.ok) return false;

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;

    return new Promise<boolean>((resolve) => {
      audio.onended = () => {
        URL.revokeObjectURL(url);
        currentAudio = null;
        resolve(true);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        currentAudio = null;
        resolve(false);
      };
      audio.play().catch(() => {
        URL.revokeObjectURL(url);
        currentAudio = null;
        resolve(false);
      });
    });
  } catch {
    return false;
  }
}

export async function speak(text: string): Promise<void> {
  if (muted || typeof window === "undefined") return;

  stop();

  const ok = await speakWithElevenLabs(text);
  if (!ok) {
    await speakWithBrowserTTS(text);
  }
}
