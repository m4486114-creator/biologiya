"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  LogIn,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  fetchAdminStats,
  fetchCurrentUser,
  getGoogleLoginUrl,
  type AdminStats,
  type AuthUser,
} from "@/lib/auth";

export default function AdminDashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const me = await fetchCurrentUser();
      if (!active) return;
      setUser(me);
      const res = await fetchAdminStats();
      if (!active) return;
      setStatusCode(res.status);
      setStats(res.data);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050a14] text-sm text-cyan-200">
        Admin ma’lumotlari tekshirilmoqda...
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#050a14] p-6 text-center text-slate-200">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-white">
          {statusCode === 403
            ? "Ruxsat rad etildi (403)"
            : "Administrator kirishi talab qilinadi (401)"}
        </h1>
        <p className="max-w-md text-xs leading-relaxed text-slate-400">
          {statusCode === 403
            ? `Sizning hisobingiz (${user?.email ?? ""}) administrator ro‘yxatida emas. Admin huquqlari faqat serverdagi ADMIN_EMAILS orqali beriladi.`
            : "Admin statistikalarini ko‘rish uchun administrator Google hisobi bilan tizimga kiring."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!user && (
            <a
              href={getGoogleLoginUrl("/admin")}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/40 hover:bg-cyan-500/30"
            >
              <LogIn className="h-4 w-4" />
              Google bilan kirish
            </a>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            3D Laboratoriyaga qaytish
          </Link>
        </div>
      </div>
    );
  }

  const maxDaily = Math.max(1, ...stats.dailyChart.map((d) => d.count));
  const maxWeekly = Math.max(1, ...stats.weeklyChart.map((w) => w.count));

  return (
    <div className="min-h-screen bg-[#050a14] p-4 text-slate-100 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cyan-500/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white sm:text-xl">
                BIOLOGIYA · Administrator Dashboard
              </h1>
              <p className="text-xs text-slate-400">
                Foydalanuvchilar statistikasi va faollik tahlili ({user?.email})
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-500/30 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            3D Laboratoriya
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {[
            { label: "Jami foydalanuvchilar", value: stats.totalUsers, icon: Users },
            { label: "Bugun qo‘shilgan", value: stats.registeredToday, icon: Calendar },
            { label: "Oxirgi 7 kun", value: stats.registeredLast7Days, icon: Activity },
            { label: "Oxirgi 30 kun", value: stats.registeredLast30Days, icon: Activity },
            { label: "Google orqali", value: stats.googleUsersCount, icon: ShieldCheck },
            { label: "Telefon orqali", value: stats.phoneUsersCount, icon: Phone },
            { label: "Tasdiqlangan (+998)", value: stats.verifiedPhonesCount, icon: CheckCircle2 },
            { label: "Faol (7 kun)", value: stats.activeLast7Days, icon: Users },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-2xl border border-cyan-500/20 bg-[#081224] p-4"
              >
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[11px] font-medium">{kpi.label}</span>
                  <Icon className="h-4 w-4 text-cyan-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  {kpi.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Daily & Weekly Charts */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-cyan-500/20 bg-[#081224] p-4">
            <h2 className="text-sm font-semibold text-cyan-200">
              Kunlik ro‘yxatdan o‘tish (oxirgi 7 kun)
            </h2>
            <div className="mt-4 flex h-36 items-end gap-2">
              {stats.dailyChart.map((d) => (
                <div
                  key={d.date}
                  className="flex flex-1 flex-col items-center gap-1"
                >
                  <span className="text-[10px] font-semibold text-cyan-300">
                    {d.count}
                  </span>
                  <div
                    className="w-full rounded-t-md bg-cyan-500/40 ring-1 ring-cyan-400/50"
                    style={{
                      height: `${Math.max(8, (d.count / maxDaily) * 96)}px`,
                    }}
                  />
                  <span className="text-[9px] text-slate-400">
                    {d.date.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-500/20 bg-[#081224] p-4">
            <h2 className="text-sm font-semibold text-cyan-200">
              Haftalik dinamika (oxirgi 4 hafta)
            </h2>
            <div className="mt-4 flex h-36 items-end gap-3">
              {stats.weeklyChart.map((w) => (
                <div
                  key={w.week}
                  className="flex flex-1 flex-col items-center gap-1"
                >
                  <span className="text-[10px] font-semibold text-emerald-300">
                    {w.count}
                  </span>
                  <div
                    className="w-full rounded-t-md bg-emerald-500/35 ring-1 ring-emerald-400/50"
                    style={{
                      height: `${Math.max(8, (w.count / maxWeekly) * 96)}px`,
                    }}
                  />
                  <span className="text-[10px] text-slate-400">{w.week}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Users Table (safe fields only — no tokens/secrets) */}
        <div className="overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#081224]">
          <div className="border-b border-cyan-500/15 px-4 py-3 text-sm font-semibold text-white">
            Foydalanuvchilar ro‘yxati ({stats.users.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/70 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Ism</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Telefon</th>
                  <th className="px-4 py-2.5">Usul</th>
                  <th className="px-4 py-2.5">Rol</th>
                  <th className="px-4 py-2.5">Kirishlar</th>
                  <th className="px-4 py-2.5">Ro‘yxatdan o‘tgan</th>
                  <th className="px-4 py-2.5">Oxirgi faollik</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {stats.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-900/40">
                    <td className="px-4 py-2.5 font-medium text-white">
                      {u.name}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {u.email || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {u.phone ? (
                        <span className="inline-flex items-center gap-1">
                          {u.phone}
                          {u.phoneVerified && (
                            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {(u.authProviders ?? [u.provider]).join(", ")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          u.role === "admin"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-cyan-500/15 text-cyan-300"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {u.loginCount}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {u.createdAt.slice(0, 10)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {u.lastLoginAt.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

