"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Layers,
  List,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { AnatomyCanvas } from "@/components/three/AnatomyCanvas";
import { OrganInfoPanel } from "@/components/ui/OrganInfoPanel";
import { OrganSidebar } from "@/components/ui/OrganSidebar";
import { ViewportControls } from "@/components/ui/ViewportControls";
import { fetchOrgans, fetchSystems } from "@/lib/api";
import type {
  AnatomySystem,
  CameraPreset,
  InternalPart,
  LayerKey,
  LayerVisibility,
  Organ,
} from "@/types/anatomy";

const LAYER_ITEMS: { key: LayerKey; label: string }[] = [
  { key: "skin", label: "Teri" },
  { key: "muscles", label: "Mushak" },
  { key: "skeleton", label: "Skelet" },
  { key: "vessels", label: "Qon tomirlar" },
  { key: "nerves", label: "Asab" },
  { key: "organs", label: "Organlar" },
];

export default function AnatomyLabPage() {
  const [systems, setSystems] = useState<AnatomySystem[]>([]);
  const [organs, setOrgans] = useState<Organ[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSystem, setSelectedSystem] = useState("all");
  const [selectedOrgan, setSelectedOrgan] = useState<Organ | null>(null);
  const [selectedPart, setSelectedPart] = useState<InternalPart | null>(null);

  const [layers, setLayers] = useState<LayerVisibility>({
    skin: true,
    muscles: true,
    skeleton: true,
    vessels: true,
    nerves: true,
    organs: true,
  });

  // Rotation & animation state (preserved smoothly across organ switches)
  const [autoRotate, setAutoRotate] = useState(true);
  const [isAnimationPlaying, setIsAnimationPlaying] = useState(true);
  const [replayToken, setReplayToken] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{
    dir: "in" | "out";
    tick: number;
  } | null>(null);
  const [resetTick, setResetTick] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<{
    preset: CameraPreset;
    tick: number;
  } | null>(null);

  const [fpsInfo, setFpsInfo] = useState<{ fps: number; low: boolean }>({
    fps: 60,
    low: false,
  });

  // Mobile/tablet drawers
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const [sysData, orgData] = await Promise.all([
        fetchSystems(),
        fetchOrgans(),
      ]);
      setSystems(sysData);
      setOrgans(orgData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Server bilan bog‘lanishda xatolik yuz berdi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchSystems(), fetchOrgans()])
      .then(([sysData, orgData]) => {
        if (!active) return;
        setSystems(sysData);
        setOrgans(orgData);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Server bilan bog‘lanishda xatolik yuz berdi.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredOrgans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return organs.filter((o) => {
      if (selectedSystem !== "all" && o.systemSlug !== selectedSystem) {
        return false;
      }
      if (!q) return true;
      return (
        o.nameUz.toLowerCase().includes(q) ||
        o.nameLatin.toLowerCase().includes(q) ||
        o.slug.toLowerCase().includes(q)
      );
    });
  }, [organs, selectedSystem, searchQuery]);

  const handleSelectOrgan = useCallback((organ: Organ) => {
    setSelectedOrgan(organ);
    setSelectedPart(null);
    setAutoRotate(true);
    setIsAnimationPlaying(true);
    setRightOpen(true);
  }, []);

  const handleSelectOrganBySlug = useCallback(
    (slug: string) => {
      const found = organs.find((o) => o.slug === slug);
      if (found) {
        handleSelectOrgan(found);
      }
    },
    [organs, handleSelectOrgan],
  );

  const handleBackToBody = useCallback(() => {
    setSelectedOrgan(null);
    setSelectedPart(null);
    setResetTick((t) => t + 1);
  }, []);

  const toggleLayer = (key: LayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Keyboard navigation (+ / - zoom, R reset, Space pause/play, Escape close/back)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoomCommand((prev) => ({ dir: "in", tick: (prev?.tick ?? 0) + 1 }));
      } else if (e.key === "-") {
        e.preventDefault();
        setZoomCommand((prev) => ({ dir: "out", tick: (prev?.tick ?? 0) + 1 }));
      } else if (e.key === "r" || e.key === "R") {
        setResetTick((t) => t + 1);
        setAutoRotate(true);
      } else if (e.key === " ") {
        e.preventDefault();
        if (selectedOrgan) {
          setIsAnimationPlaying((p) => !p);
        } else {
          setAutoRotate((v) => !v);
        }
      } else if (e.key === "Escape") {
        if (leftOpen) setLeftOpen(false);
        else if (rightOpen) setRightOpen(false);
        else if (selectedOrgan) handleBackToBody();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedOrgan, leftOpen, rightOpen, handleBackToBody]);

  return (
    <div
      style={{ height: "100dvh", width: "100vw" }}
      className="flex h-dvh w-screen flex-col overflow-hidden bg-slate-950"
    >
      {/* Minimal Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/90 px-2.5 py-2 backdrop-blur-xl sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setLeftOpen(true)}
            aria-label="Organlar ro'yxatini ochish"
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-800 lg:hidden"
          >
            <List className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden xs:inline sm:inline">Organlar</span>
          </button>

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <div className="h-2 w-2 shrink-0 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8] sm:h-2.5 sm:w-2.5" />
            <h1 className="truncate text-[11px] font-bold tracking-wide text-white sm:text-sm">
              3D INSON ANATOMIYASI
            </h1>
          </div>
        </div>

        {/* Layer toggles (desktop header) */}
        {!selectedOrgan && (
          <div className="hidden flex-wrap items-center gap-1 lg:flex">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              Qatlamlar:
            </span>
            {LAYER_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                data-testid={`layer-toggle-${item.key}`}
                onClick={() => toggleLayer(item.key)}
                className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  layers[item.key]
                    ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
                    : "bg-slate-900 text-slate-500 hover:text-slate-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            className={`hidden rounded-md px-2 py-0.5 text-[10px] font-medium sm:inline-block ${
              fpsInfo.low
                ? "bg-amber-500/15 text-amber-300"
                : "bg-slate-900 text-slate-400"
            }`}
          >
            {fpsInfo.fps} FPS{fpsInfo.low ? " · Moslashgan" : ""}
          </span>

          <button
            type="button"
            onClick={() => setRightOpen(true)}
            aria-label="Organ ma'lumotlarini ochish"
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-800 lg:hidden"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden xs:inline sm:inline">Ma’lumot</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Anatomy Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left: Organs List */}
        <OrganSidebar
          organs={filteredOrgans}
          systems={systems}
          selectedOrgan={selectedOrgan}
          searchQuery={searchQuery}
          selectedSystem={selectedSystem}
          onSearchChange={setSearchQuery}
          onSystemChange={setSelectedSystem}
          onSelectOrgan={handleSelectOrgan}
          isOpen={leftOpen}
          onClose={() => setLeftOpen(false)}
        />

        {/* Center: 3D Viewport */}
        <main
          style={{ position: "relative", zIndex: 0, overflow: "hidden" }}
          className="relative h-full min-h-0 flex-1 overflow-hidden bg-[radial-gradient(circle_at_center,_#0f1b33_0%,_#070b14_75%)]"
        >
          {loading ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-slate-300">
              <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
              <p className="text-xs font-medium">
                Anatomik ma’lumotlar va 3D modellar yuklanmoqda...
              </p>
            </div>
          ) : error ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="max-w-md space-y-1">
                <h2 className="text-sm font-semibold text-white">
                  Ma’lumotlarni yuklab bo‘lmadi
                </h2>
                <p className="text-xs text-slate-400">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => loadData(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-500/20 px-4 py-2 text-xs font-medium text-sky-300 ring-1 ring-sky-400/30 hover:bg-sky-500/30"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Qayta urinish
              </button>
            </div>
          ) : (
            <>
              {/* Compact Mobile/Tablet Layer Toggles */}
              {!selectedOrgan && (
                <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center px-2 lg:hidden">
                  <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-800/80 bg-slate-950/85 px-2 py-1 backdrop-blur-md">
                    {LAYER_ITEMS.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleLayer(item.key)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          layers[item.key]
                            ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
                            : "bg-slate-900 text-slate-500"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Active Organ Floating Pill */}
              {selectedOrgan && (
                <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2">
                  <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-950/85 px-4 py-1.5 shadow-xl backdrop-blur-md">
                    <span className="text-xs font-bold text-white">
                      {selectedOrgan.nameUz}
                    </span>
                    <span className="text-[11px] italic text-slate-400">
                      ({selectedOrgan.nameLatin})
                    </span>
                    {selectedPart && (
                      <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                        {selectedPart.nameUz}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <AnatomyCanvas
                organs={organs}
                layers={layers}
                selectedOrgan={selectedOrgan}
                selectedPartId={selectedPart?.id ?? null}
                onSelectOrgan={handleSelectOrgan}
                onSelectPart={setSelectedPart}
                autoRotate={autoRotate}
                onUserInteractionPauseAutoRotate={() => setAutoRotate(false)}
                isAnimationPlaying={isAnimationPlaying}
                replayToken={replayToken}
                zoomCommand={zoomCommand}
                resetTick={resetTick}
                cameraPreset={cameraPreset}
                onFpsChange={(fps, low) => setFpsInfo({ fps, low })}
              />

              <ViewportControls
                autoRotate={autoRotate}
                onToggleAutoRotate={() => setAutoRotate((v) => !v)}
                onEnableManualRotate={() => setAutoRotate(false)}
                onZoomIn={() =>
                  setZoomCommand((prev) => ({
                    dir: "in",
                    tick: (prev?.tick ?? 0) + 1,
                  }))
                }
                onZoomOut={() =>
                  setZoomCommand((prev) => ({
                    dir: "out",
                    tick: (prev?.tick ?? 0) + 1,
                  }))
                }
                onResetView={() => {
                  setResetTick((t) => t + 1);
                  setAutoRotate(true);
                }}
                hasSelectedOrgan={Boolean(selectedOrgan)}
                isAnimationPlaying={isAnimationPlaying}
                onToggleAnimation={() => setIsAnimationPlaying((p) => !p)}
                onReplayAnimation={() => {
                  setIsAnimationPlaying(true);
                  setReplayToken((t) => t + 1);
                }}
                onSelectPreset={(preset) =>
                  setCameraPreset((prev) => ({
                    preset,
                    tick: (prev?.tick ?? 0) + 1,
                  }))
                }
              />
            </>
          )}
        </main>

        {/* Right: Organ Information */}
        <OrganInfoPanel
          organ={selectedOrgan}
          systems={systems}
          allOrgans={organs}
          selectedPart={selectedPart}
          onSelectPart={setSelectedPart}
          onSelectOrganBySlug={handleSelectOrganBySlug}
          onBackToBody={handleBackToBody}
          isAnimationPlaying={isAnimationPlaying}
          onToggleAnimation={() => setIsAnimationPlaying((p) => !p)}
          onReplayAnimation={() => {
            setIsAnimationPlaying(true);
            setReplayToken((t) => t + 1);
          }}
          isOpen={rightOpen}
          onClose={() => setRightOpen(false)}
        />
      </div>
    </div>
  );
}
