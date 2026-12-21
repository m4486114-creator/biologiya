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

export interface AskAiTutorResponse {
  answer: string;
  model: string;
  suggestedOrganSlug?: string;
  suggestedMicroSpecimen?: "cell" | "dna";
}

export async function askAiTutor(payload: {
  question: string;
  lang?: "uz" | "ru" | "en";
  selectedOrgan?: {
    slug: string;
    nameUz: string;
    nameLatin: string;
    functionUz: string;
    locationUz: string;
  } | null;
  history?: Array<{ role: "user" | "model"; text: string }>;
}): Promise<AskAiTutorResponse> {
  const token = getStoredToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(`${API_BASE}/api/ai/ask`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        question: payload.question,
        lang: payload.lang,
        selectedOrgan: payload.selectedOrgan
          ? {
              slug: payload.selectedOrgan.slug,
              nameUz: payload.selectedOrgan.nameUz,
              nameLatin: payload.selectedOrgan.nameLatin,
              functionUz: payload.selectedOrgan.functionUz,
              locationUz: payload.selectedOrgan.locationUz,
            }
          : undefined,
        history: payload.history,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as {
        message?: string;
      };
      throw new Error(
        errData.message || `AI xatoligi (${res.status}): ${res.statusText}`,
      );
    }
    return (await res.json()) as AskAiTutorResponse;
  } finally {
    clearTimeout(timer);
  }
}

export type GeminiVoiceName = "Kore" | "Aoede" | "Puck" | "Charon" | "Fenrir";

export async function synthesizeAiSpeech(
  text: string,
  voiceName: GeminiVoiceName = "Kore",
): Promise<{ audioBase64: string; mimeType: string; model: string }> {
  const token = getStoredToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(`${API_BASE}/api/ai/tts`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ text, voiceName }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`TTS xatoligi (${res.status})`);
    }
    return (await res.json()) as {
      audioBase64: string;
      mimeType: string;
      model: string;
    };
  } finally {
    clearTimeout(timer);
  }
}
