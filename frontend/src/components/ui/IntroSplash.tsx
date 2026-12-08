"use client";

import React, { useEffect, useState } from "react";

export function IntroSplash() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const seen =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem("biologiya_intro_seen") === "1";

    const duration = reduced ? 200 : seen ? 750 : 1900;

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, duration);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      try {
        window.sessionStorage.setItem("biologiya_intro_seen", "1");
      } catch {
        // ignore storage errors
      }
    }, duration + 400);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      data-testid="biologiya-intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040812] transition-opacity duration-400 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="relative flex flex-col items-center gap-4 px-6 text-center">
        <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-cyan-500/10 ring-1 ring-cyan-400/40 shadow-[0_0_55px_rgba(20,241,217,0.3)]">
          {/* Blender 3D DNA + orbital ring emblem rotating 360° */}
          <img
            src="/assets/biologiya_logo_3d.png"
            alt="BIOLOGIYA 3D Logo"
            className="h-22 w-22 animate-[spin_5s_linear_infinite] object-contain drop-shadow-[0_0_18px_rgba(20,241,217,0.55)]"
          />
        </div>

        <div className="space-y-1">
          <div className="text-2xl font-extrabold tracking-[0.22em] text-white sm:text-3xl">
            BIOLOGIYA
          </div>
          <div className="text-xs font-semibold tracking-[0.3em] text-cyan-300">
            3D ANATOMIYA LAB
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFading(true);
            setVisible(false);
          }}
          className="mt-2 rounded-full border border-cyan-500/30 bg-slate-900/70 px-3 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400 hover:text-white"
        >
          O‘tkazib yuborish
        </button>
      </div>
    </div>
  );
}

