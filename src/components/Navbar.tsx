"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ShieldAlert, History, Database, Inbox } from "lucide-react";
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
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 btn-press rounded-lg">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-surface">
            <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <span className="font-medium text-ink tracking-tight text-base leading-none">
            Golden Hour
          </span>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Navigasi utama">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`btn-press flex items-center gap-2 h-9 px-3 rounded-lg text-sm whitespace-nowrap ${
                  active
                    ? "bg-raised text-ink font-medium"
                    : "text-ink-secondary hover:bg-raised/70 hover:text-ink font-normal"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? "text-ink" : "text-ink-muted"}`}
                  strokeWidth={1.5}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          className="hidden md:flex items-center gap-2 text-xs text-ink-muted shrink-0 font-mono"
          title={
            health
              ? `AI: ${health.activeAiLabel}\nDB: ${health.storageLabel}\nTelegram: ${health.telegramLabel}`
              : "Memeriksa status integrasi"
          }
        >
          <span
            className={`h-2 w-2 rounded-full ${
              health
                ? isLiveAi
                  ? "bg-positive"
                  : "bg-caution"
                : "bg-line-strong"
            }`}
          />
          <span>
            {health
              ? isLiveAi
                ? health.geminiConfigured
                  ? "Gemini aktif"
                  : "Groq aktif"
                : "Mode demo lokal"
              : "Memuat"}
          </span>
        </div>
      </div>
    </header>
  );
}
