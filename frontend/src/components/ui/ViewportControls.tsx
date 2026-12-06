"use client";

import React from "react";
import {
  Hand,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { CameraPreset } from "@/types/anatomy";

interface ViewportControlsProps {
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onEnableManualRotate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  hasSelectedOrgan: boolean;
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
  autoRotate,
  onToggleAutoRotate,
  onEnableManualRotate,
  onZoomIn,
  onZoomOut,
  onResetView,
  hasSelectedOrgan,
  isAnimationPlaying,
  onToggleAnimation,
  onReplayAnimation,
  onSelectPreset,
}: ViewportControlsProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex flex-col items-center gap-1.5 px-2 sm:bottom-4 sm:gap-2 sm:px-3">
      {/* Camera angle presets */}
      <div className="pointer-events-auto flex max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center gap-0.5 rounded-xl border border-slate-800/90 bg-slate-950/85 px-1.5 py-1 backdrop-blur-md sm:gap-1 sm:px-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectPreset(p.id)}
            className="min-h-[30px] rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Primary unified rotation / zoom / animation bar */}
      <div className="pointer-events-auto flex max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center gap-1 rounded-2xl border border-slate-800/90 bg-slate-950/90 p-1 shadow-2xl backdrop-blur-xl sm:gap-1.5 sm:p-1.5">
        <button
          type="button"
          data-testid="ctrl-auto-rotate"
          onClick={onToggleAutoRotate}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
            autoRotate
              ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Auto Rotate</span>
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
          <span className="hidden sm:inline">Manual Rotate</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-slate-800" />

        <button
          type="button"
          data-testid="ctrl-zoom-in"
          onClick={onZoomIn}
          title="Zoom In"
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <ZoomIn className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Zoom In</span>
        </button>

        <button
          type="button"
          data-testid="ctrl-zoom-out"
          onClick={onZoomOut}
          title="Zoom Out"
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <ZoomOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Zoom Out</span>
        </button>

        <button
          type="button"
          data-testid="ctrl-reset-view"
          onClick={onResetView}
          title="Reset View"
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Reset View</span>
        </button>

        {hasSelectedOrgan && (
          <>
            <div className="mx-0.5 h-5 w-px bg-slate-800" />
            <button
              type="button"
              data-testid="ctrl-pause-animation"
              onClick={onToggleAnimation}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/40 transition hover:bg-emerald-500/30"
            >
              {isAnimationPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Pause Animation</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Play Animation</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="ctrl-replay-animation"
              onClick={onReplayAnimation}
              title="Replay Animation"
              className="rounded-xl p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

