export interface AuthUser {
  id: string;
  email: string;
  name: string;
  picture: string;
  provider: string;
  role: "user" | "admin";
  loginCount: number;
  lastLoginAt: string;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  registeredToday: number;
  registeredLast7Days: number;
  registeredLast30Days: number;
  googleUsersCount: number;
  activeLast7Days: number;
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

export function getGoogleLoginUrl(nextPath = "/"): string {
  const base = API_BASE || "";
  return `${base}/api/auth/google?next=${encodeURIComponent(nextPath)}`;
}

export async function fetchAuthStatus(): Promise<{ googleConfigured: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/status`, {
      cache: "no-store",
    });
    if (!res.ok) return { googleConfigured: false };
    return (await res.json()) as { googleConfigured: boolean };
  } catch {
    return { googleConfigured: false };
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
