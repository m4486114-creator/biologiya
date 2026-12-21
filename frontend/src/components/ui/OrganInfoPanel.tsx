"use client";

import React from "react";
import { InfoVoiceButton } from "@/components/ui/InfoVoiceButton";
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
import type { MuscleInfo } from "@/data/muscles";
import {
  CARDIO_RESP_PARTS,
  type CardioRespPartInfo,
} from "@/data/cardiorespiratory";
import {
  NERVOUS_PARTS,
  type NervousPartInfo,
} from "@/data/nervous";
import {
  DIGESTIVE_PARTS,
  type DigestivePartInfo,
} from "@/data/digestive";
import {
  URINARY_PARTS,
  type UrinaryPartInfo,
} from "@/data/urinary";
import {
  VESSELS,
  type VesselInfo,
} from "@/data/circulatory";
import {
  SKIN_PARTS,
  type SkinLayerGroup,
  type SkinPartInfo,
} from "@/data/skin";
import {
  ENDOCRINE_GLANDS,
  type EndocrineGlandInfo,
} from "@/data/endocrine";
import type { SkinThicknessPreset } from "@/components/three/FocusedSkinScene";
import type {
  HeadAnimMode,
  HeadViewMode,
} from "@/components/three/FocusedRegionScene";
import type {
  BrainSubModel,
  BrainViewMode,
  DigestiveSubModel,
  DigestiveViewMode,
  HeartSubModel,
  HeartViewMode,
  OrganAnimPhase,
  UrinarySubModel,
  UrinaryViewMode,
} from "@/components/three/FocusedOrganScene";
import type { AnatomySystem, Bone, InternalPart, Organ } from "@/types/anatomy";
import { getBoneNames } from "@/lib/boneLocalization";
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
  muscle?: MuscleInfo | null;
  nervousPart?: NervousPartInfo | null;
  vessel?: VesselInfo | null;
  isolateMuscle?: boolean;
  onToggleIsolateMuscle?: () => void;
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
  heartViewMode?: HeartViewMode;
  onChangeHeartViewMode?: (mode: HeartViewMode) => void;
  heartSubModel?: HeartSubModel;
  onChangeHeartSubModel?: (sub: HeartSubModel) => void;
  brainViewMode?: BrainViewMode;
  onChangeBrainViewMode?: (mode: BrainViewMode) => void;
  brainSubModel?: BrainSubModel;
  onChangeBrainSubModel?: (sub: BrainSubModel) => void;
  digestiveViewMode?: DigestiveViewMode;
  onChangeDigestiveViewMode?: (mode: DigestiveViewMode) => void;
  digestiveSubModel?: DigestiveSubModel;
  onChangeDigestiveSubModel?: (sub: DigestiveSubModel) => void;
  urinaryViewMode?: UrinaryViewMode;
  onChangeUrinaryViewMode?: (mode: UrinaryViewMode) => void;
  urinarySubModel?: UrinarySubModel;
  onChangeUrinarySubModel?: (sub: UrinarySubModel) => void;
  alveoliZoom?: boolean;
  onToggleAlveoliZoom?: () => void;
  organAnimSpeed?: number;
  onChangeOrganAnimSpeed?: (speed: number) => void;
  organAnimPhase?: OrganAnimPhase;
  onChangeOrganAnimPhase?: (phase: OrganAnimPhase) => void;
  skinCrossSectionMode?: boolean;
  skinSectionLayers?: Record<SkinLayerGroup, boolean>;
  onToggleSkinSectionLayer?: (key: SkinLayerGroup) => void;
  skinThicknessPreset?: SkinThicknessPreset;
  onChangeSkinThicknessPreset?: (preset: SkinThicknessPreset) => void;
  selectedSkinPart?: SkinPartInfo | null;
  onSelectSkinPart?: (part: SkinPartInfo | null) => void;
  endocrineMode?: boolean;
  selectedEndocrineGland?: EndocrineGlandInfo | null;
  onSelectEndocrineGland?: (gland: EndocrineGlandInfo | null) => void;
  headViewMode?: HeadViewMode;
  onChangeHeadViewMode?: (mode: HeadViewMode) => void;
  headAnimMode?: HeadAnimMode;
  onChangeHeadAnimMode?: (mode: HeadAnimMode) => void;
  headAnimSpeed?: number;
  onChangeHeadAnimSpeed?: (speed: number) => void;
  headSkinOpacity?: number;
  onChangeHeadSkinOpacity?: (opacity: number) => void;
  headSkinOn?: boolean;
  onToggleHeadSkinOn?: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export function OrganInfoPanel({
  lang = "uz",
  organ,
  bone,
  muscle = null,
  nervousPart = null,
  vessel = null,
  isolateMuscle = false,
  onToggleIsolateMuscle,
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
  heartViewMode = "cutaway",
  onChangeHeartViewMode,
  heartSubModel = "heart",
  onChangeHeartSubModel,
  brainViewMode = "sagittal",
  onChangeBrainViewMode,
  brainSubModel = "brain",
  onChangeBrainSubModel,
  digestiveViewMode = "cutaway",
  onChangeDigestiveViewMode,
  digestiveSubModel = "organ",
  onChangeDigestiveSubModel,
  urinaryViewMode = "cutaway",
  onChangeUrinaryViewMode,
  urinarySubModel = "organ",
  onChangeUrinarySubModel,
  alveoliZoom = false,
  onToggleAlveoliZoom,
  organAnimSpeed = 1,
  onChangeOrganAnimSpeed,
  organAnimPhase = "auto",
  onChangeOrganAnimPhase,
  skinCrossSectionMode = false,
  skinSectionLayers = {
    epidermis: true,
    dermis: true,
    hypodermis: true,
    appendages: true,
    neurovascular: true,
  },
  onToggleSkinSectionLayer,
  skinThicknessPreset = "normal",
  onChangeSkinThicknessPreset,
  selectedSkinPart = null,
  onSelectSkinPart,
  endocrineMode = false,
  selectedEndocrineGland = null,
  onSelectEndocrineGland,
  headViewMode = "skull",
  onChangeHeadViewMode,
  headAnimMode = "auto",
  onChangeHeadAnimMode,
  headAnimSpeed = 1,
  onChangeHeadAnimSpeed,
  headSkinOpacity = 0.18,
  onChangeHeadSkinOpacity,
  headSkinOn = true,
  onToggleHeadSkinOn,
  isOpen,
  onClose,
}: OrganInfoPanelProps) {
  const system = organ
    ? systems.find((s) => s.slug === organ.systemSlug)
    : undefined;
  const cardioParts: CardioRespPartInfo[] =
    organ &&
    ((organ.slug === "heart" && heartSubModel === "heart") ||
      organ.slug === "lungs")
      ? CARDIO_RESP_PARTS.filter((p) => p.organSlug === organ.slug)
      : [];
  const capillaryParts: VesselInfo[] =
    organ && organ.slug === "heart" && heartSubModel === "capillaries"
      ? VESSELS.filter((v) => v.kind === "capillary")
      : [];
  const nervousParts: NervousPartInfo[] =
    organ && organ.slug === "brain"
      ? NERVOUS_PARTS.filter((p) =>
          brainSubModel === "neuron"
            ? p.category === "neuron"
            : brainSubModel === "spinal_cord"
              ? p.category === "spinal" && p.meshPrefix.startsWith("Spinal_")
              : p.category === "brain",
        )
      : [];
  const digestiveParts: DigestivePartInfo[] =
    organ &&
    [
      "esophagus",
      "stomach",
      "liver",
      "pancreas",
      "small-intestine",
      "large-intestine",
    ].includes(organ.slug)
      ? DIGESTIVE_PARTS.filter((p) => {
          if (p.organSlug !== organ.slug) return false;
          if (organ.slug === "liver") {
            return digestiveSubModel === "micro"
              ? p.meshName.startsWith("LiverLobule_")
              : !p.meshName.startsWith("LiverLobule_");
          }
          if (organ.slug === "small-intestine") {
            return digestiveSubModel === "micro"
              ? p.meshName.startsWith("Villi_")
              : !p.meshName.startsWith("Villi_");
          }
          return true;
        })
      : [];
  const urinaryParts: UrinaryPartInfo[] =
    organ && (organ.slug === "kidneys" || organ.slug === "bladder")
      ? URINARY_PARTS.filter((p) => {
          if (p.organSlug !== organ.slug) return false;
          if (organ.slug === "kidneys") {
            return urinarySubModel === "nephron"
              ? p.meshPrefix.startsWith("Nephron_")
              : !p.meshPrefix.startsWith("Nephron_");
          }
          return true;
        })
      : [];
  const activeRichParts =
    cardioParts.length > 0
      ? cardioParts
      : capillaryParts.length > 0
        ? capillaryParts
        : nervousParts.length > 0
          ? nervousParts
          : digestiveParts.length > 0
            ? digestiveParts
            : urinaryParts;
  const selectedRichPart =
    selectedPart && activeRichParts.length > 0
      ? activeRichParts.find((p) => {
          const m = "meshName" in p ? p.meshName : p.meshPrefix;
          return p.id === selectedPart.id || m === selectedPart.meshName;
        }) ?? null
      : null;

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
          {organ ||
          bone ||
          muscle ||
          nervousPart ||
          vessel ||
          region ||
          skinCrossSectionMode ||
          endocrineMode ? (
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

        {endocrineMode ? (
          <div
            data-testid="endocrine-system-panel"
            className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs"
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 ring-1 ring-amber-400/30">
                11-bosqich · {ENDOCRINE_GLANDS.length} ta endokrin bez
              </span>
              <h2
                data-testid="endocrine-panel-title"
                className="text-xl font-bold text-white"
              >
                Endokrin tizim va gormonlar
              </h2>
              <p className="text-xs italic text-slate-400">
                Systema endocrinum · Эндокринная система · Endocrine System
              </p>
              <p className="pt-1 leading-relaxed text-slate-300">
                Ichki sekretsiya bezlari gormonlarni bevosita qonga ishlab
                chiqarib, modda almashinuvi, o‘sish, uyqu ritmi, kalsiy
                balansi, immunitet va stress javobini boshqaradi.
              </p>
              <InfoVoiceButton
                audioKey="endocrine-system"
                text="Endokrin tizim va gormonlar. Ichki sekretsiya bezlari gormonlarni bevosita qonga ishlab chiqarib, modda almashinuvi, o‘sish, uyqu ritmi, kalsiy balansi, immunitet va stress javobini boshqaradi."
                lang={lang}
                testId="endocrine-voice-btn"
              />
            </div>

            {selectedEndocrineGland && (
              <div
                data-testid="selected-endocrine-details"
                className="space-y-2.5 rounded-xl border border-amber-400/35 bg-amber-950/30 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {selectedEndocrineGland.nameUz}
                    </h3>
                    <p className="text-[11px] italic text-amber-200">
                      {selectedEndocrineGland.nameLatin}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectEndocrineGland?.(null)}
                    className="rounded-md px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
                  >
                    Tozalash
                  </button>
                </div>
                <InfoVoiceButton
                  audioKey={`endocrine-${selectedEndocrineGland.id}`}
                  text={`${selectedEndocrineGland.nameUz}. ${selectedEndocrineGland.locationUz}. ${selectedEndocrineGland.functionUz}`}
                  lang={lang}
                  testId="endocrine-gland-voice-btn"
                />
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-400">RU: </span>
                    {selectedEndocrineGland.nameRu}
                  </div>
                  <div>
                    <span className="text-slate-400">EN: </span>
                    {selectedEndocrineGland.nameEn}
                  </div>
                </div>
                <div className="space-y-1 text-[11px] leading-relaxed text-slate-200">
                  <p>
                    <span className="font-semibold text-amber-300">
                      Joylashuvi:{" "}
                    </span>
                    {selectedEndocrineGland.locationUz}
                  </p>
                  <p>
                    <span className="font-semibold text-amber-300">
                      Tuzilishi:{" "}
                    </span>
                    {selectedEndocrineGland.structureUz}
                  </p>
                  <p>
                    <span className="font-semibold text-amber-300">
                      Vazifasi:{" "}
                    </span>
                    {selectedEndocrineGland.functionUz}
                  </p>
                </div>

                <div className="space-y-1.5 border-t border-amber-500/20 pt-2">
                  <span className="block text-[11px] font-semibold text-cyan-200">
                    Ishlab chiqaradigan gormonlari:
                  </span>
                  {selectedEndocrineGland.hormones.map((h) => (
                    <div
                      key={h.id}
                      className="space-y-1 rounded-lg bg-slate-900/75 p-2 text-[11px]"
                    >
                      <div className="font-semibold text-amber-200">
                        {h.nameUz}{" "}
                        <span className="font-normal italic text-slate-400">
                          ({h.nameLatinOrCode})
                        </span>
                      </div>
                      <p className="text-slate-300">
                        <strong className="text-slate-200">Manbai: </strong>
                        {h.producedByUz}
                      </p>
                      <p className="text-slate-300">
                        <strong className="text-slate-200">Vazifasi: </strong>
                        {h.functionUz}
                      </p>
                      <p className="text-slate-300">
                        <strong className="text-slate-200">
                          Organizmga ta’siri:{" "}
                        </strong>
                        {h.effectOnBodyUz}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="block font-semibold text-slate-300">
                Endokrin bezlar ({ENDOCRINE_GLANDS.length})
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {ENDOCRINE_GLANDS.map((g) => {
                  const active = selectedEndocrineGland?.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      data-testid={`endocrine-gland-${g.id}`}
                      onClick={() => onSelectEndocrineGland?.(g)}
                      className={`flex flex-col items-start gap-0.5 rounded-xl px-3 py-2 text-left transition ${
                        active
                          ? "bg-amber-500/20 text-white ring-1 ring-amber-400/50"
                          : "bg-slate-900/60 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <span className="font-medium">{g.nameUz}</span>
                      <span className="text-[10px] italic text-slate-400">
                        {g.nameLatin} · {g.hormones.map((h) => h.nameUz).join(", ")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : skinCrossSectionMode ? (
          <div
            data-testid="skin-cross-section-panel"
            className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs"
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 ring-1 ring-amber-400/30">
                9-bosqich · {SKIN_PARTS.length} ta anatomik tuzilma
              </span>
              <h2
                data-testid="skin-panel-title"
                className="text-xl font-bold text-white"
              >
                Inson terisi va teri qatlamlari
              </h2>
              <p className="text-xs italic text-slate-400">
                Cutis / Integumentum commune · Кожа человека · Human Skin
              </p>
              <p className="pt-1 leading-relaxed text-slate-300">
                Teri uchta asosiy qatlamdan (epidermis, dermis, gipodermis), soch
                follikulalari, ter va yog‘ bezlari hamda sezuvchi nerv
                retseptorlaridan iborat murakkab himoya va sezgi organidir.
              </p>
              <InfoVoiceButton
                audioKey="skin-cross-section"
                text="Inson terisi va teri qatlamlari. Teri uchta asosiy qatlamdan (epidermis, dermis, gipodermis), soch follikulalari, ter va yog‘ bezlari hamda sezuvchi nerv retseptorlaridan iborat murakkab himoya va sezgi organidir."
                lang={lang}
                testId="skin-voice-btn"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-cyan-500/20 bg-slate-900/60 p-3">
              <span className="block font-semibold text-cyan-200">
                Teri qatlamlari va tuzilmalari
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["epidermis", "Epidermis"],
                    ["dermis", "Dermis"],
                    ["hypodermis", "Gipodermis"],
                    ["appendages", "Soch va bezlar"],
                    ["neurovascular", "Tomirlar va nervlar"],
                  ] as const
                ).map(([key, label]) => {
                  const active = skinSectionLayers[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      data-testid={`skin-layer-${key}`}
                      onClick={() => onToggleSkinSectionLayer?.(key)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-400/50"
                          : "bg-slate-800/70 text-slate-400 ring-1 ring-slate-700/50 hover:text-slate-200"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-amber-500/20 bg-slate-900/60 p-3">
              <span className="block font-semibold text-amber-200">
                Tana sohasiga qarab teri qalinligi
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["normal", "Oddiy teri"],
                    ["thick", "Qalin (kaft/tovon)"],
                    ["thin", "Yupqa (ko‘z atrofi)"],
                  ] as const
                ).map(([preset, label]) => {
                  const active = skinThicknessPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      data-testid={`skin-thickness-${preset}`}
                      onClick={() => onChangeSkinThicknessPreset?.(preset)}
                      className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                        active
                          ? "bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50"
                          : "bg-slate-800/70 text-slate-400 ring-1 ring-slate-700/50 hover:text-slate-200"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedSkinPart && (
              <div
                data-testid="selected-skin-part-details"
                className="space-y-2 rounded-xl border border-cyan-400/35 bg-cyan-950/35 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {selectedSkinPart.nameUz}
                    </h3>
                    <p className="text-[11px] italic text-cyan-200">
                      {selectedSkinPart.nameLatin}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSkinPart?.(null)}
                    className="rounded-md px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
                  >
                    Tozalash
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-400">RU: </span>
                    {selectedSkinPart.nameRu}
                  </div>
                  <div>
                    <span className="text-slate-400">EN: </span>
                    {selectedSkinPart.nameEn}
                  </div>
                </div>
                <div className="space-y-1 text-[11px] leading-relaxed text-slate-200">
                  <p>
                    <span className="font-semibold text-cyan-300">
                      Joylashuvi:{" "}
                    </span>
                    {selectedSkinPart.locationUz}
                  </p>
                  <p>
                    <span className="font-semibold text-cyan-300">
                      Tuzilishi:{" "}
                    </span>
                    {selectedSkinPart.structureUz}
                  </p>
                  <p>
                    <span className="font-semibold text-cyan-300">
                      Vazifasi:{" "}
                    </span>
                    {selectedSkinPart.functionUz}
                  </p>
                  <p>
                    <span className="font-semibold text-cyan-300">
                      Qanday ishlashi:{" "}
                    </span>
                    {selectedSkinPart.howItWorksUz}
                  </p>
                  <p>
                    <span className="font-semibold text-cyan-300">
                      Bog‘liqligi:{" "}
                    </span>
                    {selectedSkinPart.connectionsUz}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="block font-semibold text-slate-300">
                Barcha teri tuzilmalari ({SKIN_PARTS.length})
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {SKIN_PARTS.map((p) => {
                  const active = selectedSkinPart?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`skin-part-${p.id}`}
                      onClick={() => onSelectSkinPart?.(p)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                        active
                          ? "bg-cyan-500/20 text-white ring-1 ring-cyan-400/50"
                          : "bg-slate-900/60 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <span className="font-medium">{p.nameUz}</span>
                      <span className="text-[10px] italic text-slate-400">
                        {p.nameLatin}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : region ? (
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
              <InfoVoiceButton
                audioKey={`region-${region.slug}`}
                text={`${lang === "uz" ? region.nameUz : (REGION_NAMES[region.slug]?.[lang] ?? region.nameUz)}. ${region.summaryUz}`}
                lang={lang}
                testId="region-voice-btn"
              />
            </div>

            {region.slug === "head" && (
              <>
                <div className="space-y-2 rounded-xl border border-amber-500/20 bg-slate-900/60 p-3">
                  <span className="block font-semibold text-amber-200">
                    Kalla ko‘rish rejimlari (12)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ["external", "1. Tashqi inson boshi"],
                        ["skull", "2. Bosh suyagi"],
                        ["face", "3. Yuz suyaklari"],
                        ["brain", "4. Miya"],
                        ["eye", "5. Ko‘z anatomiyasi"],
                        ["nose", "6. Burun bo‘shlig‘i"],
                        ["mouth", "7. Og‘iz bo‘shlig‘i"],
                        ["teeth_jaw", "8. Tishlar va jag‘"],
                        ["ear", "9. Quloq anatomiyasi"],
                        ["muscles", "10. Bosh mushaklari"],
                        ["nerves", "11. Bosh nervlari"],
                        ["vessels", "12. Qon tomirlari"],
                      ] as const
                    ).map(([mode, label]) => {
                      const active = headViewMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          data-testid={`head-mode-${mode}`}
                          onClick={() => onChangeHeadViewMode?.(mode)}
                          className={`rounded-lg px-2 py-1.5 text-left text-[11px] font-medium transition ${
                            active
                              ? "bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50"
                              : "bg-slate-800/70 text-slate-300 hover:text-white"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {headViewMode === "external" && (
                  <div className="space-y-2.5 rounded-xl border border-emerald-500/25 bg-slate-900/60 p-3">
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-semibold text-cyan-200">
                        Bosh qatlamlari (ON / OFF)
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        <button
                          type="button"
                          data-testid="head-layer-skin"
                          onClick={() => onToggleHeadSkinOn?.()}
                          className={`rounded-lg px-2 py-1.5 font-semibold transition ${
                            headSkinOn
                              ? "bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50"
                              : "bg-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          Teri: {headSkinOn ? "ON" : "OFF"}
                        </button>
                        <button
                          type="button"
                          data-testid="head-layer-muscles"
                          onClick={() => onToggleRegionLayer?.("muscles")}
                          className={`rounded-lg px-2 py-1.5 font-semibold transition ${
                            regionLayers?.muscles
                              ? "bg-rose-500/25 text-rose-100 ring-1 ring-rose-400/50"
                              : "bg-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          Yuz mushaklari: {regionLayers?.muscles ? "ON" : "OFF"}
                        </button>
                        <button
                          type="button"
                          data-testid="head-layer-bones"
                          onClick={() => onToggleRegionLayer?.("bones")}
                          className={`rounded-lg px-2 py-1.5 font-semibold transition ${
                            regionLayers?.bones
                              ? "bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50"
                              : "bg-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          Bosh suyagi: {regionLayers?.bones ? "ON" : "OFF"}
                        </button>
                        <button
                          type="button"
                          data-testid="head-layer-brain"
                          onClick={() => onToggleRegionLayer?.("brain")}
                          className={`rounded-lg px-2 py-1.5 font-semibold transition ${
                            regionLayers?.brain
                              ? "bg-purple-500/25 text-purple-100 ring-1 ring-purple-400/50"
                              : "bg-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          Miya: {regionLayers?.brain ? "ON" : "OFF"}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
                      <span className="font-semibold text-emerald-200">
                        Yuz terisi shaffofligi
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="head-skin-transparency-toggle"
                          onClick={() =>
                            onChangeHeadSkinOpacity?.(
                              headSkinOpacity < 0.98 ? 1 : 0.18,
                            )
                          }
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                            headSkinOpacity < 0.98
                              ? "bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50"
                              : "bg-slate-800 text-slate-300 hover:text-white"
                          }`}
                        >
                          {headSkinOpacity < 0.98 ? "Shaffof: Yoqilgan" : "Shaffof: O‘chiq"}
                        </button>
                        <span
                          data-testid="head-skin-opacity-value"
                          className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200"
                        >
                          {Math.round(headSkinOpacity * 100)}%
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(headSkinOpacity * 100)}
                      aria-label="Yuz terisi shaffofligi"
                      data-testid="head-skin-opacity-slider"
                      onChange={(e) =>
                        onChangeHeadSkinOpacity?.(Number(e.target.value) / 100)
                      }
                      className="h-1.5 w-full cursor-pointer accent-emerald-400"
                    />
                    <div className="flex gap-1 text-[10px]">
                      {[
                        [1, "100% Tabiiy"],
                        [0.45, "45% Shaffof"],
                        [0.15, "15% Ichki"],
                        [0, "0% Yo‘q"],
                      ].map(([val, label]) => (
                        <button
                          key={String(val)}
                          type="button"
                          data-testid={`head-skin-opacity-${Math.round(Number(val) * 100)}`}
                          onClick={() => onChangeHeadSkinOpacity?.(Number(val))}
                          className={`flex-1 rounded-md px-1.5 py-1 font-medium transition ${
                            Math.abs(headSkinOpacity - Number(val)) < 0.05
                              ? "bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50"
                              : "bg-slate-800 text-slate-300 hover:text-white"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 rounded-xl border border-cyan-500/20 bg-slate-900/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-cyan-200">
                      Kalla animatsiyasi
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="head-anim-toggle"
                        onClick={onToggleAnimation}
                        className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-200 ring-1 ring-cyan-400/40"
                      >
                        {isAnimationPlaying ? "Pauza" : "Boshlash"}
                      </button>
                      <button
                        type="button"
                        data-testid="head-anim-reset"
                        onClick={() => {
                          onChangeHeadAnimMode?.("auto");
                          onChangeHeadAnimSpeed?.(1);
                          onReplayAnimation();
                        }}
                        className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 hover:text-white"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ["auto", "Avto"],
                        ["blink", "Ko‘z yumish"],
                        ["gaze", "Ko‘z harakati"],
                        ["mouth", "Og‘iz va lab"],
                        ["head_turn", "Bosh burish"],
                        ["jaw", "Jag‘ harakati"],
                      ] as const
                    ).map(([anim, label]) => (
                      <button
                        key={anim}
                        type="button"
                        data-testid={`head-anim-${anim}`}
                        onClick={() => onChangeHeadAnimMode?.(anim)}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                          headAnimMode === anim
                            ? "bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-400/50"
                            : "bg-slate-800/70 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span>Tezlik:</span>
                    {[0.5, 1, 1.5].map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        data-testid={`head-speed-${sp}`}
                        onClick={() => onChangeHeadAnimSpeed?.(sp)}
                        className={`rounded px-1.5 py-0.5 font-medium ${
                          headAnimSpeed === sp
                            ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/40"
                            : "bg-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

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
                <InfoVoiceButton
                  audioKey={`region-part-${selectedRegionPart.id}`}
                  text={`${selectedRegionPart.nameUz}. ${selectedRegionPart.locationUz}. ${selectedRegionPart.functionUz ?? ""}`}
                  lang={lang}
                  testId="region-part-voice-btn"
                />
                {(selectedRegionPart.nameRu || selectedRegionPart.nameEn) && (
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                    {selectedRegionPart.nameRu && (
                      <div>
                        <span className="text-slate-400">RU: </span>
                        {selectedRegionPart.nameRu}
                      </div>
                    )}
                    {selectedRegionPart.nameEn && (
                      <div>
                        <span className="text-slate-400">EN: </span>
                        {selectedRegionPart.nameEn}
                      </div>
                    )}
                  </div>
                )}
                <p className="text-slate-200">
                  <span className="font-semibold text-cyan-200">
                    Joylashuvi:{" "}
                  </span>
                  {selectedRegionPart.locationUz}
                </p>
                {selectedRegionPart.structureUz && (
                  <p className="text-slate-200">
                    <span className="font-semibold text-cyan-200">
                      Tuzilishi:{" "}
                    </span>
                    {selectedRegionPart.structureUz}
                  </p>
                )}
                <p className="text-slate-200">
                  <span className="font-semibold text-cyan-200">Vazifasi: </span>
                  {selectedRegionPart.functionUz}
                </p>
                {selectedRegionPart.howItWorksUz && (
                  <p className="text-slate-200">
                    <span className="font-semibold text-cyan-200">
                      Qanday ishlashi:{" "}
                    </span>
                    {selectedRegionPart.howItWorksUz}
                  </p>
                )}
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
        ) : nervousPart ? (
          <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300 ring-1 ring-amber-400/30">
                Asab tizimi ({nervousPart.category === "spinal" ? "Orqa miya" : "Periferik nerv"})
              </span>
              <h2
                data-testid="nervous-title-uz"
                className="text-lg font-bold text-white"
              >
                {nervousPart.nameUz}
              </h2>
              <p className="text-xs italic text-slate-400">
                {nervousPart.nameLatin}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] text-slate-300">
                <span>RU: {nervousPart.nameRu}</span>
                <span>·</span>
                <span>EN: {nervousPart.nameEn}</span>
              </div>
            </div>
            <div className="space-y-2.5">
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-cyan-200">Joylashuvi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{nervousPart.locationUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Tuzilishi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{nervousPart.structureUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Vazifasi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{nervousPart.functionUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Qanday ishlashi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{nervousPart.howItWorksUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Aloqasi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{nervousPart.connectionsUz}</p>
              </div>
            </div>
          </div>
        ) : vessel ? (
          <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300 ring-1 ring-rose-400/30">
                Qon aylanish tizimi ({vessel.kind === "artery" ? "Arteriya" : vessel.kind === "vein" ? "Vena" : "Kapillyar"})
              </span>
              <h2
                data-testid="vessel-title-uz"
                className="text-lg font-bold text-white"
              >
                {vessel.nameUz}
              </h2>
              <p className="text-xs italic text-slate-400">{vessel.nameLatin}</p>
              <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] text-slate-300">
                <span>RU: {vessel.nameRu}</span>
                <span>·</span>
                <span>EN: {vessel.nameEn}</span>
              </div>
              <InfoVoiceButton
                audioKey={`vessel-${vessel.id}`}
                text={`${vessel.nameUz}. ${vessel.locationUz}. ${vessel.functionUz}`}
                lang={lang}
                testId="vessel-voice-btn"
              />
            </div>
            <div className="space-y-2.5">
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-cyan-200">Joylashuvi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{vessel.locationUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Boshlanishi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{vessel.originUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Qayerga borishi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{vessel.destinationUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Qon bilan ta’minlashi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{vessel.suppliesUz}</p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                <div className="font-semibold text-slate-200">Vazifasi</div>
                <p className="mt-1 leading-relaxed text-slate-300">{vessel.functionUz}</p>
              </div>
            </div>
          </div>
        ) : muscle ? (
          <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300 ring-1 ring-rose-400/30">
                  {muscle.groupNameUz}
                </span>
                {onToggleIsolateMuscle && (
                  <button
                    type="button"
                    data-testid="muscle-isolate-btn"
                    onClick={onToggleIsolateMuscle}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
                      isolateMuscle
                        ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {isolateMuscle ? "Barchasini ko‘rsatish" : "Alohida ko‘rish"}
                  </button>
                )}
              </div>
              <h2
                data-testid="muscle-title-uz"
                className="text-xl font-bold text-white"
              >
                {lang === "ru"
                  ? muscle.nameRu
                  : lang === "en"
                    ? muscle.nameEn
                    : muscle.nameUz}
              </h2>
              <p
                data-testid="muscle-title-latin"
                className="text-xs italic text-cyan-300/90"
              >
                {muscle.nameLatin}
              </p>
              <InfoVoiceButton
                audioKey={`muscle-${muscle.id}`}
                text={`${lang === "ru" ? muscle.nameRu : lang === "en" ? muscle.nameEn : muscle.nameUz}. ${muscle.locationUz}. ${muscle.functionUz}`}
                lang={lang}
                testId="muscle-voice-btn"
              />
              <div className="grid grid-cols-1 gap-1 rounded-xl border border-slate-800/80 bg-slate-900/50 p-2.5 text-[11px] text-slate-300">
                <div>
                  <strong className="text-slate-400">O‘zbekcha:</strong> {muscle.nameUz}
                </div>
                <div>
                  <strong className="text-slate-400">Русский:</strong> {muscle.nameRu}
                </div>
                <div>
                  <strong className="text-slate-400">English:</strong> {muscle.nameEn}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-cyan-500/20 bg-slate-900/60 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-cyan-200">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                Joylashuvi
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {muscle.locationUz}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
              <div className="font-semibold text-slate-200">Vazifasi</div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {muscle.functionUz}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Link2 className="h-3.5 w-3.5 text-cyan-400" />
                Qaysi suyaklarga birikishi
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {muscle.attachmentsUz}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Activity className="h-3.5 w-3.5 text-emerald-400" />
                Qanday harakatda ishtirok etishi
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                {muscle.movementUz}
              </p>
            </div>
          </div>
        ) : bone ? (
          <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
            {(() => {
              const bNames = getBoneNames(bone);
              return (
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300 ring-1 ring-cyan-400/30">
                    <BoneIcon className="h-3 w-3" />
                    {bone.groupNameUz} · #{bone.order}/206
                  </span>
                  <h2
                    data-testid="bone-title-uz"
                    className="text-xl font-bold text-white"
                  >
                    {lang === "ru"
                      ? bNames.ru
                      : lang === "en"
                        ? bNames.en
                        : bNames.uz}
                  </h2>
                  <p
                    data-testid="bone-title-latin"
                    className="text-xs italic text-cyan-300/90"
                  >
                    {bNames.latin}
                  </p>
                  <InfoVoiceButton
                    audioKey={`bone-${bone.slug}`}
                    text={`${lang === "ru" ? bNames.ru : lang === "en" ? bNames.en : bNames.uz}. ${bone.locationUz}. ${bone.functionUz}`}
                    lang={lang}
                    testId="bone-voice-btn"
                  />
                  <div className="grid grid-cols-1 gap-1 rounded-xl border border-slate-800/80 bg-slate-900/50 p-2.5 text-[11px] text-slate-300">
                    <div>
                      <strong className="text-slate-400">O‘zbekcha:</strong> {bNames.uz}
                    </div>
                    <div>
                      <strong className="text-slate-400">Русский:</strong> {bNames.ru}
                    </div>
                    <div>
                      <strong className="text-slate-400">English:</strong> {bNames.en}
                    </div>
                  </div>
                </div>
              );
            })()}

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
              <InfoVoiceButton
                audioKey={`organ-${organ.slug}`}
                text={`${lang === "uz" ? organ.nameUz : (ORGAN_NAMES[organ.slug]?.[lang] ?? organ.nameUz)}. ${organ.locationUz}. ${organ.functionUz}. ${organ.howItWorksUz}`}
                lang={lang}
                testId="organ-voice-btn"
              />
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

              {(organ.slug === "heart" ||
                organ.slug === "lungs" ||
                organ.slug === "brain" ||
                digestiveParts.length > 0 ||
                urinaryParts.length > 0) && (
                <div className="space-y-2 border-t border-slate-800/80 pt-2">
                  {organ.slug === "heart" && onChangeHeartSubModel && (
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        data-testid="heart-submodel-heart"
                        onClick={() => onChangeHeartSubModel("heart")}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                          heartSubModel === "heart"
                            ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                            : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        Yurak 3D
                      </button>
                      <button
                        type="button"
                        data-testid="heart-capillaries-toggle"
                        onClick={() => onChangeHeartSubModel("capillaries")}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                          heartSubModel === "capillaries"
                            ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                            : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        Kapillyarlar 3D
                      </button>
                    </div>
                  )}

                  {organ.slug === "kidneys" && onChangeUrinarySubModel && (
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        data-testid="urinary-submodel-organ"
                        onClick={() => onChangeUrinarySubModel("organ")}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                          urinarySubModel === "organ"
                            ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                            : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        Buyrak kesimi
                      </button>
                      <button
                        type="button"
                        data-testid="urinary-nephron-toggle"
                        onClick={() => onChangeUrinarySubModel("nephron")}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                          urinarySubModel === "nephron"
                            ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                            : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                        }`}
                      >
                        Nefron 3D
                      </button>
                    </div>
                  )}

                  {((organ.slug === "kidneys" && urinarySubModel === "organ") ||
                    organ.slug === "bladder") &&
                    onChangeUrinaryViewMode && (
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ["external", "Tashqi"],
                            ["cutaway", "Kesim"],
                            ["transparent", "Shaffof"],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            data-testid={`urinary-view-${mode}`}
                            onClick={() => onChangeUrinaryViewMode(mode)}
                            className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                              urinaryViewMode === mode
                                ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  {(organ.slug === "liver" ||
                    organ.slug === "small-intestine") &&
                    onChangeDigestiveSubModel && (
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          data-testid="digestive-submodel-organ"
                          onClick={() => onChangeDigestiveSubModel("organ")}
                          className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                            digestiveSubModel === "organ"
                              ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                              : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                          }`}
                        >
                          {organ.slug === "liver"
                            ? "Jigar va o‘t yo‘llari"
                            : "Ingichka ichak"}
                        </button>
                        <button
                          type="button"
                          data-testid="digestive-micro-toggle"
                          onClick={() => onChangeDigestiveSubModel("micro")}
                          className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                            digestiveSubModel === "micro"
                              ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                              : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                          }`}
                        >
                          {organ.slug === "liver"
                            ? "Jigar bo‘lakchasi 3D"
                            : "Vorsinkalar 3D"}
                        </button>
                      </div>
                    )}

                  {(organ.slug === "stomach" || organ.slug === "esophagus") &&
                    onChangeDigestiveViewMode && (
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ["external", "Tashqi"],
                            ["cutaway", "Kesim"],
                            ["transparent", "Shaffof"],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            data-testid={`digestive-view-${mode}`}
                            onClick={() => onChangeDigestiveViewMode(mode)}
                            className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                              digestiveViewMode === mode
                                ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  {organ.slug === "brain" && onChangeBrainSubModel && (
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          ["brain", "Bosh miya"],
                          ["neuron", "Neyron 3D"],
                          ["spinal_cord", "Orqa miya kesimi"],
                        ] as const
                      ).map(([sub, label]) => (
                        <button
                          key={sub}
                          type="button"
                          data-testid={`brain-submodel-${sub}`}
                          onClick={() => onChangeBrainSubModel(sub)}
                          className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                            brainSubModel === sub
                              ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                              : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {organ.slug === "brain" &&
                    brainSubModel === "brain" &&
                    onChangeBrainViewMode && (
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ["external", "Tashqi"],
                            ["sagittal", "Sagittal"],
                            ["coronal", "Koronal"],
                            ["horizontal", "Gorizontal"],
                            ["transparent", "Shaffof"],
                            ["internal", "Ichki"],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            data-testid={`brain-view-${mode}`}
                            onClick={() => onChangeBrainViewMode(mode)}
                            className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                              brainViewMode === mode
                                ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  {organ.slug === "heart" && onChangeHeartViewMode && (
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          ["external", "Tashqi"],
                          ["cutaway", "Kesim"],
                          ["transparent", "Shaffof"],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          data-testid={`heart-view-${mode}`}
                          onClick={() => onChangeHeartViewMode(mode)}
                          className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                            heartViewMode === mode
                              ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                              : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {organ.slug === "lungs" && onToggleAlveoliZoom && (
                    <button
                      type="button"
                      data-testid="lungs-alveoli-zoom"
                      onClick={onToggleAlveoliZoom}
                      className={`w-full rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${
                        alveoliZoom
                          ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                          : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      {alveoliZoom
                        ? "To‘liq o‘pka ko‘rinishiga qaytish"
                        : "Alveola 3D (gaz almashinuvi)"}
                    </button>
                  )}

                  <div className="flex flex-wrap items-center gap-1">
                    {onChangeOrganAnimSpeed && (
                      <>
                        <button
                          type="button"
                          data-testid="anim-speed-1x"
                          onClick={() => onChangeOrganAnimSpeed(1)}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            organAnimSpeed >= 0.8
                              ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          1x
                        </button>
                        <button
                          type="button"
                          data-testid="anim-speed-slow"
                          onClick={() => onChangeOrganAnimSpeed(0.45)}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            organAnimSpeed < 0.8
                              ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          0.5x Sekin
                        </button>
                      </>
                    )}
                    {onChangeOrganAnimPhase &&
                      (organ.slug === "heart"
                        ? ([
                            ["auto", "Avto"],
                            ["atrial-systole", "Bo‘lmacha"],
                            ["ventricular-systole", "Qorincha"],
                          ] as const)
                        : organ.slug === "lungs"
                          ? ([
                              ["auto", "Avto"],
                              ["inhale", "Nafas olish"],
                              ["exhale", "Nafas chiqarish"],
                            ] as const)
                          : brainSubModel === "neuron"
                            ? ([
                                ["auto", "Avto"],
                                ["dendrite-soma", "Dendrit→Soma"],
                                ["saltatory-axon", "Ranvye"],
                                ["synapse-transfer", "Sinaps"],
                              ] as const)
                            : []
                      ).map(([phase, label]) => (
                        <button
                          key={phase}
                          type="button"
                          data-testid={`anim-phase-${phase}`}
                          onClick={() => onChangeOrganAnimPhase(phase)}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            organAnimPhase === phase
                              ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/40"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {selectedRichPart && (
              <div
                data-testid={
                  organ.slug === "brain"
                    ? "selected-nervous-part-details"
                    : digestiveParts.length > 0
                      ? "selected-digestive-part-details"
                      : urinaryParts.length > 0
                        ? "selected-urinary-part-details"
                        : "selected-cardio-part-details"
                }
                className="space-y-2 rounded-xl border border-cyan-500/35 bg-cyan-950/25 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">
                      {selectedRichPart.nameUz}
                    </div>
                    <div className="text-[11px] italic text-cyan-300">
                      {selectedRichPart.nameLatin}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-slate-300">
                      <span>RU: {selectedRichPart.nameRu}</span>
                      <span>·</span>
                      <span>EN: {selectedRichPart.nameEn}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPart(null)}
                    className="rounded px-1.5 py-0.5 text-[10px] text-cyan-300 hover:bg-slate-800"
                  >
                    Yopish
                  </button>
                </div>
                <div className="space-y-1 text-[11px] text-slate-300">
                  {"structureUz" in selectedRichPart ? (
                    <>
                      <p>
                        <strong className="text-slate-100">Joylashuvi:</strong>{" "}
                        {selectedRichPart.locationUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Tuzilishi:</strong>{" "}
                        {selectedRichPart.structureUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Vazifasi:</strong>{" "}
                        {selectedRichPart.functionUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Qanday ishlashi:</strong>{" "}
                        {selectedRichPart.howItWorksUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Aloqasi:</strong>{" "}
                        {selectedRichPart.connectionsUz}
                      </p>
                    </>
                  ) : (
                    <>
                      <p>
                        <strong className="text-slate-100">Joylashuvi:</strong>{" "}
                        {selectedRichPart.locationUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Boshlanishi:</strong>{" "}
                        {selectedRichPart.originUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Yo‘nalishi:</strong>{" "}
                        {selectedRichPart.destinationUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Ta’minlashi:</strong>{" "}
                        {selectedRichPart.suppliesUz}
                      </p>
                      <p>
                        <strong className="text-slate-100">Vazifasi:</strong>{" "}
                        {selectedRichPart.functionUz}
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Ichki qismlar (
                  {activeRichParts.length > 0
                    ? activeRichParts.length
                    : organ.internalParts.length}
                  )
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
                {activeRichParts.length > 0
                  ? activeRichParts.map(
                      (rpart) => {
                        const meshRef =
                          "meshName" in rpart
                            ? rpart.meshName
                            : rpart.meshPrefix;
                        const active =
                          selectedPart?.id === rpart.id ||
                          selectedPart?.meshName === meshRef;
                        const descStr =
                          "structureUz" in rpart
                            ? rpart.structureUz
                            : `${rpart.originUz} → ${rpart.destinationUz}`;
                        const asInternal: InternalPart = {
                          id: rpart.id,
                          meshName: meshRef,
                          nameUz: rpart.nameUz,
                          nameLatin: rpart.nameLatin,
                          descriptionUz: descStr,
                          functionUz: rpart.functionUz,
                        };
                        return (
                          <button
                            key={rpart.id}
                            type="button"
                            data-testid={`internal-part-${rpart.id}`}
                            onClick={() =>
                              onSelectPart(active ? null : asInternal)
                            }
                            className={`w-full rounded-xl border p-2.5 text-left transition ${
                              active
                                ? "border-cyan-400/60 bg-cyan-500/15"
                                : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-slate-100">
                                {rpart.nameUz}
                              </span>
                              <span className="text-[10px] italic text-slate-400">
                                {rpart.nameLatin}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {descStr}
                            </p>
                            <p className="mt-1 text-[11px] text-cyan-300/90">
                              Vazifasi: {rpart.functionUz}
                            </p>
                          </button>
                        );
                      },
                    )
                  : organ.internalParts.map((part) => {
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
