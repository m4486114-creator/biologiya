"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Pause, Play, Square, Volume2 } from "lucide-react";
import type { Lang } from "@/i18n/translations";
import {
  getInfoAudioState,
  pauseInfoAudio,
  playInfoAudio,
  resumeInfoAudio,
  stopInfoAudio,
  subscribeInfoAudio,
  type InfoAudioState,
} from "@/lib/geminiAudioPlayer";

interface InfoVoiceButtonProps {
  audioKey: string;
  text: string;
  lang?: Lang;
  testId?: string;
}

const LABELS: Record<
  Lang,
  { listen: string; loading: string; pause: string; resume: string; stop: string }
> = {
  uz: {
    listen: "Eshitish",
    loading: "Yuklanmoqda...",
    pause: "Pauza",
    resume: "Davom",
    stop: "To‘xtatish",
  },
  ru: {
    listen: "Озвучить",
    loading: "Загрузка...",
    pause: "Пауза",
    resume: "Продолжить",
    stop: "Стоп",
  },
  en: {
    listen: "Listen",
    loading: "Loading...",
    pause: "Pause",
    resume: "Resume",
    stop: "Stop",
  },
};

export function InfoVoiceButton({
  audioKey,
  text,
  lang = "uz",
  testId = "info-voice-btn",
}: InfoVoiceButtonProps) {
  const [audioState, setAudioState] = useState<InfoAudioState>(() =>
    getInfoAudioState(),
  );

  useEffect(() => {
    return subscribeInfoAudio(setAudioState);
  }, []);

  if (!text.trim()) return null;

  const isActive = audioState.activeKey === audioKey;
  const status = isActive ? audioState.status : "idle";
  const t = LABELS[lang] ?? LABELS.uz;

  return (
    <div
      data-testid={`${testId}-wrap`}
      className="inline-flex flex-wrap items-center gap-1.5 pt-1"
    >
      {status === "idle" && (
        <button
          type="button"
          data-testid={testId}
          onClick={() => void playInfoAudio(audioKey, text, lang)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-500/25 active:scale-95"
        >
          <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
          <span>{t.listen}</span>
        </button>
      )}

      {status === "loading" && (
        <>
          <span
            data-testid={`${testId}-loading`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/35 bg-purple-500/15 px-2.5 py-1 text-[11px] font-medium text-purple-200"
          >
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>{t.loading}</span>
          </span>
          <button
            type="button"
            data-testid={`${testId}-stop`}
            onClick={stopInfoAudio}
            aria-label={t.stop}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>{t.stop}</span>
          </button>
        </>
      )}

      {status === "playing" && (
        <>
          <button
            type="button"
            data-testid={`${testId}-pause`}
            onClick={pauseInfoAudio}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/30"
          >
            <Pause className="h-3 w-3" />
            <span>{t.pause}</span>
          </button>
          <button
            type="button"
            data-testid={`${testId}-stop`}
            onClick={stopInfoAudio}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/30"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>{t.stop}</span>
          </button>
        </>
      )}

      {status === "paused" && (
        <>
          <button
            type="button"
            data-testid={`${testId}-resume`}
            onClick={resumeInfoAudio}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>{t.resume}</span>
          </button>
          <button
            type="button"
            data-testid={`${testId}-stop`}
            onClick={stopInfoAudio}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/30"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>{t.stop}</span>
          </button>
        </>
      )}
    </div>
  );
}

