export interface AuthUser {
  id: string;
  email: string;
  emailVerified?: boolean;
  phone: string;
  phoneVerified: boolean;
  name: string;
  picture: string;
  provider: string;
  authProviders: string[];
  role: "user" | "admin";
  loginCount: number;
  lastLoginAt: string;
  lastActiveAt?: string;
  isActive?: boolean;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  registeredToday: number;
  loggedInToday?: number;
  registeredLast7Days: number;
  loggedInLast7Days?: number;
  registeredLast30Days: number;
  loggedInLast30Days?: number;
  googleUsersCount: number;
  phoneUsersCount: number;
  verifiedPhonesCount: number;
  activeLast7Days: number;
  activeNowCount?: number;
  anonymousVisitsTotal?: number;
  anonymousVisitsToday?: number;
  dailyChart: { date: string; count: number }[];
  weeklyChart: { week: string; count: number }[];
  users: AuthUser[];
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
const TOKEN_KEY = "biologiya_session_token";

export function consumeTokenFromHash(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash;
  if (hash.includes("session=")) {
    const token = hash.split("session=")[1]?.split("&")[0] ?? "";
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
      return token;
    }
  }
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window !== "undefined" && token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  }
}

export function getGoogleLoginUrl(nextPath = "/"): string {
  const base = API_BASE || "";
  return `${base}/api/auth/google?next=${encodeURIComponent(nextPath)}`;
}

export async function fetchAuthStatus(): Promise<{
  googleConfigured: boolean;
  smsConfigured: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/status`, {
      cache: "no-store",
    });
    if (!res.ok) return { googleConfigured: false, smsConfigured: false };
    const data = (await res.json()) as {
      googleConfigured?: boolean;
      smsConfigured?: boolean;
    };
    return {
      googleConfigured: Boolean(data.googleConfigured),
      smsConfigured: Boolean(data.smsConfigured),
    };
  } catch {
    return { googleConfigured: false, smsConfigured: false };
  }
}

export async function sendPhoneOtp(phone: string): Promise<{
  ok: boolean;
  phone?: string;
  expiresInSeconds?: number;
  resendCooldownSeconds?: number;
  retryAfterSeconds?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/phone/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      phone?: string;
      expiresInSeconds?: number;
      resendCooldownSeconds?: number;
      retryAfterSeconds?: number;
      message?: string | string[];
    };
    if (!res.ok) {
      const msg = Array.isArray(data.message)
        ? data.message.join(", ")
        : data.message || `Xatolik (${res.status})`;
      return {
        ok: false,
        retryAfterSeconds: data.retryAfterSeconds,
        error: msg,
      };
    }
    return {
      ok: true,
      phone: data.phone,
      expiresInSeconds: data.expiresInSeconds ?? 300,
      resendCooldownSeconds: data.resendCooldownSeconds ?? 60,
    };
  } catch {
    return {
      ok: false,
      error: "Server bilan bog‘lanishda xatolik yuz berdi.",
    };
  }
}

export async function verifyPhoneOtp(
  phone: string,
  code: string,
): Promise<{
  ok: boolean;
  user?: AuthUser;
  error?: string;
}> {
  const token = getStoredToken();
  try {
    const res = await fetch(`${API_BASE}/api/auth/phone/verify-otp`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ phone, code }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AuthUser;
      message?: string | string[];
    };
    if (!res.ok || !data.user) {
      const msg = Array.isArray(data.message)
        ? data.message.join(", ")
        : data.message || `Kod tasdiqlanmadi (${res.status})`;
      return { ok: false, error: msg };
    }
    if (data.token) {
      setStoredToken(data.token);
    }
    return { ok: true, user: data.user };
  } catch {
    return {
      ok: false,
      error: "Server bilan bog‘lanishda xatolik yuz berdi.",
    };
  }
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = consumeTokenFromHash();
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user: AuthUser | null };
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function logoutUser(): Promise<void> {
  const token = getStoredToken();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_KEY);
  }
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    // ignore network error on logout
  }
}

export async function fetchAdminStats(): Promise<{
  status: number;
  data: AdminStats | null;
}> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/api/admin/stats`, {
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  if (!res.ok) {
    return { status: res.status, data: null };
  }
  const data = (await res.json()) as AdminStats;
  return { status: res.status, data };
}
