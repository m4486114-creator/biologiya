"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import type { Organ } from "@/types/anatomy";

export type QuizMode = "find_3d" | "function_quiz" | "timed";

interface QuizQuestion {
  id: string;
  mode: "find_3d" | "function_quiz";
  promptUz: string;
  hintUz: string;
  options: string[];
  correctIndex: number;
  explanationUz: string;
  organSlug?: string;
}

const QUIZ_BANK: QuizQuestion[] = [
  {
    id: "q-heart",
    mode: "find_3d",
    promptUz: "Qaysi organ qonni arteriyalar orqali butun tanaga haydaydigan markaziy nasos vazifasini bajaradi?",
    hintUz: "Ko‘krak qafasining chapga moyil markazida joylashgan.",
    options: ["Yurak", "O‘pka", "Jigar", "Taloq"],
    correctIndex: 0,
    explanationUz: "Yurak 4 ta kameradan (2 bo‘lmacha, 2 qorincha) iborat bo‘lib, katta va kichik qon aylanish doiralarini harakatga keltiradi.",
    organSlug: "heart",
  },
  {
    id: "q-lungs",
    mode: "find_3d",
    promptUz: "Alveolalar orqali qonga kislorod o‘tkazib, karbonat angidridni chiqaradigan juft organ qaysi?",
    hintUz: "Ko‘krak qafasida yurakning ikki yonida joylashgan.",
    options: ["Buyraklar", "O‘pka", "Oshqozon", "Qalqonsimon bez"],
    correctIndex: 1,
    explanationUz: "O‘pkalar nafas olish tizimining asosiy organi bo‘lib, millionlab alveolalarda gaz almashinuvini amalga oshiradi.",
    organSlug: "lungs",
  },
  {
    id: "q-brain",
    mode: "find_3d",
    promptUz: "Markaziy asab tizimining boshqaruv markazi: fikrlash, harakat, sezgi va xotirani boshqaruvchi organ qaysi?",
    hintUz: "Kalla suyagi bo‘shlig‘i ichida joylashgan.",
    options: ["Bosh miya", "Orqa miya", "Timus", "Oshqozon osti bezi"],
    correctIndex: 0,
    explanationUz: "Bosh miya katta yarimsharlar, miyacha va miya ustunidan iborat bo‘lib, barcha ixtiyoriy va ixtiyorsiz jarayonlarni boshqaradi.",
    organSlug: "brain",
  },
  {
    id: "q-liver",
    mode: "find_3d",
    promptUz: "Qonni zaharli moddalardan tozalaydigan, o‘t suyuqligi ishlab chiqaradigan eng yirik ichki bez qaysi?",
    hintUz: "Diafragma ostida, qorin bo‘shlig‘ining o‘ng yuqori qismida joylashgan.",
    options: ["Taloq", "Oshqozon", "Jigar", "Buyrak"],
    correctIndex: 2,
    explanationUz: "Jigar detoksikatsiya, glikogen zaxiralash, oqsil sintezi va yog‘larni parchalash uchun o‘t ishlab chiqarish vazifalarini bajaradi.",
    organSlug: "liver",
  },
  {
    id: "q-kidneys",
    mode: "find_3d",
    promptUz: "Nefronlar yordamida qonni filtrlab, siydik hosil qiluvchi loviyasimon juft organ qaysi?",
    hintUz: "Bel sohasida umurtqa pog‘onasining ikki yonida joylashgan.",
    options: ["Siydik pufagi", "Buyraklar", "Jigar", "Yo‘g‘on ichak"],
    correctIndex: 1,
    explanationUz: "Har bir buyrakda qariyb 1 million nefron mavjud bo‘lib, ular qon plazmasini filtrlaydi va suv-tuz muvozanatini saqlaydi.",
    organSlug: "kidneys",
  },
  {
    id: "q-stomach",
    mode: "function_quiz",
    promptUz: "Oshqozon shirasidagi xlorid kislota va pepsin fermenti nima vazifani bajaradi?",
    hintUz: "Ovqat hazm qilishning kimyoviy bosqichi.",
    options: [
      "Oqsillarni parchalaydi va bakteriyalarni zararsizlantiradi",
      "Kislorodni gemoglobinga biriktiradi",
      "Insulin gormonini ishlab chiqaradi",
      "Nerv impulslarini tezlashtiradi",
    ],
    correctIndex: 0,
    explanationUz: "Oshqozonda xlorid kislota mikroblarni o‘ldiradi va pepsinogen fermentini faol pepsinga aylantirib oqsillarni parchalaydi.",
    organSlug: "stomach",
  },
  {
    id: "q-mito",
    mode: "function_quiz",
    promptUz: "Hujayraning qaysi organoidi 'energiya stansiyasi' bo‘lib ATF molekulalarini sintez qiladi?",
    hintUz: "Ichki qavatlari kristalar deb ataladi.",
    options: ["Golji apparati", "Lizosoma", "Mitoxondriya", "Sentrosoma"],
    correctIndex: 2,
    explanationUz: "Mitoxondriya hujayraviy nafas olish jarayonida glyukoza va kisloroddan foydalanib ATF energiyasini ishlab chiqaradi.",
  },
  {
    id: "q-dna",
    mode: "function_quiz",
    promptUz: "DNK qo‘sh spiralida Adenin (A) azotli asosi doimo qaysi asos bilan juftlashadi?",
    hintUz: "Chargaff qoidasini eslang (A–?, G–C).",
    options: ["Guanin (G)", "Sitozin (C)", "Timin (T)", "Uratsil (U)"],
    correctIndex: 2,
    explanationUz: "DNK tarkibida Adenin (A) Timin (T) bilan 2 ta vodorod bog‘i, Guanin (G) esa Sitozin (C) bilan 3 ta vodorod bog‘i orqali juftlashadi.",
  },
  {
    id: "q-small-int",
    mode: "function_quiz",
    promptUz: "Hazm bo‘lgan oziq moddalar qon va limfaga asosan qayerda so‘riladi?",
    hintUz: "Ichki devorida millionlab vorsinkalar mavjud.",
    options: [
      "Qizilo‘ngachda",
      "Ingichka ichakda",
      "Siydik pufagida",
      "Taloqda",
    ],
    correctIndex: 1,
    explanationUz: "Ingichka ichak vorsinkalari so‘rish yuzasini keskin oshirib, aminokislotalar, glyukoza va yog‘ kislotalarini qon va limfaga o‘tkazadi.",
    organSlug: "small-intestine",
  },
  {
    id: "q-pancreas",
    mode: "function_quiz",
    promptUz: "Qondagi qand miqdorini pasaytiruvchi insulin gormonini qaysi organ ishlab chiqaradi?",
    hintUz: "Ham hazm fermentlari, ham gormonlar ishlab chiqaruvchi aralash bez.",
    options: ["Taloq", "Oshqozon osti bezi", "Buyrak", "Timus"],
    correctIndex: 1,
    explanationUz: "Oshqozon osti bezining Langergans orolchalaridagi beta-hujayralar insulin, alfa-hujayralar esa glukagon gormonini ishlab chiqaradi.",
    organSlug: "pancreas",
  },
];

interface BiologyQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  organs: Organ[];
  onHighlightOrgan: (organSlug: string) => void;
  onAskAiTutor: (questionText: string, organSlug?: string) => void;
}

export function BiologyQuizModal({
  isOpen,
  onClose,
  onHighlightOrgan,
  onAskAiTutor,
}: BiologyQuizModalProps) {
  const [mode, setMode] = useState<QuizMode>("find_3d");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(() => {
    if (mode === "timed") return QUIZ_BANK;
    return QUIZ_BANK.filter((q) => q.mode === mode);
  }, [mode]);

  const currentQuestion = questions[currentIdx] ?? questions[0];

  useEffect(() => {
    if (!isOpen || mode !== "timed" || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, mode, finished]);

  if (!isOpen) return null;

  const resetQuiz = (nextMode: QuizMode = mode) => {
    setMode(nextMode);
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setAnsweredCount(0);
    setStreak(0);
    setTimeLeft(60);
    setFinished(false);
  };

  const handleAnswer = (idx: number) => {
    if (selectedOption !== null || finished) return;
    setSelectedOption(idx);
    setAnsweredCount((c) => c + 1);
    const isCorrect = idx === currentQuestion.correctIndex;
    if (isCorrect) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
    if (currentQuestion.organSlug) {
      onHighlightOrgan(currentQuestion.organSlug);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSelectedOption(null);
  };

  const accuracy =
    answeredCount > 0 ? Math.round((score / answeredCount) * 100) : 0;

  return (
    <div
      data-testid="biology-quiz-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#081020] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">
                3D Biologiya Viktorinasi
              </h2>
              <p className="text-[11px] text-slate-400">
                Anatomiya, organlar, hujayra va DNK bilimlaringizni sinang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Viktorinani yopish"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher & Stats */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/50 px-4 py-2.5">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ["find_3d", "3D Modeldan topish"],
                ["function_quiz", "Vazifa testi"],
                ["timed", "Vaqtli blits (60s)"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                data-testid={`quiz-mode-${m}`}
                onClick={() => resetQuiz(m)}
                className={`rounded-lg px-2.5 py-1.5 font-medium transition ${
                  mode === m
                    ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                    : "bg-slate-800 text-slate-300 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            {mode === "timed" && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-1 font-semibold text-amber-200">
                <Clock className="h-3.5 w-3.5" />
                {timeLeft}s
              </span>
            )}
            <span
              data-testid="quiz-score-badge"
              className="rounded-lg bg-emerald-500/15 px-2 py-1 font-semibold text-emerald-200"
            >
              Ball: {score}/{answeredCount} ({accuracy}%)
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {finished ? (
            <div className="space-y-4 py-6 text-center">
              <Award className="mx-auto h-12 w-12 text-amber-400" />
              <h3 className="text-xl font-bold text-white">
                Viktorina yakunlandi!
              </h3>
              <p className="text-sm text-slate-300">
                To‘g‘ri javoblar:{" "}
                <strong className="text-emerald-300">
                  {score} / {answeredCount}
                </strong>{" "}
                — O‘zlashtirish:{" "}
                <strong className="text-cyan-300">{accuracy}%</strong>
              </p>
              <button
                type="button"
                onClick={() => resetQuiz(mode)}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/25 px-4 py-2 text-sm font-semibold text-cyan-100 ring-1 ring-cyan-400/50 hover:bg-cyan-500/35"
              >
                <RotateCcw className="h-4 w-4" />
                Qayta boshlash
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  Savol {currentIdx + 1} / {questions.length}
                </span>
                {streak >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                    <Sparkles className="h-3 w-3" /> {streak} ketma-ket to‘g‘ri!
                  </span>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-sm font-semibold leading-relaxed text-white sm:text-base">
                  {currentQuestion.promptUz}
                </p>
                <p className="mt-1.5 text-xs text-cyan-300/80">
                  Maslahat: {currentQuestion.hintUz}
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {currentQuestion.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isChosen = idx === selectedOption;
                  let btnStyle =
                    "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-400/50 hover:bg-slate-800";
                  if (answered) {
                    if (isCorrect) {
                      btnStyle =
                        "border-emerald-400/70 bg-emerald-500/20 text-emerald-100";
                    } else if (isChosen) {
                      btnStyle =
                        "border-rose-400/70 bg-rose-500/20 text-rose-100";
                    } else {
                      btnStyle =
                        "border-slate-800 bg-slate-900/40 text-slate-500";
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      data-testid={`quiz-option-${idx}`}
                      disabled={answered}
                      onClick={() => handleAnswer(idx)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs font-medium transition sm:text-sm ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {answered && isChosen && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="space-y-3 rounded-xl border border-cyan-500/25 bg-cyan-950/25 p-3.5">
                  <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {currentQuestion.explanationUz}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      {currentQuestion.organSlug && (
                        <button
                          type="button"
                          onClick={() => {
                            onHighlightOrgan(currentQuestion.organSlug!);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/40 hover:bg-cyan-500/30"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          3D modelda ko‘rish
                        </button>
                      )}
                      {selectedOption !== currentQuestion.correctIndex && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskAiTutor(
                              currentQuestion.promptUz,
                              currentQuestion.organSlug,
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500/20 px-3 py-1.5 text-xs font-semibold text-purple-200 ring-1 ring-purple-400/40 hover:bg-purple-500/30"
                        >
                          <BrainCircuit className="h-3.5 w-3.5" />
                          AI Ustoz bilan tahlil
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      data-testid="quiz-next-btn"
                      onClick={handleNext}
                      className="rounded-lg bg-emerald-500/25 px-4 py-1.5 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/50 hover:bg-emerald-500/35"
                    >
                      {currentIdx + 1 >= questions.length
                        ? "Natijani ko‘rish"
                        : "Keyingi savol"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
