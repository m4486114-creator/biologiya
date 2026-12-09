"use client";

import React from "react";
import {
  Activity,
  ArrowLeft,
  Bone as BoneIcon,
  Info,
  Layers,
  Link2,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import type {
  AnatomyRegion,
  RegionLayerKey,
  RegionPart,
} from "@/data/regions";
import type { AnatomySystem, Bone, InternalPart, Organ } from "@/types/anatomy";
import {
  ORGAN_NAMES,
  REGION_NAMES,
  UI_TEXT,
  type Lang,
} from "@/i18n/translations";

interface OrganInfoPanelProps {
  lang?: Lang;
  organ: Organ | null;
  bone: Bone | null;
  region: AnatomyRegion | null;
  selectedRegionPart: RegionPart | null;
  onSelectRegionPart: (part: RegionPart | null) => void;
  regionLayers: Record<RegionLayerKey, boolean>;
  onToggleRegionLayer: (key: RegionLayerKey) => void;
  isolateRegionPart: boolean;
  onToggleIsolateRegionPart: () => void;
  systems: AnatomySystem[];
  allOrgans: Organ[];
  selectedPart: InternalPart | null;
  onSelectPart: (part: InternalPart | null) => void;
  onSelectOrganBySlug: (slug: string) => void;
  onBackToBody: () => void;
  isAnimationPlaying: boolean;
  onToggleAnimation: () => void;
  onReplayAnimation: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export function OrganInfoPanel({
  lang = "uz",
  organ,
  bone,
  region,
  selectedRegionPart,
  onSelectRegionPart,
  regionLayers,
  onToggleRegionLayer,
  isolateRegionPart,
  onToggleIsolateRegionPart,
  systems,
  selectedPart,
  onSelectPart,
  onSelectOrganBySlug,
  onBackToBody,
  isAnimationPlaying,
  onToggleAnimation,
  onReplayAnimation,
  isOpen,
  onClose,
}: OrganInfoPanelProps) {
  const system = organ
    ? systems.find((s) => s.slug === organ.systemSlug)
    : undefined;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 z-20 bg-black/65 backdrop-blur-xs lg:hidden"
        />
      )}
      <aside
        aria-label="Organ haqida ma'lumot"
        className={`fixed inset-y-0 right-0 z-30 w-[min(90vw,22rem)] flex-col border-l border-cyan-500/20 bg-[#070d1a]/95 backdrop-blur-xl lg:relative lg:z-30 lg:flex lg:w-72 xl:w-96 ${
          isOpen ? "flex" : "hidden"
        }`}
      >
        <div className="flex items-center justify-between border-b border-cyan-500/15 px-4 py-3">
          {organ || bone || region ? (
            <button
              type="button"
              data-testid="back-to-body-btn"
              onClick={onBackToBody}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-medium text-cyan-200 ring-1 ring-cyan-500/30 transition hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {UI_TEXT[lang].fullBody}
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200">
              <Info className="h-4 w-4 text-cyan-400" />
              {UI_TEXT[lang].infoTitle}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Ma'lumot panelini yopish"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {region ? (
          <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300 ring-1 ring-cyan-400/30">
                Anatomik hudud · {region.parts.length} ta tuzilma
              </span>
              <h2
                data-testid="region-title-uz"
                className="text-xl font-bold text-white"
              >
                {lang === "uz"
                  ? region.nameUz
                  : (REGION_NAMES[region.slug]?.[lang] ?? region.nameUz)}
              </h2>
              <p className="text-xs italic text-slate-400">
                {region.nameLatin}
              </p>
              <p className="pt-1 leading-relaxed text-slate-300">
                {region.summaryUz}
              </p>
            </div>

            <div className="rounded-xl border border-cyan-500/20 bg-slate-900/60 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-cyan-200">
                  Ichki qatlamlar
                </span>
                {selectedRegionPart && (
                  <button
                    type="button"
                    data-testid="region-isolate-btn"
                    onClick={onToggleIsolateRegionPart}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
                      isolateRegionPart
                        ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {isolateRegionPart ? "Barchasini ko‘rsatish" : "Alohida ko‘rish"}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {region.availableLayers.map((l) => {
                  const active = regionLayers[l.key] ?? true;
                  return (
                    <button
                      key={l.key}
                      type="button"
                      data-testid={`region-layer-${l.key}`}
                      onClick={() => onToggleRegionLayer(l.key)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/50"
                          : "bg-slate-800/70 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedRegionPart && (
              <div
                data-testid="region-selected-part-card"
                className="space-y-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      {selectedRegionPart.categoryUz}
                    </div>
                    <div
                      data-testid="region-part-title-uz"
                      className="text-sm font-bold text-white"
                    >
                      {selectedRegionPart.nameUz}
                    </div>
                    <div className="text-[11px] italic text-cyan-200/80">
                      {selectedRegionPart.nameLatin}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectRegionPart(null)}
                    className="rounded-md bg-slate-900/70 px-2 py-0.5 text-[10px] text-slate-300 hover:text-white"
                  >
                    Tozalash
                  </button>
                </div>
                <p className="text-slate-200">
                  <span className="font-semibold text-cyan-200">
                    Joylashuvi:{" "}
                  </span>
                  {selectedRegionPart.locationUz}
                </p>
                <p className="text-slate-200">
                  <span className="font-semibold text-cyan-200">Vazifasi: </span>
                  {selectedRegionPart.functionUz}
                </p>
                <p className="text-slate-300">
                  <span className="font-semibold text-cyan-200">
                    Tutashishi:{" "}
                  </span>
                  {selectedRegionPart.connectionsUz}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Anatomik qismlar ({region.parts.length})
              </div>
              <div className="space-y-1">
                {region.parts.map((part) => {
                  const active = selectedRegionPart?.id === part.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      data-testid={`region-part-${part.id}`}
                      onClick={() => onSelectRegionPart(part)}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? "border-cyan-400/60 bg-cyan-500/15 text-white"
                          : "border-slate-800/80 bg-slate-900/50 text-slate-300 hover:border-cyan-500/30 hover:bg-slate-900"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{part.nameUz}</span>
                        <span className="text-[10px] text-cyan-300/80">
                          {part.categoryUz}
                        </span>
                      </div>
                      <div className="text-[10px] italic text-slate-400">
                        {part.nameLatin}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : bone ? (
          <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300 ring-1 ring-cyan-400/30">
                <BoneIcon className="h-3 w-3" />
                {bone.groupNameUz} · #{bone.order}/206
              </span>
              <h2
                data-testid="bone-title-uz"
                className="text-xl font-bold text-white"
              >
                {bone.nameUz}
              </h2>
              <p
                data-testid="bone-title-latin"
                className="text-xs italic text-slate-400"
              >
                {bone.nameLatin}
              </p>
            </div>

            <div className="rounded-xl border border-cyan-500/20 bg-slate-900/60 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-cyan-200">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                Qayerda joylashgani
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {bone.locationUz}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
              <div className="font-semibold text-slate-200">Vazifasi</div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {bone.functionUz}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
              <div className="font-semibold text-slate-200">
                Tuzilishi va qismlari
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {bone.structureUz}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Link2 className="h-3.5 w-3.5 text-cyan-400" />
                Qaysi suyaklar bilan birikishi
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {bone.articulationsUz}
              </p>
            </div>
          </div>
        ) : !organ ? (
          <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs text-slate-300">
            <div className="rounded-xl border border-cyan-500/25 bg-slate-900/70 p-4">
              <h3 className="text-sm font-semibold text-white">
                {lang === "ru"
                  ? "3D Лаборатория Анатомии Человека"
                  : lang === "en"
                    ? "3D Human Anatomy Laboratory"
                    : "3D Inson Anatomiyasi Laboratoriyasi"}
              </h3>
              <p className="mt-2 leading-relaxed text-slate-400">
                Chap paneldan <strong className="text-cyan-300">13 ta organ</strong>,{" "}
                <strong className="text-cyan-300">206 ta suyak</strong> yoki{" "}
                <strong className="text-cyan-300">10 ta anatomik tizim</strong>dan
                birini tanlang yoxud markazdagi 3D modelning o‘ziga bosing.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Layers className="h-3.5 w-3.5 text-cyan-400" />
                Qatlamlar va tizimlar ({systems.length})
              </div>
              <div className="space-y-2">
                {systems.map((sys) => (
                  <div
                    key={sys.slug}
                    className="rounded-xl border border-slate-800/80 bg-slate-900/45 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-100">
                        {sys.nameUz}
                      </span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: sys.colorHex }}
                      />
                    </div>
                    <div className="text-[11px] italic text-slate-400">
                      {sys.nameLatin}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {sys.descriptionUz}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
            <div className="space-y-1.5">
              {system && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300 ring-1 ring-cyan-400/30">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: system.colorHex }}
                  />
                  {system.nameUz}
                </span>
              )}
              <h2
                data-testid="organ-title-uz"
                className="text-xl font-bold text-white"
              >
                {lang === "uz"
                  ? organ.nameUz
                  : (ORGAN_NAMES[organ.slug]?.[lang] ?? organ.nameUz)}
              </h2>
              <p
                data-testid="organ-title-latin"
                className="text-xs italic text-slate-400"
              >
                {organ.nameLatin}
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-cyan-500/20 bg-slate-900/70 p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                  <Activity className="h-3.5 w-3.5 text-emerald-400" />
                  Fiziologik animatsiya
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="panel-anim-toggle"
                    onClick={onToggleAnimation}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/30 hover:bg-emerald-500/30"
                  >
                    {isAnimationPlaying ? (
                      <>
                        <Pause className="h-3 w-3" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" /> Play
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    data-testid="panel-anim-replay"
                    onClick={onReplayAnimation}
                    title="Qaytadan boshlash"
                    className="rounded-md bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-400">
                {organ.animationDescriptionUz}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Ichki qismlar ({organ.internalParts.length})
                </h3>
                {selectedPart && (
                  <button
                    type="button"
                    onClick={() => onSelectPart(null)}
                    className="text-[11px] text-cyan-400 hover:underline"
                  >
                    Ajratishni tozalash
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {organ.internalParts.map((part) => {
                  const active = selectedPart?.id === part.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      data-testid={`internal-part-${part.id}`}
                      onClick={() => onSelectPart(active ? null : part)}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        active
                          ? "border-cyan-400/60 bg-cyan-500/15"
                          : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-100">
                          {part.nameUz}
                        </span>
                        <span className="text-[10px] italic text-slate-400">
                          {part.nameLatin}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {part.descriptionUz}
                      </p>
                      <p className="mt-1 text-[11px] text-cyan-300/90">
                        Vazifasi: {part.functionUz}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                  <MapPin className="h-3.5 w-3.5 text-amber-400" />
                  Qayerda joylashganligi
                </div>
                <p className="mt-1 leading-relaxed text-slate-300">
                  {organ.locationUz}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                <div className="font-semibold text-slate-200">Vazifasi</div>
                <p className="mt-1 leading-relaxed text-slate-300">
                  {organ.functionUz}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                <div className="font-semibold text-slate-200">
                  Qanday ishlashi
                </div>
                <p className="mt-1 leading-relaxed text-slate-300">
                  {organ.howItWorksUz}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3">
                <div className="font-semibold text-slate-200">
                  Nimalardan tashkil topganligi
                </div>
                <p className="mt-1 leading-relaxed text-slate-300">
                  {organ.compositionUz}
                </p>
              </div>
            </div>

            {organ.connectionsUz.length > 0 && (
              <div className="space-y-2 pb-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Link2 className="h-3.5 w-3.5 text-cyan-400" />
                  Boshqa organlar bilan aloqasi
                </div>
                <div className="space-y-1.5">
                  {organ.connectionsUz.map((conn) => (
                    <button
                      key={conn.targetSlug}
                      type="button"
                      onClick={() => onSelectOrganBySlug(conn.targetSlug)}
                      className="w-full rounded-xl border border-slate-800/80 bg-slate-900/40 p-2.5 text-left transition hover:border-cyan-500/40 hover:bg-slate-900"
                    >
                      <div className="font-semibold text-cyan-300">
                        → {conn.targetNameUz}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {conn.relationUz}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
