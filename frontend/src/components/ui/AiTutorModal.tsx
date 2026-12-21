"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Eye,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MICRO_CELL_DNA_PARTS } from "@/data/microLab";
import {
  askAiTutor,
  synthesizeAiSpeech,
  type GeminiVoiceName,
} from "@/lib/api";
import { stopInfoAudio } from "@/lib/geminiAudioPlayer";
import type { Lang } from "@/i18n/translations";
import type { Bone, Organ } from "@/types/anatomy";

interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  organSlug?: string;
  microSpecimen?: "cell" | "dna";
}

interface AiTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: Lang;
  organs: Organ[];
  bones: Bone[];
  selectedOrgan: Organ | null;
  initialPrompt?: { text: string; organSlug?: string } | null;
  onFocusOrgan: (organSlug: string) => void;
  onOpenMicroSpecimen: (specimen: "cell" | "dna") => void;
}

const QUICK_PROMPTS = [
  "Yurak qanday ishlaydi?",
  "Miya qanday buyruq beradi?",
  "O‘pkaning ishlashini ko‘rsat",
  "Hujayra va mitoxondriya vazifasi",
  "DNK nima?",
  "Buyrak qonni qanday filtrlaydi?",
];

function buildTutorReply(
  query: string,
  organs: Organ[],
  bones: Bone[],
): { text: string; organSlug?: string; microSpecimen?: "cell" | "dna" } {
  const q = query.toLowerCase();

  if (q.includes("dnk") || q.includes("dna") || q.includes("gen")) {
    const dnaParts = MICRO_CELL_DNA_PARTS.filter((p) => p.specimen === "dna");
    return {
      text:
        "DNK (Dezoksiribonuklein kislota) — barcha tirik organizmlarning irsiy axborotini saqlovchi qo‘sh spiralli makromolekula. " +
        "U shakar-fosfat zanjirlari va 4 xil azotli asosdan iborat: Adenin (A) doimo Timin (T) bilan 2 ta vodorod bog‘i, Guanin (G) esa Sitozin (C) bilan 3 ta vodorod bog‘i orqali juftlashadi. " +
        `Mikroskopik laboratoriyada DNK ning ${dnaParts.length} ta tarkibiy qismini 3D shaklda ko‘rishingiz mumkin.`,
      microSpecimen: "dna",
    };
  }

  if (
    q.includes("hujayra") ||
    q.includes("mitoxondri") ||
    q.includes("yadro") ||
    q.includes("cell")
  ) {
    return {
      text:
        "Inson hujayrasi organizmning asosiy tuzilish birligidir. Yadro genetik axborotni (DNK) saqlab, hujayra faoliyatini boshqaradi. " +
        "Mitoxondriya hujayraviy nafas olish orqali ATF energiyasini ishlab chiqaradi ('energiya stansiyasi'). " +
        "Endoplazmatik to‘r va ribosomalar oqsil sintezlaydi, Golji apparati esa ularni saralab qadoqlaydi, lizosoma esa keraksiz qismlarni parchalaydi.",
      microSpecimen: "cell",
    };
  }

  if (q.includes("yurak") || q.includes("heart") || q.includes("qon aylanish")) {
    return {
      text:
        "Yurak — 4 kamerali (o‘ng va chap bo‘lmacha, o‘ng va chap qorincha) mushakli nasos organi. " +
        "O‘ng qorincha venoz qonni o‘pkaga (kichik qon aylanish doirasi) haydaydi, chap qorincha esa kislorodga boy arterial qonni aorta orqali butun tanaga yuboradi (katta qon aylanish doirasi). " +
        "Yurak klapanlari (mitral, uch tavaqali, aorta va o‘pka klapanlari) qonning orqaga qaytishiga yo‘l qo‘ymaydi.",
      organSlug: "heart",
    };
  }

  if (q.includes("miya") || q.includes("brain") || q.includes("nerv") || q.includes("asab")) {
    return {
      text:
        "Bosh miya markaziy asab tizimining oliy boshqaruv markazidir. Katta yarimsharlar po‘stlog‘i fikrlash, nutq, sezgi va ixtiyoriy harakatlarni boshqaradi. " +
        "Miyacha muvozanat va harakat aniqligini ta'minlaydi, miya ustuni esa nafas olish va yurak urishi kabi hayotiy jarayonlarni boshqaradi. " +
        "Signallar neyronlar va orqa miya orqali elektr impulslari ko‘rinishida soniyaning mingdan bir qismida uzatiladi.",
      organSlug: "brain",
    };
  }

  if (q.includes("o‘pka") || q.includes("opka") || q.includes("nafas") || q.includes("lung")) {
    return {
      text:
        "O‘pkalar nafas olish tizimining bosh organidir. Nafas olganda havo traxeya va bronxlar orqali millionlab alveolalarga yetib boradi. " +
        "Alveolalar devori va kapillyarlar o‘rtasida gaz almashinuvi kechadi: kislorod qonga o‘tadi, karbonat angidrid esa nafas chiqarishda tashqariga chiqariladi.",
      organSlug: "lungs",
    };
  }

  if (q.includes("buyrak") || q.includes("nefron") || q.includes("kidney") || q.includes("siydik")) {
    return {
      text:
        "Buyraklar kuniga taxminan 180 litr qon plazmasini filtrlaydi. Har bir buyrakda joylashgan millionlab nefronlar (glomerula va Boumen kapsulasi) keraksiz moddalarni ajratib, foydali moddalar va suvni qayta so‘radi hamda siydik hosil qiladi.",
      organSlug: "kidneys",
    };
  }

  if (q.includes("jigar") || q.includes("liver") || q.includes("o‘t")) {
    return {
      text:
        "Jigar organizmning eng yirik kimyoviy laboratoriyasi va bezidir. U qondagi zararli moddalarni zararsizlantiradi, yog‘larni hazm qilish uchun o‘t suyuqligi ishlab chiqaradi, glikogen zaxiralaydi hamda qon oqsillarini sintez qiladi.",
      organSlug: "liver",
    };
  }

  if (q.includes("oshqozon") || q.includes("hazm") || q.includes("ichak")) {
    return {
      text:
        "Ovqat hazm qilish tizimida oshqozon xlorid kislota va pepsin yordamida oqsillarni parchalaydi. So‘ngra ingichka ichakda o‘t va oshqozon osti bezi fermentlari ta'sirida oziq moddalar to‘liq parchalanib, vorsinkalar orqali qonga so‘riladi.",
      organSlug: "stomach",
    };
  }

  // Fallback: search matching organ or bone in live database
  const matchedOrgan = organs.find(
    (o) =>
      q.includes(o.nameUz.toLowerCase()) ||
      q.includes(o.nameLatin.toLowerCase()) ||
      q.includes(o.slug.toLowerCase()),
  );
  if (matchedOrgan) {
    return {
      text: `${matchedOrgan.nameUz} (${matchedOrgan.nameLatin}): ${matchedOrgan.howItWorksUz || matchedOrgan.locationUz} Asosiy vazifasi: ${matchedOrgan.functionUz}`,
      organSlug: matchedOrgan.slug,
    };
  }

  const matchedBone = bones.find(
    (b) =>
      q.includes(b.nameUz.toLowerCase()) ||
      b.nameLatin.toLowerCase().includes(q) ||
      q.includes(b.slug.toLowerCase()),
  );
  if (matchedBone) {
    return {
      text: `${matchedBone.nameUz} (${matchedBone.nameLatin}): ${matchedBone.locationUz}. Vazifasi: ${matchedBone.functionUz}`,
    };
  }

  return {
    text:
      "Savolingiz uchun rahmat! Men yurak, o‘pka, bosh miya, jigar, oshqozon, buyraklar, skelet, mushaklar, inson hujayrasi va DNK haqida batafsil tushuntira olaman hamda tegishli 3D modelni ajratib ko‘rsataman. Yuqoridagi tezkor savollardan birini tanlang yoki organ nomini yozing.",
  };
}

export function AiTutorModal({
  isOpen,
  onClose,
  lang = "uz",
  organs,
  bones,
  selectedOrgan,
  initialPrompt,
  onFocusOrgan,
  onOpenMicroSpecimen,
}: AiTutorModalProps) {
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Assalomu alaykum! Men AI Biologiya Ustozman. Istalgan organ, skelet, mushak, hujayra yoki DNK haqida savol bering — men ovozli tushuntiraman va 3D modelda ko‘rsataman.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voiceLoadingId, setVoiceLoadingId] = useState<string | null>(null);
  const [voiceName, setVoiceName] = useState<GeminiVoiceName>("Kore");
  const [listening, setListening] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});
  const lastInitialRef = useRef<string | null>(null);

  const stopSpeech = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setVoiceLoadingId(null);
  };

  const speakWithBrowserFallback = (id: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "ru" ? "ru-RU" : lang === "en" ? "en-US" : "uz-UZ";
    utter.rate = 0.98;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utter);
  };

  const speakText = async (id: string, text: string) => {
    stopInfoAudio();
    stopSpeech();
    const cacheKey = `${id}:${voiceName}`;
    try {
      let dataUrl = audioCacheRef.current[cacheKey];
      if (!dataUrl) {
        setVoiceLoadingId(id);
        const tts = await synthesizeAiSpeech(text, voiceName);
        dataUrl = `data:${tts.mimeType};base64,${tts.audioBase64}`;
        audioCacheRef.current[cacheKey] = dataUrl;
      }
      setVoiceLoadingId(null);
      const audio = new Audio(dataUrl);
      audioRef.current = audio;
      setSpeakingId(id);
      audio.onended = () => {
        setSpeakingId(null);
        audioRef.current = null;
      };
      audio.onerror = () => {
        audioRef.current = null;
        speakWithBrowserFallback(id, text);
      };
      await audio.play();
    } catch {
      setVoiceLoadingId(null);
      speakWithBrowserFallback(id, text);
    }
  };

  const sendQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;
    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    const history = messages.slice(-6).map((m) => ({
      role: (m.role === "user" ? "user" : "model") as "user" | "model",
      text: m.text,
    }));
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const geminiRes = await askAiTutor({
        question: trimmed,
        lang,
        selectedOrgan,
        history,
      });
      const botMsg: TutorMessage = {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: geminiRes.answer,
        organSlug: geminiRes.suggestedOrganSlug,
        microSpecimen: geminiRes.suggestedMicroSpecimen,
      };
      setMessages((prev) => [...prev, botMsg]);
      if (geminiRes.suggestedOrganSlug) {
        onFocusOrgan(geminiRes.suggestedOrganSlug);
      }
    } catch {
      const fallback = buildTutorReply(trimmed, organs, bones);
      const botMsg: TutorMessage = {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: fallback.text,
        organSlug: fallback.organSlug,
        microSpecimen: fallback.microSpecimen,
      };
      setMessages((prev) => [...prev, botMsg]);
      if (fallback.organSlug) {
        onFocusOrgan(fallback.organSlug);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (
      isOpen &&
      initialPrompt?.text &&
      lastInitialRef.current !== initialPrompt.text
    ) {
      lastInitialRef.current = initialPrompt.text;
      sendQuery(initialPrompt.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!isOpen) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleVoiceInput = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) return;
    const rec = new Recognition();
    rec.lang = "uz-UZ";
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) sendQuery(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  return (
    <div
      data-testid="ai-tutor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-purple-500/30 bg-[#081020] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-500/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-purple-400" />
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">
                AI Biologiya Ustoz (Ovozli & 3D)
              </h2>
              <p className="text-[11px] text-slate-400">
                {selectedOrgan
                  ? `Faol organ: ${selectedOrgan.nameUz}`
                  : "Savol bering — javobni ovozda eshiting va 3D modelda ko‘ring"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1 rounded-lg bg-slate-900/90 p-0.5 ring-1 ring-slate-700 sm:flex">
              {(["Kore", "Aoede", "Puck"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  data-testid={`ai-voice-${v}`}
                  onClick={() => setVoiceName(v)}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                    voiceName === v
                      ? "bg-purple-500/30 text-purple-100 ring-1 ring-purple-400/50"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="AI Ustozni yopish"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick Prompts */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800/80 bg-slate-900/50 px-4 py-2">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => sendQuery(qp)}
              className="shrink-0 rounded-full border border-purple-400/30 bg-purple-500/15 px-3 py-1 text-[11px] font-medium text-purple-200 hover:bg-purple-500/25"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto p-4"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col gap-1.5 ${
                m.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                  m.role === "user"
                    ? "bg-cyan-500/25 text-cyan-50 ring-1 ring-cyan-400/40"
                    : "bg-slate-900/90 text-slate-200 ring-1 ring-slate-700/80"
                }`}
              >
                {m.text}
              </div>

              {m.role === "assistant" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={`ai-speak-${m.id}`}
                    disabled={voiceLoadingId === m.id}
                    onClick={() =>
                      speakingId === m.id
                        ? stopSpeech()
                        : void speakText(m.id, m.text)
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-800/90 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-60"
                  >
                    {voiceLoadingId === m.id ? (
                      <>
                        <Volume2 className="h-3 w-3 animate-pulse text-purple-300" />
                        Gemini ovoz tayyorlamoqda...
                      </>
                    ) : speakingId === m.id ? (
                      <>
                        <VolumeX className="h-3 w-3 text-rose-400" />
                        To‘xtatish
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3 text-emerald-400" />
                        Ovozda eshitish (Gemini)
                      </>
                    )}
                  </button>

                  {m.organSlug && (
                    <button
                      type="button"
                      onClick={() => {
                        onFocusOrgan(m.organSlug!);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 ring-1 ring-cyan-400/40 hover:bg-cyan-500/30"
                    >
                      <Eye className="h-3 w-3" />
                      3D modelda ko‘rsat
                    </button>
                  )}

                  {m.microSpecimen && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenMicroSpecimen(m.microSpecimen!);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                    >
                      <Eye className="h-3 w-3" />
                      Mikroskopiyada ochish
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-start">
              <div className="rounded-2xl bg-slate-900/90 px-3.5 py-2 text-xs text-purple-200 ring-1 ring-purple-500/30">
                Gemini AI javob tayyorlamoqda...
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="flex items-center gap-2 border-t border-slate-800 bg-slate-900/70 p-3"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            aria-label="Ovozli savol berish"
            className={`rounded-xl p-2.5 transition ${
              listening
                ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50"
                : "bg-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            {listening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            data-testid="ai-tutor-input"
            placeholder="Masalan: Yurak qanday ishlaydi?"
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-purple-400 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            data-testid="ai-tutor-send"
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500/25 px-3.5 py-2 text-xs font-semibold text-purple-100 ring-1 ring-purple-400/50 hover:bg-purple-500/35 disabled:opacity-50 sm:text-sm"
          >
            <Send className="h-3.5 w-3.5" />
            Yuborish
          </button>
        </form>
      </div>
    </div>
  );
}
