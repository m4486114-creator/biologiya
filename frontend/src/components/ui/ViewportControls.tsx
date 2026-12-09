"use client";

import React from "react";
import {
  ArrowLeft,
  Hand,
  Layers,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { UI_TEXT, type Lang } from "@/i18n/translations";
import type { CameraPreset } from "@/types/anatomy";

interface ViewportControlsProps {
  lang?: Lang;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onEnableManualRotate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  hasSelectedTarget: boolean;
  canGoBack?: boolean;
  onGoBack?: () => void;
  onBackToBody?: () => void;
  onResetLayers?: () => void;
  isAnimationPlaying: boolean;
  onToggleAnimation: () => void;
  onReplayAnimation: () => void;
  onSelectPreset: (preset: CameraPreset) => void;
}

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "front", label: "Old" },
  { id: "back", label: "Orqa" },
  { id: "left", label: "Chap" },
  { id: "right", label: "O‘ng" },
  { id: "top", label: "Yuqori" },
  { id: "bottom", label: "Pastki" },
];

export function ViewportControls({
  lang = "uz",
  autoRotate,
  onToggleAutoRotate,
  onEnableManualRotate,
  onZoomIn,
  onZoomOut,
  onResetView,
  hasSelectedTarget,
  canGoBack = false,
  onGoBack,
  onBackToBody,
  onResetLayers,
  isAnimationPlaying,
  onToggleAnimation,
  onReplayAnimation,
  onSelectPreset,
}: ViewportControlsProps) {
  return (
    <div
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex flex-col items-center gap-1.5 px-2 sm:bottom-3 sm:gap-2 sm:px-3"
    >
      {/* Camera angle presets + compact back/reset navigation */}
      <div className="pointer-events-auto flex max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center gap-0.5 rounded-xl border border-cyan-500/20 bg-[#070d1a]/88 px-1.5 py-1 backdrop-blur-md sm:gap-1 sm:px-2">
        {canGoBack && onGoBack && (
          <button
            type="button"
            data-testid="ctrl-go-back"
            onClick={onGoBack}
            title="Orqaga qaytish"
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-cyan-200 transition hover:bg-cyan-500/20"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>{UI_TEXT[lang].back}</span>
          </button>
        )}
        {hasSelectedTarget && onBackToBody && (
          <button
            type="button"
            data-testid="ctrl-back-to-body"
            onClick={onBackToBody}
            title={UI_TEXT[lang].fullBody}
            className="min-h-[30px] rounded-lg bg-cyan-500/15 px-2 py-1 text-[11px] font-medium text-cyan-200 ring-1 ring-cyan-500/30 transition hover:bg-cyan-500/25"
          >
            {UI_TEXT[lang].fullBody}
          </button>
        )}
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectPreset(p.id)}
            className="min-h-[30px] rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-cyan-500/15 hover:text-cyan-200"
          >
            {p.label}
          </button>
        ))}
        {onResetLayers && (
          <button
            type="button"
            data-testid="ctrl-reset-layers"
            onClick={onResetLayers}
            title={UI_TEXT[lang].layersBtn}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-cyan-200"
          >
            <Layers className="h-3 w-3" />
            <span className="hidden sm:inline">{UI_TEXT[lang].layersBtn}</span>
          </button>
        )}
      </div>

      {/* Primary unified rotation / zoom / animation bar */}
      <div className="pointer-events-auto flex max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center gap-1 rounded-2xl border border-cyan-500/25 bg-[#070d1a]/92 p-1 shadow-2xl backdrop-blur-xl sm:gap-1.5 sm:p-1.5">
        <button
          type="button"
          data-testid="ctrl-auto-rotate"
          onClick={onToggleAutoRotate}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
            autoRotate
              ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{UI_TEXT[lang].autoRotate}</span>
        </button>

        <button
          type="button"
          data-testid="ctrl-manual-rotate"
          onClick={onEnableManualRotate}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
            !autoRotate
              ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          <Hand className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{UI_TEXT[lang].manualRotate}</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-slate-800" />

        <button
          type="button"
          data-testid="ctrl-zoom-in"
          onClick={onZoomIn}
          title={UI_TEXT[lang].zoomIn}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-cyan-200"
        >
          <ZoomIn className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{UI_TEXT[lang].zoomIn}</span>
        </button>

        <button
          type="button"
          data-testid="ctrl-zoom-out"
          onClick={onZoomOut}
          title={UI_TEXT[lang].zoomOut}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-cyan-200"
        >
          <ZoomOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{UI_TEXT[lang].zoomOut}</span>
        </button>

        <button
          type="button"
          data-testid="ctrl-reset-view"
          onClick={onResetView}
          title={UI_TEXT[lang].resetView}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-cyan-200"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{UI_TEXT[lang].resetView}</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-slate-800" />

        <button
          type="button"
          data-testid="ctrl-pause-animation"
          onClick={onToggleAnimation}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
            hasSelectedTarget
              ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
              : "bg-slate-900 text-slate-300 ring-1 ring-slate-700 hover:bg-slate-800"
          }`}
        >
          {isAnimationPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{UI_TEXT[lang].pauseAnim}</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{UI_TEXT[lang].playAnim}</span>
            </>
          )}
        </button>
        {hasSelectedTarget && (
          <button
            type="button"
            data-testid="ctrl-replay-animation"
            onClick={onReplayAnimation}
            title="Replay Animation"
            className="rounded-xl p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
