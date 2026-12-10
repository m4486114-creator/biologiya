"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Phone,
  RefreshCw,
  X,
} from "lucide-react";
import {
  getGoogleLoginUrl,
  sendPhoneOtp,
  verifyPhoneOtp,
  type AuthUser,
} from "@/lib/auth";
import type { Lang } from "@/i18n/translations";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Lang;
  googleConfigured: boolean;
  smsConfigured: boolean;
  currentUser: AuthUser | null;
  onAuthenticated: (user: AuthUser) => void;
}

const UZ_MOBILE_LOCAL_REGEX =
  /^(20|33|50|55|70|71|77|88|90|91|93|94|95|97|98|99)\d{7}$/;

const MODAL_TEXT: Record<
  Lang,
  {
    title: string;
    linkTitle: string;
    subtitle: string;
    phoneLabel: string;
    uzOnlyHint: string;
    sendCode: string;
    sending: string;
    otpTitle: string;
    otpSubtitle: string;
    verifyBtn: string;
    verifying: string;
    resendIn: string;
    resendBtn: string;
    changePhone: string;
    orDivider: string;
    googleBtn: string;
    googleMissing: string;
    smsMissing: string;
    invalidUzPhone: string;
    foreignCountryError: string;
    expiryNote: string;
  }
> = {
  uz: {
    title: "BIOLOGIYA · Tizimga kirish",
    linkTitle: "Telefon raqamini biriktirish",
    subtitle: "Faqat O‘zbekiston (+998) telefon raqamlari yoki Google orqali kiring",
    phoneLabel: "Telefon raqami (+998)",
    uzOnlyHint: "Faqat +998 bilan boshlanadigan O‘zbekiston raqamlari qabul qilinadi",
    sendCode: "SMS kod yuborish",
    sending: "Yuborilmoqda...",
    otpTitle: "6 xonali SMS kodni kiriting",
    otpSubtitle: "Tasdiqlash kodi quyidagi raqamga yuborildi:",
    verifyBtn: "Tasdiqlash va kirish",
    verifying: "Tekshirilmoqda...",
    resendIn: "Qayta yuborish:",
    resendBtn: "Kodni qayta yuborish",
    changePhone: "Raqamni o‘zgartirish",
    orDivider: "yoki",
    googleBtn: "Google bilan kirish",
    googleMissing:
      "Google OAuth kalitlari (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) server muhitida hali sozlanmagan.",
    smsMissing:
      "SMS provayder (Eskiz.uz) server muhitida hali sozlanmagan. Haqiqiy SMS yuborish uchun Vercel’da ESKIZ_EMAIL va ESKIZ_PASSWORD ni sozlang.",
    invalidUzPhone:
      "O‘zbekiston mobil raqamini to‘liq kiriting (masalan: +998 90 123 45 67).",
    foreignCountryError:
      "Boshqa davlat kodlari qabul qilinmaydi. Faqat +998 O‘zbekiston raqami kiriting.",
    expiryNote: "Kod 5 daqiqa amal qiladi · Bir martalik",
  },
  ru: {
    title: "BIOLOGIYA · Вход в систему",
    linkTitle: "Привязка номера телефона",
    subtitle: "Войдите по номеру Узбекистана (+998) или через Google",
    phoneLabel: "Номер телефона (+998)",
    uzOnlyHint: "Принимаются только номера Узбекистана, начинающиеся с +998",
    sendCode: "Отправить SMS-код",
    sending: "Отправка...",
    otpTitle: "Введите 6-значный SMS-код",
    otpSubtitle: "Код подтверждения отправлен на номер:",
    verifyBtn: "Подтвердить и войти",
    verifying: "Проверка...",
    resendIn: "Повторно через:",
    resendBtn: "Отправить код повторно",
    changePhone: "Изменить номер",
    orDivider: "или",
    googleBtn: "Войти через Google",
    googleMissing:
      "Ключи Google OAuth (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) ещё не настроены на сервере.",
    smsMissing:
      "SMS-провайдер (Eskiz.uz) ещё не настроен на сервере (ESKIZ_EMAIL / ESKIZ_PASSWORD).",
    invalidUzPhone:
      "Введите корректный номер Узбекистана (например: +998 90 123 45 67).",
    foreignCountryError:
      "Другие коды стран не поддерживаются. Используйте только +998.",
    expiryNote: "Код действует 5 минут · Одноразовый",
  },
  en: {
    title: "BIOLOGIYA · Sign In",
    linkTitle: "Link Phone Number",
    subtitle: "Sign in with an Uzbekistan (+998) phone number or Google",
    phoneLabel: "Phone number (+998)",
    uzOnlyHint: "Only Uzbekistan mobile numbers starting with +998 are accepted",
    sendCode: "Send SMS Code",
    sending: "Sending...",
    otpTitle: "Enter 6-digit SMS Code",
    otpSubtitle: "Verification code sent to:",
    verifyBtn: "Verify & Sign In",
    verifying: "Verifying...",
    resendIn: "Resend in:",
    resendBtn: "Resend code",
    changePhone: "Change number",
    orDivider: "or",
    googleBtn: "Sign in with Google",
    googleMissing:
      "Google OAuth keys (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not configured on the server yet.",
    smsMissing:
      "SMS provider (Eskiz.uz) is not configured on the server yet (ESKIZ_EMAIL / ESKIZ_PASSWORD).",
    invalidUzPhone:
      "Enter a valid Uzbekistan mobile number (e.g. +998 90 123 45 67).",
    foreignCountryError:
      "Other country codes are not allowed. Enter an Uzbekistan (+998) number only.",
    expiryNote: "Code expires in 5 minutes · One-time use",
  },
};

function formatUzLocalDigits(digits: string): string {
  const d = digits.slice(0, 9);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(
    Boolean,
  );
  return parts.join(" ");
}

export function AuthModal({
  isOpen,
  onClose,
  lang,
  googleConfigured,
  smsConfigured,
  currentUser,
  onAuthenticated,
}: AuthModalProps) {
  const t = MODAL_TEXT[lang];
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [localDigits, setLocalDigits] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === "otp") {
      window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
    }
  }, [step]);

  if (!isOpen) return null;

  const fullPhone = `+998${localDigits}`;

  const handlePhoneInput = (raw: string) => {
    setError(null);
    const trimmed = raw.trim();
    if (trimmed.startsWith("+") && !trimmed.startsWith("+998")) {
      setError(t.foreignCountryError);
      return;
    }
    let digits = trimmed.replace(/\D/g, "");
    if (digits.startsWith("998") && digits.length > 9) {
      digits = digits.slice(3);
    }
    setLocalDigits(digits.slice(0, 9));
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    if (!UZ_MOBILE_LOCAL_REGEX.test(localDigits)) {
      setError(t.invalidUzPhone);
      return;
    }

    setBusy(true);
    const res = await sendPhoneOtp(fullPhone);
    setBusy(false);

    if (!res.ok) {
      if (res.retryAfterSeconds) {
        setCooldown(res.retryAfterSeconds);
      }
      setError(res.error ?? t.smsMissing);
      return;
    }

    setCooldown(res.resendCooldownSeconds ?? 60);
    setOtpDigits(["", "", "", "", "", ""]);
    setStep("otp");
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? otpDigits.join("");
    if (!/^\d{6}$/.test(code)) return;

    setError(null);
    setBusy(true);
    const res = await verifyPhoneOtp(fullPhone, code);
    setBusy(false);

    if (!res.ok || !res.user) {
      setError(res.error ?? "Kod noto‘g‘ri.");
      return;
    }

    onAuthenticated(res.user);
    onClose();
  };

  const handleOtpChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const next = [...otpDigits];
      next[idx] = "";
      setOtpDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((ch, i) => {
        next[i] = ch;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(5, chars.length);
      otpRefs.current[focusIdx]?.focus();
      if (chars.length === 6) {
        void handleVerifyOtp(next.join(""));
      }
      return;
    }

    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    setError(null);
    if (idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    } else if (next.every((d) => d.length === 1)) {
      void handleVerifyOtp(next.join(""));
    }
  };

  const handleOtpKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      data-testid="auth-modal"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-cyan-500/30 bg-[#071122] p-5 text-slate-100 shadow-2xl shadow-cyan-950/50 sm:p-6">
        <button
          type="button"
          onClick={onClose}
          data-testid="auth-modal-close"
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 pr-8">
          <h2 className="text-base font-bold text-white sm:text-lg">
            {currentUser ? t.linkTitle : t.title}
          </h2>
          <p className="mt-1 text-xs text-slate-400">{t.subtitle}</p>
        </div>

        {!smsConfigured && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{t.smsMissing}</span>
          </div>
        )}

        {error && (
          <div
            data-testid="auth-modal-error"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {step === "phone" ? (
          <form onSubmit={handleSendOtp} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-cyan-200">
                {t.phoneLabel}
              </label>
              <div className="flex items-center overflow-hidden rounded-xl border border-cyan-500/30 bg-slate-900/90 focus-within:border-cyan-400 focus-within:ring-1 focus-within:ring-cyan-400/50">
                <span className="flex items-center gap-1.5 border-r border-slate-700/80 bg-slate-800/80 px-3 py-2.5 text-sm font-bold text-cyan-300">
                  <Phone className="h-3.5 w-3.5" />
                  +998
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  data-testid="phone-input"
                  value={formatUzLocalDigits(localDigits)}
                  onChange={(e) => handlePhoneInput(e.target.value)}
                  placeholder="90 123 45 67"
                  className="w-full bg-transparent px-3 py-2.5 text-sm font-medium tracking-wide text-white placeholder-slate-500 outline-none"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">{t.uzOnlyHint}</p>
            </div>

            <button
              type="submit"
              disabled={busy}
              data-testid="send-otp-btn"
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? t.sending : t.sendCode}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-cyan-500/20 bg-slate-900/60 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200">
                <Lock className="h-3.5 w-3.5 text-cyan-400" />
                {t.otpTitle}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {t.otpSubtitle}{" "}
                <strong className="text-white">
                  +998 {formatUzLocalDigits(localDigits)}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-6 gap-2" data-testid="otp-boxes">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  data-testid={`otp-box-${idx}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className="h-12 w-full rounded-xl border border-cyan-500/35 bg-slate-900 text-center text-lg font-bold text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30"
                />
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-cyan-400" />
                {t.expiryNote}
              </span>
              {cooldown > 0 ? (
                <span data-testid="otp-cooldown" className="text-amber-300">
                  {t.resendIn} {cooldown}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSendOtp()}
                  disabled={busy}
                  data-testid="resend-otp-btn"
                  className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  <RefreshCw className="h-3 w-3" />
                  {t.resendBtn}
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={busy || otpDigits.some((d) => !d)}
              data-testid="verify-otp-btn"
              onClick={() => void handleVerifyOtp()}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {busy ? t.verifying : t.verifyBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setError(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-cyan-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.changePhone}
            </button>
          </div>
        )}

        {!currentUser && (
          <>
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-800" />
              <span className="text-[11px] uppercase tracking-wider text-slate-500">
                {t.orDivider}
              </span>
              <div className="h-px flex-1 bg-slate-800" />
            </div>

            <button
              type="button"
              data-testid="modal-google-login-btn"
              onClick={() => {
                if (!googleConfigured) {
                  setError(t.googleMissing);
                  return;
                }
                window.location.href = getGoogleLoginUrl("/");
              }}
              className="flex min-h-[42px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200/20 bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0"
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
          </>
        )}
      </div>
    </div>
  );
}

