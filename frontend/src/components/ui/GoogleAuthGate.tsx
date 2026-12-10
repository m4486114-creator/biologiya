"use client";

import React, { useState } from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { BiologiyaLogo } from "@/components/ui/BiologiyaLogo";
import { getGoogleLoginUrl } from "@/lib/auth";
import type { Lang } from "@/i18n/translations";

interface GoogleAuthGateProps {
  lang: Lang;
  onChangeLang: (next: Lang) => void;
  googleConfigured: boolean;
  initialError?: string | null;
}

const GATE_TEXT: Record<
  Lang,
  {
    subtitle: string;
    heading: string;
    description: string;
    googleBtn: string;
    securityNote: string;
    missingConfig: string;
  }
> = {
  uz: {
    subtitle: "3D ANATOMIYA LABORATORIYASI",
    heading: "Tizimga kirish",
    description:
      "Interaktiv 3D inson anatomiyasi laboratoriyasiga kirish uchun Google hisobingiz bilan bir bosishda tizimga kiring.",
    googleBtn: "Google bilan kirish",
    securityNote:
      "Xavfsiz Google OAuth 2.0 autentifikatsiyasi · Sessiya saqlanadi",
    missingConfig:
      "Google OAuth kalitlari (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) server muhitida hali sozlanmagan.",
  },
  ru: {
    subtitle: "3D ЛАБОРАТОРИЯ АНАТОМИИ",
    heading: "Вход в систему",
    description:
      "Войдите в один клик через аккаунт Google, чтобы открыть интерактивную 3D лабораторию анатомии человека.",
    googleBtn: "Войти через Google",
    securityNote:
      "Безопасная аутентификация Google OAuth 2.0 · Сессия сохраняется",
    missingConfig:
      "Ключи Google OAuth (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) ещё не настроены на сервере.",
  },
  en: {
    subtitle: "3D ANATOMY LABORATORY",
    heading: "Sign In",
    description:
      "Sign in with one click using your Google account to access the interactive 3D human anatomy laboratory.",
    googleBtn: "Sign in with Google",
    securityNote: "Secured by Google OAuth 2.0 · Session persists across reloads",
    missingConfig:
      "Google OAuth keys (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not configured on the server yet.",
  },
};

export function GoogleAuthGate({
  lang,
  onChangeLang,
  googleConfigured,
  initialError,
}: GoogleAuthGateProps) {
  const t = GATE_TEXT[lang];
  const [error, setError] = useState<string | null>(initialError ?? null);

  return (
    <div
      data-testid="google-auth-gate"
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#040914] p-4 text-slate-100"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(6,182,212,0.16),transparent_55%)]" />

      {/* Language selector */}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-0.5 rounded-lg bg-slate-900/90 p-0.5 ring-1 ring-slate-700/80">
        {(["uz", "ru", "en"] as const).map((code) => (
          <button
            key={code}
            type="button"
            data-testid={`gate-lang-${code}`}
            onClick={() => onChangeLang(code)}
            className={`rounded-md px-2 py-1 text-[11px] font-bold uppercase transition ${
              lang === code
                ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {code}
          </button>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-cyan-500/25 bg-[#071122]/95 p-6 shadow-2xl shadow-cyan-950/50 backdrop-blur-xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10">
            <BiologiyaLogo size={38} />
          </div>
          <span className="text-[11px] font-bold tracking-[0.2em] text-cyan-400">
            BIOLOGIYA · {t.subtitle}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">{t.heading}</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
            {t.description}
          </p>
        </div>

        {error && (
          <div
            data-testid="google-gate-error"
            className="mt-5 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          data-testid="google-gate-login-btn"
          onClick={() => {
            if (!googleConfigured) {
              setError(t.missingConfig);
              return;
            }
            window.location.href = getGoogleLoginUrl("/");
          }}
          className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-slate-200/20 bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100 active:scale-[0.99]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{t.googleBtn}</span>
        </button>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
          <span>{t.securityNote}</span>
        </div>
      </div>
    </div>
  );
}
