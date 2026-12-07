"use client";

import React from "react";

export function BiologiyaLogo({
  size = 32,
  animated = false,
}: {
  size?: number;
  animated?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={animated ? "animate-[spin_10s_linear_infinite]" : ""}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bioCyan" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14f1d9" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      {/* Outer medical orbital ring */}
      <circle
        cx="32"
        cy="32"
        r="28"
        stroke="url(#bioCyan)"
        strokeWidth="2.2"
        strokeDasharray="6 4"
        opacity="0.75"
      />
      {/* DNA double-helix strands */}
      <path
        d="M21 15C21 24 43 24 43 32C43 40 21 40 21 49"
        stroke="#14f1d9"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M43 15C43 24 21 24 21 32C21 40 43 40 43 49"
        stroke="#38bdf8"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Base pairs */}
      <line x1="25" y1="20" x2="39" y2="20" stroke="#99f6e4" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="23" y1="32" x2="41" y2="32" stroke="#99f6e4" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="25" y1="44" x2="39" y2="44" stroke="#99f6e4" strokeWidth="1.8" strokeLinecap="round" />
      {/* Subtle human head/core node */}
      <circle cx="32" cy="12" r="3" fill="#14f1d9" />
    </svg>
  );
}

