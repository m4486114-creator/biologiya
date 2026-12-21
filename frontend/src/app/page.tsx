"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Layers,
  List,
  Loader2,
  LogOut,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { AnatomyCanvas } from "@/components/three/AnatomyCanvas";
import type { VesselFilter } from "@/components/three/BodyScene";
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
import type { NervousPartInfo } from "@/data/nervous";
import type { VesselInfo } from "@/data/circulatory";
import type { SkinThicknessPreset } from "@/components/three/FocusedSkinScene";
import type { SkinLayerGroup, SkinPartInfo } from "@/data/skin";
import type { EndocrineGlandInfo } from "@/data/endocrine";
import type {
  HeadAnimMode,
  HeadViewMode,
} from "@/components/three/FocusedRegionScene";
import { BiologiyaLogo } from "@/components/ui/BiologiyaLogo";
import { GoogleAuthGate } from "@/components/ui/GoogleAuthGate";
import { IntroSplash } from "@/components/ui/IntroSplash";
import { OrganInfoPanel } from "@/components/ui/OrganInfoPanel";
import { OrganSidebar } from "@/components/ui/OrganSidebar";
import { ViewportControls } from "@/components/ui/ViewportControls";
import { BiologyQuizModal } from "@/components/ui/BiologyQuizModal";
import { AiTutorModal } from "@/components/ui/AiTutorModal";
import { InfoVoiceButton } from "@/components/ui/InfoVoiceButton";
import {
  MICRO_CELL_DNA_PARTS,
  MICRO_SPECIMENS,
  type MicroPartInfo,
  type MicroSpecimenId,
} from "@/data/microLab";
import { UI_TEXT, type Lang } from "@/i18n/translations";
import { fetchBones, fetchOrgans, fetchSystems } from "@/lib/api";
import {
  fetchAuthStatus,
  fetchCurrentUser,
  logoutUser,
  type AuthUser,
} from "@/lib/auth";
import {
  ANATOMY_REGIONS,
  type AnatomyRegion,
  type RegionLayerKey,
  type RegionPart,
} from "@/data/regions";
import {
  MUSCLE_GROUPS,
  type MuscleAnimationMode,
  type MuscleInfo,
} from "@/data/muscles";
import type {
  AnatomySystem,
  Bone,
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
  { key: "lymph", label: "Limfa" },
  { key: "organs", label: "Organlar" },
];

export default function AnatomyLabPage() {
  const [systems, setSystems] = useState<AnatomySystem[]>([]);
  const [organs, setOrgans] = useState<Organ[]>([]);
  const [bones, setBones] = useState<Bone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSystem, setSelectedSystem] = useState("all");
  const [selectedSystemSlug, setSelectedSystemSlug] = useState<string | null>(
    null,
  );
  const [selectedOrgan, setSelectedOrgan] = useState<Organ | null>(null);
  const [selectedBone, setSelectedBone] = useState<Bone | null>(null);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleInfo | null>(null);
  const [selectedNervous, setSelectedNervous] =
    useState<NervousPartInfo | null>(null);
  const [selectedVessel, setSelectedVessel] = useState<VesselInfo | null>(null);
  const [vesselFilter, setVesselFilter] = useState<VesselFilter>("all");
  const [muscleGroupFilter, setMuscleGroupFilter] = useState<string>("all");
  const [isolateMuscle, setIsolateMuscle] = useState(false);
  const [muscleAnimMode, setMuscleAnimMode] =
    useState<MuscleAnimationMode>("idle");
  const [selectedRegion, setSelectedRegion] = useState<AnatomyRegion | null>(
    null,
  );
  const [selectedRegionPart, setSelectedRegionPart] =
    useState<RegionPart | null>(null);
  const [regionLayers, setRegionLayers] = useState<
    Record<RegionLayerKey, boolean>
  >({
    bones: true,
    sensory: true,
    teeth: true,
    brain: true,
    muscles: true,
    vessels: true,
    nerves: true,
  });
  const [isolateRegionPart, setIsolateRegionPart] = useState(false);
  const [selectedPart, setSelectedPart] = useState<InternalPart | null>(null);
  const [historyStack, setHistoryStack] = useState<
    Array<
      | { kind: "body" }
      | { kind: "organ"; organ: Organ }
      | { kind: "bone"; bone: Bone }
      | { kind: "region"; region: AnatomyRegion }
    >
  >([]);

  const [layers, setLayers] = useState<LayerVisibility>({
    skin: true,
    muscles: true,
    skeleton: true,
    vessels: true,
    nerves: true,
    lymph: true,
    organs: true,
  });
  const [skinSolid, setSkinSolid] = useState(false);
  const [skinCrossSectionMode, setSkinCrossSectionMode] = useState(false);
  const [skinSectionLayers, setSkinSectionLayers] = useState<
    Record<SkinLayerGroup, boolean>
  >({
    epidermis: true,
    dermis: true,
    hypodermis: true,
    appendages: true,
    neurovascular: true,
  });
  const [skinThicknessPreset, setSkinThicknessPreset] =
    useState<SkinThicknessPreset>("normal");
  const [selectedSkinPart, setSelectedSkinPart] =
    useState<SkinPartInfo | null>(null);
  const [endocrineMode, setEndocrineMode] = useState(false);
  const [selectedEndocrineGland, setSelectedEndocrineGland] =
    useState<EndocrineGlandInfo | null>(null);
  const [microLabMode, setMicroLabMode] = useState(false);
  const [microSpecimen, setMicroSpecimen] = useState<MicroSpecimenId>("cell");
  const [selectedMicroPart, setSelectedMicroPart] =
    useState<MicroPartInfo | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [aiTutorOpen, setAiTutorOpen] = useState(false);
  const [aiTutorInitialPrompt, setAiTutorInitialPrompt] = useState<{
    text: string;
    organSlug?: string;
  } | null>(null);
  const [headViewMode, setHeadViewMode] = useState<HeadViewMode>("skull");
  const [headAnimMode, setHeadAnimMode] = useState<HeadAnimMode>("auto");
  const [headAnimSpeed, setHeadAnimSpeed] = useState(1);
  const [headSkinOpacity, setHeadSkinOpacity] = useState(0.18);
  const [headSkinOn, setHeadSkinOn] = useState(true);

  const [autoRotate, setAutoRotate] = useState(true);
  const [isAnimationPlaying, setIsAnimationPlaying] = useState(true);
  const [replayToken, setReplayToken] = useState(0);
  const [heartViewMode, setHeartViewMode] = useState<HeartViewMode>("cutaway");
  const [heartSubModel, setHeartSubModel] = useState<HeartSubModel>("heart");
  const [brainViewMode, setBrainViewMode] = useState<BrainViewMode>("sagittal");
  const [brainSubModel, setBrainSubModel] = useState<BrainSubModel>("brain");
  const [digestiveViewMode, setDigestiveViewMode] =
    useState<DigestiveViewMode>("cutaway");
  const [digestiveSubModel, setDigestiveSubModel] =
    useState<DigestiveSubModel>("organ");
  const [urinaryViewMode, setUrinaryViewMode] =
    useState<UrinaryViewMode>("cutaway");
  const [urinarySubModel, setUrinarySubModel] =
    useState<UrinarySubModel>("organ");
  const [alveoliZoom, setAlveoliZoom] = useState(false);
  const [organAnimSpeed, setOrganAnimSpeed] = useState(1);
  const [organAnimPhase, setOrganAnimPhase] = useState<OrganAnimPhase>("auto");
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

  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [boardMode, setBoardMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lang, setLang] = useState<Lang>("uz");
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem("biologiya_lang");
        const initialLang: Lang =
          saved === "uz" || saved === "ru" || saved === "en" ? saved : "uz";
        if (initialLang !== "uz") setLang(initialLang);
        if (window.location.search.includes("auth_error=not_configured")) {
          setAuthNotice(UI_TEXT[initialLang].oauthNotConfigured);
        } else if (window.location.search.includes("auth_error=oauth_failed")) {
          setAuthNotice("Google autentifikatsiyasida xatolik yuz berdi. Qayta urinib ko‘ring.");
        }
      }
    });
    Promise.all([fetchCurrentUser(), fetchAuthStatus()])
      .then(([u, s]) => {
        if (!active) return;
        setAuthUser(u);
        setGoogleConfigured(s.googleConfigured);
        if (!u) {
          fetch("/api/analytics/visit", { method: "POST" }).catch(() => {});
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const changeLang = useCallback((next: Lang) => {
    setLang(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("biologiya_lang", next);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if fullscreen is blocked by browser policy
    }
  }, []);

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const [sysData, orgData, boneData] = await Promise.all([
        fetchSystems(),
        fetchOrgans(),
        fetchBones(),
      ]);
      setSystems(sysData);
      setOrgans(orgData);
      setBones(boneData);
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
    if (!authUser) return;
    let active = true;
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    Promise.all([fetchSystems(), fetchOrgans(), fetchBones()])
      .then(([sysData, orgData, boneData]) => {
        if (!active) return;
        setSystems(sysData);
        setOrgans(orgData);
        setBones(boneData);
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
  }, [authUser]);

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

  const pushHistory = useCallback(() => {
    setHistoryStack((prev) => {
      const entry = selectedOrgan
        ? ({ kind: "organ", organ: selectedOrgan } as const)
        : selectedBone
          ? ({ kind: "bone", bone: selectedBone } as const)
          : selectedRegion
            ? ({ kind: "region", region: selectedRegion } as const)
            : ({ kind: "body" } as const);
      return [...prev.slice(-11), entry];
    });
  }, [selectedOrgan, selectedBone, selectedRegion]);

  const handleSelectOrgan = useCallback(
    (organ: Organ) => {
      pushHistory();
      setSelectedOrgan(organ);
      setSelectedBone(null);
      setSelectedMuscle(null);
      setSelectedNervous(null);
      setSelectedVessel(null);
      setSelectedRegion(null);
      setSelectedRegionPart(null);
      setSkinCrossSectionMode(false);
      setSelectedSkinPart(null);
      setEndocrineMode(false);
      setSelectedEndocrineGland(null);
      setSelectedPart(null);
      setAlveoliZoom(false);
      setHeartSubModel("heart");
      setBrainSubModel("brain");
      setDigestiveSubModel("organ");
      setUrinarySubModel("organ");
      setOrganAnimPhase("auto");
      setAutoRotate(true);
      setIsAnimationPlaying(true);
      setLeftOpen(false);
      setRightOpen(false);
    },
    [pushHistory],
  );

  const handleSelectBone = useCallback(
    (bone: Bone) => {
      pushHistory();
      setSelectedBone(bone);
      setSelectedOrgan(null);
      setSelectedMuscle(null);
      setSelectedNervous(null);
      setIsolateMuscle(false);
      setSelectedRegion(null);
      setSelectedRegionPart(null);
      setSkinCrossSectionMode(false);
      setSelectedSkinPart(null);
      setEndocrineMode(false);
      setSelectedEndocrineGland(null);
      setSelectedPart(null);
      setAlveoliZoom(false);
      setOrganAnimPhase("auto");
      setAutoRotate(true);
      setLeftOpen(false);
      setRightOpen(false);
    },
    [pushHistory],
  );

  const handleSelectMuscle = useCallback(
    (muscle: MuscleInfo) => {
      pushHistory();
      setSelectedMuscle(muscle);
      setSelectedOrgan(null);
      setSelectedBone(null);
      setSelectedNervous(null);
      setSelectedRegion(null);
      setSelectedRegionPart(null);
      setSkinCrossSectionMode(false);
      setSelectedSkinPart(null);
      setEndocrineMode(false);
      setSelectedEndocrineGland(null);
      setSelectedPart(null);
      setAlveoliZoom(false);
      setOrganAnimPhase("auto");
      setAutoRotate(true);
      setLeftOpen(false);
      setRightOpen(false);
    },
    [pushHistory],
  );

  const handleSelectNervous = useCallback(
    (part: NervousPartInfo) => {
      pushHistory();
      setSelectedNervous(part);
      setSelectedVessel(null);
      setSelectedOrgan(null);
      setSelectedBone(null);
      setSelectedMuscle(null);
      setSelectedRegion(null);
      setSelectedRegionPart(null);
      setSkinCrossSectionMode(false);
      setSelectedSkinPart(null);
      setEndocrineMode(false);
      setSelectedEndocrineGland(null);
      setSelectedPart(null);
      setAutoRotate(true);
      setLeftOpen(false);
      setRightOpen(false);
    },
    [pushHistory],
  );

  const handleSelectVessel = useCallback(
    (vessel: VesselInfo) => {
      pushHistory();
      setSelectedVessel(vessel);
      setSelectedNervous(null);
      setSelectedOrgan(null);
      setSelectedBone(null);
      setSelectedMuscle(null);
      setSelectedRegion(null);
      setSelectedRegionPart(null);
      setSkinCrossSectionMode(false);
      setSelectedSkinPart(null);
      setEndocrineMode(false);
      setSelectedEndocrineGland(null);
      setSelectedPart(null);
      setAutoRotate(true);
      setLeftOpen(false);
      setRightOpen(false);
    },
    [pushHistory],
  );

  const handleSelectRegion = useCallback(
    (region: AnatomyRegion) => {
      pushHistory();
      setSelectedRegion(region);
      setHeadViewMode("skull");
      setHeadAnimMode("auto");
      setHeadAnimSpeed(1);
      setHeadSkinOpacity(0.18);
      setHeadSkinOn(true);
      setSelectedRegionPart(null);
      setIsolateRegionPart(false);
      setRegionLayers({
        bones: true,
        sensory: region.slug !== "head",
        teeth: true,
        brain: true,
        muscles: true,
        vessels: true,
        nerves: true,
      });
      setSelectedOrgan(null);
      setSelectedBone(null);
      setSkinCrossSectionMode(false);
      setSelectedSkinPart(null);
      setEndocrineMode(false);
      setSelectedEndocrineGland(null);
      setSelectedPart(null);
      setAlveoliZoom(false);
      setOrganAnimPhase("auto");
      setAutoRotate(true);
      setLeftOpen(false);
      setRightOpen(false);
    },
    [pushHistory],
  );

  const handleGoBack = useCallback(() => {
    setHistoryStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (last.kind === "organ") {
        setSelectedOrgan(last.organ);
        setSelectedBone(null);
        setSelectedRegion(null);
      } else if (last.kind === "bone") {
        setSelectedBone(last.bone);
        setSelectedOrgan(null);
        setSelectedRegion(null);
      } else if (last.kind === "region") {
        setSelectedRegion(last.region);
        setSelectedOrgan(null);
        setSelectedBone(null);
      } else {
        setSelectedOrgan(null);
        setSelectedBone(null);
        setSelectedRegion(null);
      }
      setSelectedPart(null);
      setSelectedRegionPart(null);
      setIsolateRegionPart(false);
      setResetTick((t) => t + 1);
      return prev.slice(0, -1);
    });
  }, []);

  const handleResetLayers = useCallback(() => {
    setLayers({
      skin: true,
      muscles: true,
      skeleton: true,
      vessels: true,
      nerves: true,
      lymph: true,
      organs: true,
    });
    setSkinSolid(false);
    setRegionLayers({
      bones: true,
      sensory: true,
      teeth: true,
      brain: true,
      muscles: true,
      vessels: true,
      nerves: true,
    });
    setIsolateRegionPart(false);
    setSelectedSystemSlug(null);
    setMuscleGroupFilter("all");
    setIsolateMuscle(false);
    setMuscleAnimMode("idle");
  }, []);

  const handleSelectSystemCard = useCallback((sys: AnatomySystem) => {
    setSelectedSystemSlug(sys.slug);
    setSelectedOrgan(null);
    setSelectedBone(null);
    setSelectedMuscle(null);
    setSelectedNervous(null);
    setSelectedVessel(null);
    setIsolateMuscle(false);
    setSelectedRegion(null);
    setSelectedRegionPart(null);
    setIsolateRegionPart(false);
    setSelectedPart(null);
    setSkinCrossSectionMode(false);
    setSelectedSkinPart(null);
    setEndocrineMode(false);
    setSelectedEndocrineGland(null);
    setMicroLabMode(false);
    setSelectedMicroPart(null);
    setResetTick((t) => t + 1);

    if (sys.slug === "skeletal") {
      setLayers({
        skin: false,
        muscles: false,
        skeleton: true,
        vessels: false,
        nerves: false,
        lymph: false,
        organs: false,
      });
    } else if (sys.slug === "muscular") {
      setLayers({
        skin: false,
        muscles: true,
        skeleton: true,
        vessels: false,
        nerves: false,
        lymph: false,
        organs: false,
      });
    } else if (sys.slug === "nervous") {
      setLayers({
        skin: false,
        muscles: false,
        skeleton: true,
        vessels: false,
        nerves: true,
        lymph: false,
        organs: true,
      });
    } else if (sys.slug === "lymphatic") {
      setLayers({
        skin: false,
        muscles: false,
        skeleton: true,
        vessels: false,
        nerves: false,
        lymph: true,
        organs: true,
      });
    } else if (sys.slug === "cardiovascular") {
      setLayers({
        skin: false,
        muscles: false,
        skeleton: true,
        vessels: true,
        nerves: false,
        lymph: false,
        organs: true,
      });
    } else if (
      sys.slug === "respiratory" ||
      sys.slug === "digestive" ||
      sys.slug === "urinary"
    ) {
      setLayers({
        skin: false,
        muscles: false,
        skeleton: true,
        vessels: false,
        nerves: false,
        lymph: false,
        organs: true,
      });
    } else if (sys.slug === "endocrine") {
      setEndocrineMode(true);
    } else if (sys.slug === "integumentary") {
      setSkinCrossSectionMode(true);
    } else {
      setLayers({
        skin: true,
        muscles: true,
        skeleton: true,
        vessels: true,
        nerves: true,
        lymph: true,
        organs: true,
      });
    }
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
    setSelectedBone(null);
    setSelectedMuscle(null);
    setIsolateMuscle(false);
    setSelectedRegion(null);
    setSelectedRegionPart(null);
    setIsolateRegionPart(false);
    setSkinCrossSectionMode(false);
    setSelectedSkinPart(null);
    setSelectedPart(null);
    setResetTick((t) => t + 1);
  }, []);

  const toggleLayer = (key: LayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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
        else if (selectedOrgan || selectedBone) handleBackToBody();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedOrgan, selectedBone, leftOpen, rightOpen, handleBackToBody]);

  if (authLoading) {
    return (
      <div
        data-testid="auth-loading-gate"
        className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-3 bg-[#040914] text-cyan-200"
      >
        <BiologiyaLogo size={44} animated />
        <span className="text-xs font-medium tracking-wider text-slate-400">
          BIOLOGIYA · Tekshirilmoqda...
        </span>
      </div>
    );
  }

  if (!authUser) {
    return (
      <GoogleAuthGate
        lang={lang}
        onChangeLang={changeLang}
        googleConfigured={googleConfigured}
        initialError={authNotice}
      />
    );
  }

  return (
    <div
      style={{ height: "100dvh", width: "100vw" }}
      className={`board-auto-scale flex h-dvh w-screen flex-col overflow-hidden bg-[#050a14] ${
        boardMode ? "board-mode" : ""
      }`}
    >
      <IntroSplash />
      {/* Top Bar */}
      <header
        style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
        className="relative z-20 flex items-center justify-between gap-2 border-b border-cyan-500/20 bg-[#070d1a]/95 px-2.5 pb-2 backdrop-blur-xl sm:px-4"
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setLeftOpen(true)}
            aria-label="Organlar ro'yxatini ochish"
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-cyan-200 ring-1 ring-cyan-500/30 lg:hidden"
          >
            <List className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Organlar</span>
          </button>

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <BiologiyaLogo size={24} />
            <h1 className="truncate text-[11px] font-bold tracking-wider text-white sm:text-sm">
              BIOLOGIYA · {UI_TEXT[lang].subtitle}
            </h1>
          </div>
        </div>

        {/* Layer toggles (desktop header) */}
        {!selectedOrgan && !selectedBone && (
          <div className="hidden flex-wrap items-center gap-1 lg:flex">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              {UI_TEXT[lang].layersLabel}
            </span>
            {LAYER_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                data-testid={`layer-toggle-${item.key}`}
                onClick={() => toggleLayer(item.key)}
                className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  layers[item.key]
                    ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                    : "bg-slate-900 text-slate-500 hover:text-slate-300"
                }`}
              >
                {UI_TEXT[lang].layers[item.key] ?? item.label}
              </button>
            ))}
            {layers.skin && (
              <button
                type="button"
                data-testid="skin-mode-toggle"
                onClick={() => setSkinSolid((v) => !v)}
                className={`ml-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  skinSolid
                    ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                    : "bg-slate-900 text-slate-300 ring-1 ring-slate-700 hover:text-white"
                }`}
              >
                {skinSolid
                  ? UI_TEXT[lang].skinSolid
                  : UI_TEXT[lang].skinTransparent}
              </button>
            )}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="biology-quiz-btn"
            onClick={() => setQuizOpen(true)}
            className="inline-flex min-h-[32px] items-center rounded-lg bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 ring-1 ring-cyan-400/40 transition hover:bg-cyan-500/25"
          >
            3D Viktorina
          </button>
          <button
            type="button"
            data-testid="ai-tutor-btn"
            onClick={() => setAiTutorOpen(true)}
            className="inline-flex min-h-[32px] items-center rounded-lg bg-purple-500/20 px-2.5 py-1 text-[11px] font-semibold text-purple-200 ring-1 ring-purple-400/40 transition hover:bg-purple-500/30"
          >
            AI Ustoz
          </button>
          {/* 3-Language Switcher (UZ | RU | EN) */}
          <div className="hidden items-center rounded-lg bg-slate-900/90 p-0.5 ring-1 ring-slate-800 sm:flex">
            {(["uz", "ru", "en"] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`lang-switch-${code}`}
                onClick={() => changeLang(code)}
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase transition ${
                  lang === code
                    ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {/* Google Auth / Admin Link */}
          <div className="flex items-center gap-1.5">
            {authUser.picture && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={authUser.picture}
                alt={authUser.name}
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-full border border-cyan-400/50 object-cover"
              />
            )}
            {authUser.role === "admin" && (
              <Link
                href="/admin"
                data-testid="nav-admin-link"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-500/25"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{UI_TEXT[lang].adminPanel}</span>
              </Link>
            )}
            <button
              type="button"
              data-testid="auth-logout-btn"
              onClick={async () => {
                await logoutUser();
                setAuthUser(null);
              }}
              title={`${authUser.name} (${authUser.email})`}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 ring-1 ring-slate-700 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-400" />
              <span className="hidden xl:inline">{UI_TEXT[lang].logout}</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="ctrl-board-mode"
            onClick={() => setBoardMode((v) => !v)}
            title="Elektron doska rejimi (katta tugmalar va matn)"
            className={`hidden min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition md:inline-flex ${
              boardMode
                ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/60"
                : "bg-slate-900 text-slate-300 ring-1 ring-slate-700 hover:text-white"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{UI_TEXT[lang].boardMode}</span>
          </button>

          <button
            type="button"
            data-testid="ctrl-fullscreen"
            onClick={toggleFullscreen}
            title={isFullscreen ? "To‘liq ekrandan chiqish" : "To‘liq ekran"}
            aria-label="To'liq ekran"
            className="hidden min-h-[34px] items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 ring-1 ring-slate-700 transition hover:border-cyan-400/40 hover:text-cyan-200 sm:inline-flex"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-cyan-300" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 text-cyan-300" />
            )}
            <span className="hidden xl:inline">
              {isFullscreen ? "Chiqish" : "To‘liq ekran"}
            </span>
          </button>

          <span
            className={`hidden rounded-md px-2 py-0.5 text-[10px] font-medium sm:inline-block ${
              fpsInfo.low
                ? "bg-amber-500/15 text-amber-300"
                : "bg-slate-900 text-cyan-300/80"
            }`}
          >
            {fpsInfo.fps} FPS{fpsInfo.low ? " · Moslashgan" : ""}
          </span>

          <button
            type="button"
            onClick={() => setRightOpen(true)}
            aria-label="Organ ma'lumotlarini ochish"
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-cyan-200 ring-1 ring-cyan-500/30 lg:hidden"
          >
            <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Ma’lumot</span>
          </button>
        </div>
      </header>

      {/* Main Workspace: 3 columns on desktop, 70% 3D / 30% Info split on mobile */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <OrganSidebar
          lang={lang}
          organs={filteredOrgans}
          systems={systems}
          regions={ANATOMY_REGIONS}
          selectedOrgan={selectedOrgan}
          selectedRegion={selectedRegion}
          selectedSystemSlug={selectedSystemSlug}
          searchQuery={searchQuery}
          selectedSystem={selectedSystem}
          onSearchChange={setSearchQuery}
          onSystemChange={setSelectedSystem}
          onSelectSystemCard={handleSelectSystemCard}
          onSelectOrgan={handleSelectOrgan}
          onSelectRegion={handleSelectRegion}
          isOpen={leftOpen}
          onClose={() => setLeftOpen(false)}
        />

        <main
          style={{ position: "relative", zIndex: 0, overflow: "hidden" }}
          className="relative min-h-0 flex-[7] overflow-hidden bg-[radial-gradient(circle_at_center,_#0c223d_0%,_#050a14_75%)] lg:h-full lg:flex-1"
        >
          {loading ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-slate-300">
              <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
              <p className="text-xs font-medium">
                Anatomik ma’lumotlar (13 organ va 8 hudud) yuklanmoqda...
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
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500/20 px-4 py-2 text-xs font-medium text-cyan-300 ring-1 ring-cyan-400/30 hover:bg-cyan-500/30"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Qayta urinish
              </button>
            </div>
          ) : (
            <>
              {/* Mobile/Tablet Layer Toggles */}
              {!selectedOrgan && !selectedBone && !selectedRegion && (
                <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center px-2 lg:hidden">
                  <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-cyan-500/20 bg-[#070d1a]/88 px-2 py-1 backdrop-blur-md">
                    {LAYER_ITEMS.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleLayer(item.key)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          layers[item.key]
                            ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                            : "bg-slate-900 text-slate-500"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                    {layers.skin && (
                      <button
                        type="button"
                        onClick={() => setSkinSolid((v) => !v)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          skinSolid
                            ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                            : "bg-slate-900 text-slate-300"
                        }`}
                      >
                        {skinSolid ? "To‘liq teri" : "Shaffof teri"}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Active Organ, Bone, or Region Floating Pill */}
              {(selectedOrgan || selectedBone || selectedRegion) && (
                <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2">
                  <div className="pointer-events-auto flex max-w-[90vw] items-center gap-2 truncate rounded-full border border-cyan-400/40 bg-[#070d1a]/90 px-4 py-1.5 shadow-xl backdrop-blur-md">
                    <span className="truncate text-xs font-bold text-white">
                      {selectedOrgan
                        ? selectedOrgan.nameUz
                        : selectedBone
                          ? selectedBone.nameUz
                          : selectedRegion?.nameUz}
                    </span>
                    <span className="hidden text-[11px] italic text-cyan-300/80 sm:inline">
                      (
                      {selectedOrgan
                        ? selectedOrgan.nameLatin
                        : selectedBone
                          ? selectedBone.nameLatin
                          : selectedRegion?.nameLatin}
                      )
                    </span>
                    {(selectedPart || selectedRegionPart) && (
                      <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
                        {selectedPart?.nameUz ?? selectedRegionPart?.nameUz}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <AnatomyCanvas
                organs={organs}
                bones={bones}
                layers={layers}
                selectedOrgan={selectedOrgan}
                selectedBone={selectedBone}
                selectedMuscle={selectedMuscle}
                selectedNervous={selectedNervous}
                selectedVessel={selectedVessel}
                vesselFilter={vesselFilter}
                muscleGroupFilter={muscleGroupFilter}
                isolateSelectedMuscle={isolateMuscle}
                muscleAnimMode={muscleAnimMode}
                selectedRegion={selectedRegion}
                selectedRegionPart={selectedRegionPart}
                regionLayers={regionLayers}
                isolateRegionPart={isolateRegionPart}
                onSelectRegionPart={(part) => setSelectedRegionPart(part)}
                selectedPartId={selectedPart?.id ?? null}
                onSelectOrgan={handleSelectOrgan}
                onSelectBone={handleSelectBone}
                onSelectMuscle={handleSelectMuscle}
                onSelectNervous={handleSelectNervous}
                onSelectVessel={handleSelectVessel}
                onSelectPart={setSelectedPart}
                autoRotate={autoRotate}
                onUserInteractionPauseAutoRotate={() => setAutoRotate(false)}
                isAnimationPlaying={isAnimationPlaying}
                replayToken={replayToken}
                heartViewMode={heartViewMode}
                heartSubModel={heartSubModel}
                brainViewMode={brainViewMode}
                brainSubModel={brainSubModel}
                digestiveViewMode={digestiveViewMode}
                digestiveSubModel={digestiveSubModel}
                urinaryViewMode={urinaryViewMode}
                urinarySubModel={urinarySubModel}
                alveoliZoom={alveoliZoom}
                organAnimSpeed={organAnimSpeed}
                organAnimPhase={organAnimPhase}
                zoomCommand={zoomCommand}
                resetTick={resetTick}
                cameraPreset={cameraPreset}
                onFpsChange={(fps, low) => setFpsInfo({ fps, low })}
                skinSolid={skinSolid}
                skinCrossSectionMode={skinCrossSectionMode}
                skinSectionLayers={skinSectionLayers}
                skinThicknessPreset={skinThicknessPreset}
                selectedSkinPart={selectedSkinPart}
                onSelectSkinPart={setSelectedSkinPart}
                endocrineMode={endocrineMode}
                selectedEndocrineGland={selectedEndocrineGland}
                onSelectEndocrineGland={setSelectedEndocrineGland}
                headViewMode={headViewMode}
                headAnimMode={headAnimMode}
                headAnimSpeed={headAnimSpeed}
                headSkinOpacity={headSkinOpacity}
                headSkinOn={headSkinOn}
                microLabMode={microLabMode}
                microSpecimen={microSpecimen}
                selectedMicroPart={selectedMicroPart}
                onSelectMicroPart={setSelectedMicroPart}
              />

              {/* Quick Skeleton / Muscle Layer Modes, 14 Groups & Movement Animations */}
              {!selectedOrgan && !selectedRegion && (
                <div
                  style={{ zIndex: 30 }}
                  className="pointer-events-auto absolute left-2 top-2 z-30 flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-1 rounded-xl border border-cyan-500/20 bg-[#070f1d]/85 px-2 py-1.5 backdrop-blur-md"
                >
                  <button
                    type="button"
                    data-testid="mode-skeleton-only"
                    onClick={() =>
                      setLayers((prev) => ({
                        ...prev,
                        skin: false,
                        skeleton: true,
                        muscles: false,
                      }))
                    }
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      layers.skeleton && !layers.muscles
                        ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                        : "bg-slate-900/90 text-slate-300 hover:text-white"
                    }`}
                  >
                    Faqat skelet
                  </button>
                  <button
                    type="button"
                    data-testid="mode-muscles-only"
                    onClick={() =>
                      setLayers((prev) => ({
                        ...prev,
                        skin: false,
                        skeleton: false,
                        muscles: true,
                      }))
                    }
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      !layers.skeleton && layers.muscles
                        ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50"
                        : "bg-slate-900/90 text-slate-300 hover:text-white"
                    }`}
                  >
                    Faqat mushaklar
                  </button>
                  <button
                    type="button"
                    data-testid="mode-skeleton-muscles"
                    onClick={() =>
                      setLayers((prev) => ({
                        ...prev,
                        skin: false,
                        skeleton: true,
                        muscles: true,
                      }))
                    }
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      layers.skeleton && layers.muscles
                        ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                        : "bg-slate-900/90 text-slate-300 hover:text-white"
                    }`}
                  >
                    Skelet + Mushak
                  </button>
                  <button
                    type="button"
                    data-testid="skin-cross-section-btn"
                    onClick={() => {
                      setSkinCrossSectionMode((prev) => !prev);
                      setEndocrineMode(false);
                      setSelectedEndocrineGland(null);
                      setSelectedBone(null);
                      setSelectedMuscle(null);
                      setSelectedNervous(null);
                      setSelectedVessel(null);
                      setSelectedPart(null);
                    }}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      skinCrossSectionMode
                        ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                        : "bg-slate-900/90 text-amber-300/90 hover:text-white"
                    }`}
                  >
                    Teri kesimi 3D
                  </button>
                  <button
                    type="button"
                    data-testid="endocrine-mode-btn"
                    onClick={() => {
                      setEndocrineMode((prev) => !prev);
                      setSkinCrossSectionMode(false);
                      setSelectedSkinPart(null);
                      setSelectedBone(null);
                      setSelectedMuscle(null);
                      setSelectedNervous(null);
                      setSelectedVessel(null);
                      setSelectedPart(null);
                    }}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      endocrineMode
                        ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                        : "bg-slate-900/90 text-amber-300/90 hover:text-white"
                    }`}
                  >
                    Endokrin tizim 3D
                  </button>
                  <button
                    type="button"
                    data-testid="micro-lab-btn"
                    onClick={() => {
                      setMicroLabMode((prev) => !prev);
                      setSkinCrossSectionMode(false);
                      setSelectedSkinPart(null);
                      setEndocrineMode(false);
                      setSelectedEndocrineGland(null);
                      setSelectedBone(null);
                      setSelectedMuscle(null);
                      setSelectedNervous(null);
                      setSelectedVessel(null);
                      setSelectedPart(null);
                      setSelectedMicroPart(null);
                    }}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      microLabMode
                        ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50"
                        : "bg-slate-900/90 text-emerald-300/90 hover:text-white"
                    }`}
                  >
                    Mikroskopiya 3D
                  </button>

                  {layers.muscles && (
                    <>
                      <select
                        aria-label="Mushak guruhi"
                        data-testid="muscle-group-select"
                        value={muscleGroupFilter}
                        onChange={(e) => setMuscleGroupFilter(e.target.value)}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-200 outline-none focus:border-cyan-400"
                      >
                        {MUSCLE_GROUPS.map((g) => (
                          <option key={g.slug} value={g.slug}>
                            {lang === "ru"
                              ? g.nameRu
                              : lang === "en"
                                ? g.nameEn
                                : g.nameUz}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Harakat animatsiyasi"
                        data-testid="muscle-anim-select"
                        value={muscleAnimMode}
                        onChange={(e) => {
                          setMuscleAnimMode(
                            e.target.value as MuscleAnimationMode,
                          );
                          setIsAnimationPlaying(true);
                        }}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-medium text-emerald-300 outline-none focus:border-emerald-400"
                      >
                        <option value="idle">Harakat: Oddiy</option>
                        <option value="arm-flex">Qo‘lni bukish (Tirsak)</option>
                        <option value="shoulder-abduct">Yelka harakati</option>
                        <option value="knee-flex">Tizzani bukish</option>
                        <option value="leg-step">Oyoq harakati</option>
                        <option value="neck-turn">Bo‘yin harakati</option>
                      </select>
                    </>
                  )}
                  {layers.vessels && (
                    <div className="flex items-center gap-1 border-l border-slate-700/80 pl-1.5">
                      {(
                        [
                          ["all", "Tomirlar"],
                          ["arteries", "Arteriyalar"],
                          ["veins", "Venalar"],
                        ] as const
                      ).map(([vf, label]) => (
                        <button
                          key={vf}
                          type="button"
                          data-testid={`vessel-filter-${vf}`}
                          onClick={() => setVesselFilter(vf)}
                          className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                            vesselFilter === vf
                              ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50"
                              : "bg-slate-900/90 text-slate-300 hover:text-white"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <ViewportControls
                lang={lang}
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
                hasSelectedTarget={Boolean(
                  selectedOrgan ||
                    selectedBone ||
                    selectedMuscle ||
                    selectedRegion,
                )}
                canGoBack={historyStack.length > 0}
                onGoBack={handleGoBack}
                onBackToBody={handleBackToBody}
                onResetLayers={handleResetLayers}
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

        {/* Mobile 30% Always-Visible Scrollable Info Panel */}
        <section
          data-testid="mobile-info-strip"
          aria-label="Qisqacha ma'lumot"
          style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
          className="flex min-h-0 flex-[3] flex-col overflow-y-auto border-t border-cyan-500/25 bg-[#070d1a]/95 px-3 py-2 text-xs lg:hidden"
        >
          {selectedRegion ? (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    data-testid="mobile-region-title-uz"
                    className="truncate text-sm font-bold text-white"
                  >
                    {selectedRegion.nameUz}{" "}
                    <span className="text-[11px] font-normal italic text-cyan-300">
                      ({selectedRegion.nameLatin})
                    </span>
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRightOpen(true)}
                    className="rounded-lg bg-cyan-500/20 px-2 py-1 text-[10px] font-semibold text-cyan-200 ring-1 ring-cyan-400/40"
                  >
                    Batafsil
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToBody}
                    className="rounded-lg bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-200 ring-1 ring-slate-700"
                  >
                    To‘liq tana
                  </button>
                </div>
              </div>
              {selectedRegionPart && (
                <div className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1.5 text-[11px] text-slate-200">
                  <strong className="text-cyan-200">
                    {selectedRegionPart.nameUz}:
                  </strong>{" "}
                  {selectedRegionPart.functionUz}
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {selectedRegion.parts.slice(0, 8).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedRegionPart(p)}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                      selectedRegionPart?.id === p.id
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                        : "border-slate-700 bg-slate-900 text-slate-300"
                    }`}
                  >
                    {p.nameUz}
                  </button>
                ))}
              </div>
            </div>
          ) : selectedOrgan ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div
                    data-testid="mobile-organ-title-uz"
                    className="truncate text-sm font-bold text-white"
                  >
                    {selectedOrgan.nameUz}{" "}
                    <span className="text-[11px] font-normal italic text-cyan-300">
                      ({selectedOrgan.nameLatin})
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRightOpen(true)}
                    className="rounded-lg bg-cyan-500/15 px-2 py-1 text-[10px] font-medium text-cyan-300 ring-1 ring-cyan-400/30"
                  >
                    Batafsil
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToBody}
                    className="rounded-lg bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-200 ring-1 ring-slate-700"
                  >
                    To‘liq tana
                  </button>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                <strong className="text-cyan-300">Vazifasi:</strong>{" "}
                {selectedOrgan.functionUz}
              </p>
              <p className="text-[11px] leading-relaxed text-slate-400">
                <strong className="text-slate-200">Joylashuvi:</strong>{" "}
                {selectedOrgan.locationUz}
              </p>
              {selectedOrgan.internalParts.length > 0 && (
                <div className="space-y-1 pt-0.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Ichki qismlar ({selectedOrgan.internalParts.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedOrgan.internalParts.map((part) => (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() =>
                          setSelectedPart(
                            selectedPart?.id === part.id ? null : part,
                          )
                        }
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                          selectedPart?.id === part.id
                            ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                            : "bg-slate-900 text-slate-300 ring-1 ring-slate-800"
                        }`}
                      >
                        {part.nameUz}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : selectedMuscle ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  data-testid="mobile-muscle-title-uz"
                  className="truncate text-sm font-bold text-white"
                >
                  {selectedMuscle.nameUz}{" "}
                  <span className="text-[11px] font-normal italic text-cyan-300">
                    ({selectedMuscle.nameLatin})
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRightOpen(true)}
                    className="rounded-lg bg-cyan-500/20 px-2 py-1 text-[10px] font-semibold text-cyan-200 ring-1 ring-cyan-400/40"
                  >
                    Batafsil
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToBody}
                    className="rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-200"
                  >
                    To‘liq
                  </button>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                {selectedMuscle.functionUz}
              </p>
              <p className="text-[11px] text-slate-400">
                <strong className="text-slate-200">Birikishi:</strong>{" "}
                {selectedMuscle.attachmentsUz}
              </p>
            </div>
          ) : selectedBone ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  data-testid="mobile-bone-title-uz"
                  className="truncate text-sm font-bold text-white"
                >
                  {selectedBone.nameUz}{" "}
                  <span className="text-[11px] font-normal italic text-cyan-300">
                    ({selectedBone.nameLatin})
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRightOpen(true)}
                    className="rounded-lg bg-cyan-500/15 px-2 py-1 text-[10px] font-medium text-cyan-300 ring-1 ring-cyan-400/30"
                  >
                    Batafsil
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToBody}
                    className="rounded-lg bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-200 ring-1 ring-slate-700"
                  >
                    To‘liq tana
                  </button>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                {selectedBone.functionUz}
              </p>
              <p className="text-[11px] text-slate-400">
                <strong className="text-slate-200">Birikishi:</strong>{" "}
                {selectedBone.articulationsUz}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-cyan-200">
                  Tezkor tanlash (13 organ · 8 hudud)
                </span>
                <button
                  type="button"
                  onClick={() => setLeftOpen(true)}
                  className="text-[11px] font-medium text-cyan-400 underline"
                >
                  Barchasi
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {organs.slice(0, 8).map((o) => (
                  <button
                    key={o.slug}
                    type="button"
                    onClick={() => handleSelectOrgan(o)}
                    className="rounded-lg border border-cyan-500/25 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-200 active:bg-cyan-500/20"
                  >
                    {o.nameUz}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <OrganInfoPanel
          lang={lang}
          organ={selectedOrgan}
          bone={selectedBone}
          muscle={selectedMuscle}
          nervousPart={selectedNervous}
          vessel={selectedVessel}
          isolateMuscle={isolateMuscle}
          onToggleIsolateMuscle={() => setIsolateMuscle((v) => !v)}
          region={selectedRegion}
          selectedRegionPart={selectedRegionPart}
          onSelectRegionPart={setSelectedRegionPart}
          regionLayers={regionLayers}
          onToggleRegionLayer={(key) =>
            setRegionLayers((prev) => ({ ...prev, [key]: !prev[key] }))
          }
          isolateRegionPart={isolateRegionPart}
          onToggleIsolateRegionPart={() => setIsolateRegionPart((v) => !v)}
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
          heartViewMode={heartViewMode}
          onChangeHeartViewMode={setHeartViewMode}
          heartSubModel={heartSubModel}
          onChangeHeartSubModel={(sub) => {
            setHeartSubModel(sub);
            setSelectedPart(null);
          }}
          brainViewMode={brainViewMode}
          onChangeBrainViewMode={setBrainViewMode}
          brainSubModel={brainSubModel}
          onChangeBrainSubModel={(sub) => {
            setBrainSubModel(sub);
            setSelectedPart(null);
            setOrganAnimPhase("auto");
          }}
          digestiveViewMode={digestiveViewMode}
          onChangeDigestiveViewMode={setDigestiveViewMode}
          digestiveSubModel={digestiveSubModel}
          onChangeDigestiveSubModel={(sub) => {
            setDigestiveSubModel(sub);
            setSelectedPart(null);
          }}
          urinaryViewMode={urinaryViewMode}
          onChangeUrinaryViewMode={setUrinaryViewMode}
          urinarySubModel={urinarySubModel}
          onChangeUrinarySubModel={(sub) => {
            setUrinarySubModel(sub);
            setSelectedPart(null);
          }}
          alveoliZoom={alveoliZoom}
          onToggleAlveoliZoom={() => setAlveoliZoom((v) => !v)}
          organAnimSpeed={organAnimSpeed}
          onChangeOrganAnimSpeed={setOrganAnimSpeed}
          organAnimPhase={organAnimPhase}
          onChangeOrganAnimPhase={setOrganAnimPhase}
          skinCrossSectionMode={skinCrossSectionMode}
          skinSectionLayers={skinSectionLayers}
          onToggleSkinSectionLayer={(key) =>
            setSkinSectionLayers((prev) => ({ ...prev, [key]: !prev[key] }))
          }
          skinThicknessPreset={skinThicknessPreset}
          onChangeSkinThicknessPreset={setSkinThicknessPreset}
          selectedSkinPart={selectedSkinPart}
          onSelectSkinPart={setSelectedSkinPart}
          endocrineMode={endocrineMode}
          selectedEndocrineGland={selectedEndocrineGland}
          onSelectEndocrineGland={setSelectedEndocrineGland}
          headViewMode={headViewMode}
          onChangeHeadViewMode={setHeadViewMode}
          headAnimMode={headAnimMode}
          onChangeHeadAnimMode={setHeadAnimMode}
          headAnimSpeed={headAnimSpeed}
          onChangeHeadAnimSpeed={setHeadAnimSpeed}
          headSkinOpacity={headSkinOpacity}
          onChangeHeadSkinOpacity={setHeadSkinOpacity}
          headSkinOn={headSkinOn}
          onToggleHeadSkinOn={() => setHeadSkinOn((v) => !v)}
          isOpen={rightOpen}
          onClose={() => setRightOpen(false)}
        />
      </div>
      {microLabMode && !selectedOrgan && !selectedRegion && (
        <div
          data-testid="micro-lab-overlay"
          className="fixed bottom-16 left-3 z-30 w-[min(92vw,23rem)] rounded-2xl border border-emerald-500/30 bg-[#07111f]/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-xl sm:bottom-20 sm:left-4"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold text-emerald-300">
              Mikroskopik Laboratoriya
            </span>
            <button
              type="button"
              onClick={() => {
                setMicroLabMode(false);
                setSelectedMicroPart(null);
              }}
              className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 hover:text-white"
            >
              Yopish
            </button>
          </div>
          <div className="mb-2 flex flex-wrap gap-1">
            {MICRO_SPECIMENS.map((spec) => (
              <button
                key={spec.id}
                type="button"
                data-testid={`micro-specimen-${spec.id}`}
                onClick={() => {
                  setMicroSpecimen(spec.id);
                  setSelectedMicroPart(null);
                }}
                className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                  microSpecimen === spec.id
                    ? "bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50"
                    : "bg-slate-800/80 text-slate-300 hover:text-white"
                }`}
              >
                {spec.id === "cell"
                  ? "Hujayra"
                  : spec.id === "dna"
                    ? "DNK"
                    : spec.titleUz.split(" ")[0]}
              </button>
            ))}
          </div>
          {(() => {
            const meta =
              MICRO_SPECIMENS.find((s) => s.id === microSpecimen) ??
              MICRO_SPECIMENS[0];
            const parts = MICRO_CELL_DNA_PARTS.filter(
              (p) => p.specimen === microSpecimen,
            );
            return (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-white">
                  {meta.titleUz}
                </p>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  {selectedMicroPart
                    ? `${selectedMicroPart.nameUz} (${selectedMicroPart.latinName}): ${selectedMicroPart.functionUz}`
                    : meta.summaryUz}
                </p>
                <InfoVoiceButton
                  audioKey={
                    selectedMicroPart
                      ? `micro-${selectedMicroPart.id}`
                      : `micro-spec-${meta.id}`
                  }
                  text={
                    selectedMicroPart
                      ? `${selectedMicroPart.nameUz}. ${selectedMicroPart.descriptionUz} ${selectedMicroPart.functionUz}`
                      : `${meta.titleUz}. ${meta.summaryUz}`
                  }
                  lang={lang}
                  testId="micro-voice-btn"
                />
                {parts.length > 0 && (
                  <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto pt-1">
                    {parts.map((part) => (
                      <button
                        key={part.id}
                        type="button"
                        data-testid={`micro-part-${part.id}`}
                        onClick={() => setSelectedMicroPart(part)}
                        className={`rounded-md px-2 py-0.5 text-[10px] transition ${
                          selectedMicroPart?.id === part.id
                            ? "bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-400/50"
                            : "bg-slate-900 text-slate-300 hover:text-white"
                        }`}
                      >
                        {part.nameUz}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}
      <BiologyQuizModal
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        organs={organs}
        onHighlightOrgan={(slug) => {
          const found = organs.find((o) => o.slug === slug);
          if (found) {
            setMicroLabMode(false);
            handleSelectOrgan(found);
          }
        }}
        onAskAiTutor={(text, organSlug) => {
          setQuizOpen(false);
          setAiTutorInitialPrompt({ text, organSlug });
          setAiTutorOpen(true);
        }}
      />
      <AiTutorModal
        isOpen={aiTutorOpen}
        onClose={() => setAiTutorOpen(false)}
        lang={lang}
        organs={organs}
        bones={bones}
        selectedOrgan={selectedOrgan}
        initialPrompt={aiTutorInitialPrompt}
        onFocusOrgan={(slug) => {
          const found = organs.find((o) => o.slug === slug);
          if (found) {
            setMicroLabMode(false);
            handleSelectOrgan(found);
          }
        }}
        onOpenMicroSpecimen={(spec) => {
          setSelectedOrgan(null);
          setSelectedRegion(null);
          setSkinCrossSectionMode(false);
          setEndocrineMode(false);
          setMicroSpecimen(spec);
          setSelectedMicroPart(null);
          setMicroLabMode(true);
        }}
      />
      {authNotice && (
        <div className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-2 rounded-xl border border-amber-400/40 bg-[#081224]/95 px-3.5 py-2.5 text-xs text-amber-200 shadow-2xl">
          <span>{authNotice}</span>
          <button
            type="button"
            onClick={() => setAuthNotice(null)}
            className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 hover:bg-slate-800"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}
