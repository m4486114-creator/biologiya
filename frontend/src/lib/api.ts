import { getStoredToken } from "@/lib/auth";
import type { AnatomySystem, Bone, Organ } from "@/types/anatomy";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

async function fetchJson<T>(url: string, retries = 1): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}${url}`, {
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  if (!res.ok) {
    if (retries > 0 && res.status >= 500) {
      await new Promise((r) => setTimeout(r, 600));
      return fetchJson<T>(url, retries - 1);
    }
    throw new Error(`API xatoligi (${res.status}): ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export function fetchSystems(): Promise<AnatomySystem[]> {
  return fetchJson<AnatomySystem[]>("/api/systems");
}

export function fetchOrgans(params?: {
  system?: string;
  search?: string;
}): Promise<Organ[]> {
  const sp = new URLSearchParams();
  if (params?.system && params.system !== "all") {
    sp.set("system", params.system);
  }
  if (params?.search?.trim()) {
    sp.set("search", params.search.trim());
  }
  const qs = sp.toString();
  return fetchJson<Organ[]>(`/api/organs${qs ? `?${qs}` : ""}`);
}

export function fetchOrganBySlug(slug: string): Promise<Organ> {
  return fetchJson<Organ>(`/api/organs/${encodeURIComponent(slug)}`);
}

export function fetchBones(params?: {
  group?: string;
  search?: string;
}): Promise<Bone[]> {
  const sp = new URLSearchParams();
  if (params?.group && params.group !== "all") {
    sp.set("group", params.group);
  }
  if (params?.search?.trim()) {
    sp.set("search", params.search.trim());
  }
  const qs = sp.toString();
  return fetchJson<Bone[]>(`/api/bones${qs ? `?${qs}` : ""}`);
}
