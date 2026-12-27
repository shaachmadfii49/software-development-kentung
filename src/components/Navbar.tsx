"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ShieldAlert, History, Database, Inbox, Radio } from "lucide-react";
import type { SystemHealthStatus } from "@/types/scam";

const NAV_ITEMS = [
  { href: "/", label: "Darurat", icon: ShieldAlert },
  { href: "/riwayat", label: "Riwayat", icon: History },
  { href: "/daftar-penipu", label: "Buku Penipu", icon: Database },
  { href: "/mock-inbox", label: "Inbox Instansi", icon: Inbox },
];

export function Navbar() {
  const pathname = usePathname();
  const [health, setHealth] = useState<SystemHealthStatus | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: SystemHealthStatus) => setHealth(d))
      .catch(() => undefined);
  }, []);

  const isLiveAi = Boolean(health?.geminiConfigured || health?.groqConfigured);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white shadow-sm">
            <ShieldAlert className="h-5 w-5 text-red-400" />
          </span>
          <div className="leading-tight">
            <div className="font-bold text-slate-950 tracking-tight text-[15px]">
              Golden Hour
            </div>
            <div className="text-[11px] font-medium text-slate-500 hidden sm:block">
              Agen Tanggap Darurat Penipuan
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          className="hidden md:flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 shrink-0"
          title={
            health
              ? `AI: ${health.activeAiLabel}\nDB: ${health.storageLabel}\nTelegram: ${health.telegramLabel}`
              : "Memeriksa status integrasi..."
          }
        >
          <Radio
            className={`h-3 w-3 ${isLiveAi ? "text-emerald-600" : "text-amber-500"}`}
          />
          <span>
            {health
              ? isLiveAi
                ? health.geminiConfigured
                  ? "Gemini Aktif"
                  : "Groq Aktif"
                : "Mode Demo Lokal"
              : "Memuat..."}
          </span>
        </div>
      </div>
    </header>
  );
}
