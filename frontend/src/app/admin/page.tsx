"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Eye,
  LogIn,
  Search,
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
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<
    "lastLoginAt" | "lastActiveAt" | "createdAt" | "loginCount"
  >("lastLoginAt");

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

  const filteredUsers = useMemo(() => {
    if (!stats) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = stats.users.filter((u) => {
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === "loginCount") return b.loginCount - a.loginCount;
      const va =
        sortBy === "lastActiveAt"
          ? (a.lastActiveAt ?? a.lastLoginAt)
          : sortBy === "createdAt"
            ? a.createdAt
            : a.lastLoginAt;
      const vb =
        sortBy === "lastActiveAt"
          ? (b.lastActiveAt ?? b.lastLoginAt)
          : sortBy === "createdAt"
            ? b.createdAt
            : b.lastLoginAt;
      return new Date(vb).getTime() - new Date(va).getTime();
    });
  }, [stats, searchQuery, sortBy]);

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
            { label: "Bugun kirgan", value: stats.loggedInToday ?? stats.registeredToday, icon: Calendar },
            { label: "Oxirgi 7 kun", value: stats.loggedInLast7Days ?? stats.registeredLast7Days, icon: Activity },
            { label: "Oxirgi 30 kun", value: stats.loggedInLast30Days ?? stats.registeredLast30Days, icon: Activity },
            { label: "Hozir faol", value: stats.activeNowCount ?? 0, icon: Users },
            { label: "Google orqali", value: stats.googleUsersCount, icon: ShieldCheck },
            { label: "Faol (7 kun)", value: stats.activeLast7Days, icon: Users },
            { label: "Anonim tashriflar", value: stats.anonymousVisitsTotal ?? 0, icon: Eye },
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/15 px-4 py-3">
            <span className="text-sm font-semibold text-white">
              Google foydalanuvchilari ({filteredUsers.length})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  data-testid="admin-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ism yoki email qidirish..."
                  className="rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <select
                aria-label="Saralash"
                data-testid="admin-sort-select"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as
                      | "lastLoginAt"
                      | "lastActiveAt"
                      | "createdAt"
                      | "loginCount",
                  )
                }
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
              >
                <option value="lastLoginAt">Saralash: Oxirgi kirgan</option>
                <option value="lastActiveAt">Saralash: Oxirgi faollik</option>
                <option value="createdAt">Saralash: Ro‘yxatdan o‘tgan</option>
                <option value="loginCount">Saralash: Kirishlar soni</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/70 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Foydalanuvchi</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Rol</th>
                  <th className="px-4 py-2.5">Kirishlar</th>
                  <th className="px-4 py-2.5">Ro‘yxatdan o‘tgan</th>
                  <th className="px-4 py-2.5">Oxirgi kirgan</th>
                  <th className="px-4 py-2.5">Oxirgi faollik</th>
                  <th className="px-4 py-2.5">Holat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredUsers.map((u) => {
                  const lastActive = u.lastActiveAt ?? u.lastLoginAt;
                  return (
                    <tr key={u.id} className="hover:bg-slate-900/40">
                      <td className="px-4 py-2.5 font-medium text-white">
                        <div className="flex items-center gap-2">
                          {u.picture ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={u.picture}
                              alt={u.name}
                              className="h-6 w-6 rounded-full object-cover ring-1 ring-cyan-400/40"
                            />
                          ) : (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-500/20 text-[10px] font-bold text-cyan-200">
                              {u.name.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <span>{u.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">
                        {u.email || "—"}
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
                        {u.createdAt.slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {u.lastLoginAt.slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {lastActive.slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            u.isActive
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {u.isActive ? "Faol" : "Faol emas"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

