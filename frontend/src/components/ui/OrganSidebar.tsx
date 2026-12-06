"use client";

import React from "react";
import { Search, X } from "lucide-react";
import type { AnatomySystem, Organ } from "@/types/anatomy";

interface OrganSidebarProps {
  organs: Organ[];
  systems: AnatomySystem[];
  selectedOrgan: Organ | null;
  searchQuery: string;
  selectedSystem: string;
  onSearchChange: (value: string) => void;
  onSystemChange: (slug: string) => void;
  onSelectOrgan: (organ: Organ) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function OrganSidebar({
  organs,
  systems,
  selectedOrgan,
  searchQuery,
  selectedSystem,
  onSearchChange,
  onSystemChange,
  onSelectOrgan,
  isOpen,
  onClose,
}: OrganSidebarProps) {
  const organSystems = systems.filter((s) =>
    ["nervous", "cardiovascular", "respiratory", "digestive", "urinary", "endocrine"].includes(
      s.slug,
    ),
  );

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}
      <aside
        aria-label="Organlar ro'yxati"
        className={`fixed inset-y-0 left-0 z-30 w-[min(86vw,18rem)] flex-col border-r border-slate-800/80 bg-slate-950/95 backdrop-blur-xl lg:relative lg:z-30 lg:flex lg:w-64 xl:w-72 ${
          isOpen ? "flex" : "hidden"
        }`}
      >
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-slate-100">
            Organlar ({organs.length})
          </h2>
          <p className="text-[11px] text-slate-400">
            Tanlash uchun organga bosing
          </p>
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

      <div className="space-y-2.5 border-b border-slate-800/80 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Organ qidirish (masalan: Yurak)..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => onSystemChange("all")}
            className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
              selectedSystem === "all"
                ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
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
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                selectedSystem === sys.slug
                  ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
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
                    ? "bg-sky-500/15 text-sky-200 ring-1 ring-sky-400/40"
                    : "text-slate-300 hover:bg-slate-900/90 hover:text-white"
                }`}
              >
                <div>
                  <div className="text-xs font-semibold">{organ.nameUz}</div>
                  <div className="text-[11px] italic text-slate-400">
                    {organ.nameLatin}
                  </div>
                </div>
                <span className="rounded-md bg-slate-900/90 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {organ.internalParts.length} qism
                </span>
              </button>
            );
          })
        )}
      </div>
      </aside>
    </>
  );
}

