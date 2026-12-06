import type { AnatomySystem, Organ } from "@/types/anatomy";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    cache: "no-store",
  });
  if (!res.ok) {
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

