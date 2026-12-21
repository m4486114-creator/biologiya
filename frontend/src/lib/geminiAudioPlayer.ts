import { synthesizeAiSpeech, type GeminiVoiceName } from "@/lib/api";
import type { Lang } from "@/i18n/translations";

export type InfoAudioStatus = "idle" | "loading" | "playing" | "paused";

export interface InfoAudioState {
  activeKey: string | null;
  status: InfoAudioStatus;
}

export const CONSISTENT_GEMINI_VOICE: GeminiVoiceName = "Kore";

let currentState: InfoAudioState = { activeKey: null, status: "idle" };
let currentAudio: HTMLAudioElement | null = null;
let usingSpeechFallback = false;
let requestSeq = 0;

const audioCache = new Map<string, string>();
const listeners = new Set<(state: InfoAudioState) => void>();

function notify(next: InfoAudioState) {
  currentState = next;
  for (const listener of listeners) {
    listener(currentState);
  }
}

export function getInfoAudioState(): InfoAudioState {
  return currentState;
}

export function subscribeInfoAudio(
  listener: (state: InfoAudioState) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function stopInfoAudio(): void {
  requestSeq += 1;
  if (currentAudio) {
    currentAudio.onended = null;
    currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  usingSpeechFallback = false;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  if (currentState.status !== "idle" || currentState.activeKey !== null) {
    notify({ activeKey: null, status: "idle" });
  }
}

export function pauseInfoAudio(): void {
  if (currentState.status !== "playing") return;
  if (currentAudio) {
    currentAudio.pause();
    notify({ activeKey: currentState.activeKey, status: "paused" });
  } else if (
    usingSpeechFallback &&
    typeof window !== "undefined" &&
    "speechSynthesis" in window
  ) {
    window.speechSynthesis.pause();
    notify({ activeKey: currentState.activeKey, status: "paused" });
  }
}

export function resumeInfoAudio(): void {
  if (currentState.status !== "paused") return;
  if (currentAudio) {
    void currentAudio.play().catch(() => stopInfoAudio());
    notify({ activeKey: currentState.activeKey, status: "playing" });
  } else if (
    usingSpeechFallback &&
    typeof window !== "undefined" &&
    "speechSynthesis" in window
  ) {
    window.speechSynthesis.resume();
    notify({ activeKey: currentState.activeKey, status: "playing" });
  }
}

function playBrowserFallback(key: string, text: string, lang: Lang, seq: number) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    if (seq === requestSeq) stopInfoAudio();
    return;
  }
  window.speechSynthesis.cancel();
  usingSpeechFallback = true;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === "ru" ? "ru-RU" : lang === "en" ? "en-US" : "uz-UZ";
  utter.rate = 0.98;
  utter.onend = () => {
    if (seq === requestSeq) {
      usingSpeechFallback = false;
      notify({ activeKey: null, status: "idle" });
    }
  };
  utter.onerror = () => {
    if (seq === requestSeq) {
      usingSpeechFallback = false;
      notify({ activeKey: null, status: "idle" });
    }
  };
  notify({ activeKey: key, status: "playing" });
  window.speechSynthesis.speak(utter);
}

export async function playInfoAudio(
  key: string,
  text: string,
  lang: Lang = "uz",
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;

  if (currentState.activeKey === key && currentState.status === "paused") {
    resumeInfoAudio();
    return;
  }

  stopInfoAudio();
  const seq = ++requestSeq;
  const cacheKey = `${key}:${trimmed.slice(0, 80)}:${CONSISTENT_GEMINI_VOICE}`;

  try {
    let dataUrl = audioCache.get(cacheKey);
    if (!dataUrl) {
      notify({ activeKey: key, status: "loading" });
      const res = await synthesizeAiSpeech(trimmed, CONSISTENT_GEMINI_VOICE);
      if (seq !== requestSeq) return;
      dataUrl = `data:${res.mimeType};base64,${res.audioBase64}`;
      audioCache.set(cacheKey, dataUrl);
    }

    if (seq !== requestSeq) return;
    const audio = new Audio(dataUrl);
    currentAudio = audio;
    audio.onended = () => {
      if (seq === requestSeq) {
        currentAudio = null;
        notify({ activeKey: null, status: "idle" });
      }
    };
    audio.onerror = () => {
      if (seq === requestSeq) {
        currentAudio = null;
        playBrowserFallback(key, trimmed, lang, seq);
      }
    };
    notify({ activeKey: key, status: "playing" });
    await audio.play();
  } catch {
    if (seq === requestSeq) {
      playBrowserFallback(key, trimmed, lang, seq);
    }
  }
}

