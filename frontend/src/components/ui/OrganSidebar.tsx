"use client";

import React, { useState } from "react";
import { Activity, Bone as BoneIcon, Compass, Layers, Search, X } from "lucide-react";
import type { AnatomyRegion } from "@/data/regions";
import type { AnatomySystem, Bone, Organ } from "@/types/anatomy";

interface OrganSidebarProps {
  organs: Organ[];
  bones: Bone[];
  systems: AnatomySystem[];
  regions: AnatomyRegion[];
  selectedOrgan: Organ | null;
  selectedBone: Bone | null;
  selectedRegion: AnatomyRegion | null;
  selectedSystemSlug: string | null;
  searchQuery: string;
  selectedSystem: string;
  onSearchChange: (value: string) => void;
  onSystemChange: (slug: string) => void;
  onSelectSystemCard: (sys: AnatomySystem) => void;
  onSelectOrgan: (organ: Organ) => void;
  onSelectBone: (bone: Bone) => void;
  onSelectRegion: (region: AnatomyRegion) => void;
  isOpen: boolean;
  onClose: () => void;
}

const BONE_GROUPS = [
  { slug: "all", label: "Barchasi (206)" },
  { slug: "skull", label: "Bosh (29)" },
  { slug: "spine", label: "Umurtqa (26)" },
  { slug: "thorax", label: "Ko‘krak (25)" },
  { slug: "upper-limb", label: "Qo‘l (64)" },
  { slug: "lower-limb", label: "Oyoq (62)" },
];

export function OrganSidebar({
  organs,
  bones,
  systems,
  regions,
  selectedOrgan,
  selectedBone,
  selectedRegion,
  selectedSystemSlug,
  searchQuery,
  selectedSystem,
  onSearchChange,
  onSystemChange,
  onSelectSystemCard,
  onSelectOrgan,
  onSelectBone,
  onSelectRegion,
  isOpen,
  onClose,
}: OrganSidebarProps) {
  const [tab, setTab] = useState<"organs" | "bones" | "regions" | "systems">(
    "organs",
  );
  const [boneGroup, setBoneGroup] = useState("all");
  const [boneSearch, setBoneSearch] = useState("");

  const organSystems = systems.filter((s) =>
    [
      "nervous",
      "cardiovascular",
      "respiratory",
      "digestive",
      "urinary",
      "endocrine",
      "lymphatic",
    ].includes(s.slug),
  );

  const filteredBones = bones.filter((b) => {
    if (boneGroup !== "all" && b.groupSlug !== boneGroup) return false;
    const q = boneSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      b.nameUz.toLowerCase().includes(q) ||
      b.nameLatin.toLowerCase().includes(q) ||
      b.groupNameUz.toLowerCase().includes(q)
    );
  });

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
        aria-label="Organlar ro'yxati"
        className={`fixed inset-y-0 left-0 z-30 w-[min(86vw,19rem)] flex-col border-r border-cyan-500/20 bg-[#070d1a]/95 backdrop-blur-xl lg:relative lg:z-30 lg:flex lg:w-68 xl:w-76 ${
          isOpen ? "flex" : "hidden"
        }`}
      >
        <div className="flex items-center justify-between border-b border-cyan-500/15 px-3.5 py-2.5">
          <div className="flex items-center gap-1 rounded-xl bg-slate-900/90 p-1 ring-1 ring-slate-800">
            <button
              type="button"
              data-testid="tab-organs"
              onClick={() => setTab("organs")}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                tab === "organs"
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Activity className="h-3 w-3" />
              Organlar ({organs.length})
            </button>
            <button
              type="button"
              data-testid="tab-bones"
              onClick={() => setTab("bones")}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                tab === "bones"
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <BoneIcon className="h-3 w-3" />
              Skelet ({bones.length})
            </button>
            <button
              type="button"
              data-testid="tab-regions"
              onClick={() => setTab("regions")}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                tab === "regions"
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Compass className="h-3 w-3" />
              Hudud
            </button>
            <button
              type="button"
              data-testid="tab-systems"
              onClick={() => setTab("systems")}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                tab === "systems"
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Layers className="h-3 w-3" />
              Tizim
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ro'yxatni yopish"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {tab === "organs" && (
          <>
            <div className="space-y-2 border-b border-cyan-500/15 p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cyan-400/70" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Organ qidirish (Yurak, Miya)..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => onSystemChange("all")}
                  className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                    selectedSystem === "all"
                      ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                      : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  }`}
                >
                  Barchasi
                </button>
                {organSystems.map((sys) => (
                  <button
                    key={sys.slug}
                    type="button"
                    onClick={() => onSystemChange(sys.slug)}
                    className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                      selectedSystem === sys.slug
                        ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                        : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    {sys.nameUz.replace(" tizimi", "").replace(" tizim", "")}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
              {organs.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Mos organ topilmadi
                </p>
              ) : (
                organs.map((organ) => {
                  const active = selectedOrgan?.slug === organ.slug;
                  return (
                    <button
                      key={organ.slug}
                      type="button"
                      data-testid={`organ-item-${organ.slug}`}
                      onClick={() => {
                        onSelectOrgan(organ);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                        active
                          ? "bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/50"
                          : "text-slate-300 hover:bg-slate-900/90 hover:text-white"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold">
                          {organ.nameUz}
                        </div>
                        <div className="text-[11px] italic text-slate-400">
                          {organ.nameLatin}
                        </div>
                      </div>
                      <span className="rounded-md bg-slate-900/90 px-1.5 py-0.5 text-[10px] text-cyan-300/80">
                        {organ.internalParts.length} qism
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </>
        )}

        {tab === "bones" && (
          <>
            <div className="space-y-2 border-b border-cyan-500/15 p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cyan-400/70" />
                <input
                  type="text"
                  value={boneSearch}
                  onChange={(e) => setBoneSearch(e.target.value)}
                  placeholder="206 suyakdan qidirish..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {BONE_GROUPS.map((g) => (
                  <button
                    key={g.slug}
                    type="button"
                    data-testid={`bone-group-${g.slug}`}
                    onClick={() => setBoneGroup(g.slug)}
                    className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                      boneGroup === g.slug
                        ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40"
                        : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
              {filteredBones.map((bone) => {
                const active = selectedBone?.slug === bone.slug;
                return (
                  <button
                    key={bone.slug}
                    type="button"
                    data-testid={`bone-item-${bone.slug}`}
                    onClick={() => {
                      onSelectBone(bone);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                      active
                        ? "bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/50"
                        : "text-slate-300 hover:bg-slate-900/90 hover:text-white"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-xs font-semibold">
                        {bone.nameUz}
                      </div>
                      <div className="truncate text-[10px] italic text-slate-400">
                        {bone.nameLatin}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400">
                      #{bone.order}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {tab === "regions" && (
          <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {regions.map((r) => {
              const active = selectedRegion?.slug === r.slug;
              return (
                <button
                  key={r.slug}
                  type="button"
                  data-testid={`region-item-${r.slug}`}
                  onClick={() => {
                    onSelectRegion(r);
                    onClose();
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-cyan-400/50 bg-cyan-500/15"
                      : "border-slate-800/80 bg-slate-900/50 hover:border-cyan-500/30 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {r.nameUz}
                    </span>
                    <span className="rounded-md bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
                      {r.parts.length} qism
                    </span>
                  </div>
                  <div className="text-[10px] italic text-cyan-300/80">
                    {r.nameLatin}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                    {r.summaryUz}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {tab === "systems" && (
          <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {systems.map((sys) => {
              const active = selectedSystemSlug === sys.slug;
              return (
                <button
                  key={sys.slug}
                  type="button"
                  data-testid={`system-item-${sys.slug}`}
                  onClick={() => {
                    onSelectSystemCard(sys);
                    if (sys.slug === "skeletal") setTab("bones");
                    onClose();
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-cyan-400/50 bg-cyan-500/15"
                      : "border-slate-800/80 bg-slate-900/50 hover:border-cyan-500/30 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-100">
                      {sys.nameUz}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: sys.colorHex }}
                    />
                  </div>
                  <div className="text-[10px] italic text-cyan-300/80">
                    {sys.nameLatin}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                    {sys.descriptionUz}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </aside>
    </>
  );
}
