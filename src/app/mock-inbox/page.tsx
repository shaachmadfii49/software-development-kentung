"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  GlobeLock,
  HeartHandshake,
  Inbox,
  Landmark,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { formatDateTimeID } from "@/lib/format";
import type { DispatchChannel, DispatchLogRecord } from "@/types/scam";

const TABS: Array<{
  key: DispatchChannel | "all";
  label: string;
  icon: typeof Inbox;
}> = [
  { key: "all", label: "Semua", icon: Inbox },
  { key: "bank", label: "Bank", icon: Landmark },
  { key: "iasc", label: "IASC / OJK", icon: Building2 },
  { key: "komdigi", label: "Komdigi", icon: GlobeLock },
  { key: "telegram", label: "Telegram", icon: HeartHandshake },
];

export default function MockInboxPage() {
  const [tab, setTab] = useState<DispatchChannel | "all">("all");
  const [logs, setLogs] = useState<DispatchLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLogs = useCallback(async (selected: DispatchChannel | "all") => {
    setLoading(true);
    try {
      const url =
        selected === "all"
          ? "/api/mock/inbox"
          : `/api/mock/inbox?channel=${selected}`;
      const res = await fetch(url);
      const data = (await res.json()) as { logs?: DispatchLogRecord[] };
      setLogs(data.logs ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => void loadLogs(tab), [tab, loadLogs]);

  function copyRef(id: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 animate-enter">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">
            Inbox instansi &amp; log Telegram
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Lihat pengiriman ke endpoint simulasi bank, IASC/OJK, Komdigi, dan Telegram keluarga setelah pelapor menyetujui.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadLogs(tab)}
          className="btn-press inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface hover:bg-raised px-4 text-sm font-medium text-ink shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 text-ink-muted ${loading ? "animate-spin" : ""}`}
            strokeWidth={1.5}
          />
          Muat ulang
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Filter kanal pengiriman"
        className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0"
      >
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`btn-press -mb-px inline-flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors ${
              tab === key
                ? "border-ink text-ink"
                : "border-transparent text-ink-secondary hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.5} />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Memuat inbox pengiriman
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center space-y-2">
          <Inbox className="h-8 w-8 text-ink-muted mx-auto" strokeWidth={1.5} />
          <h2 className="font-medium text-ink">Inbox masih kosong</h2>
          <p className="text-sm text-ink-secondary">
            Laporan muncul di sini setelah pelapor menekan Setuju &amp; kirim laporan
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <article
              key={log.id}
              className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-subtle space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                <div className="min-w-0 space-y-1">
                  <div className="font-medium text-sm text-ink break-words">
                    {log.recipient_name}
                  </div>
                  <div className="text-xs font-mono text-ink-muted">
                    {log.delivery_mode === "telegram_live"
                      ? "Telegram live"
                      : log.delivery_mode === "telegram_simulated"
                        ? "Telegram simulasi"
                        : "Mock endpoint"}
                  </div>
                </div>
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-md border ${
                    log.status === "sent"
                      ? "bg-positive-soft text-positive border-positive-border"
                      : "bg-signal-soft text-signal border-signal-border"
                  }`}
                >
                  {log.status === "sent" ? "Terkirim" : "Gagal"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-ink-muted">
                <span className="font-medium px-2 py-1 rounded bg-raised border border-line text-ink tabular-nums">
                  {log.ticket_number}
                </span>
                <span className="break-all">Ref: {log.reference_number}</span>
                <button
                  type="button"
                  onClick={() => copyRef(log.id, log.reference_number)}
                  className="btn-press inline-flex h-11 w-11 items-center justify-center rounded hover:bg-raised text-ink-muted hover:text-ink"
                  title="Salin nomor referensi"
                  aria-label="Salin nomor referensi"
                >
                  {copiedId === log.id ? (
                    <Check className="h-4 w-4 text-positive" strokeWidth={2} />
                  ) : (
                    <Copy className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>

              <p className="text-sm text-ink-secondary leading-relaxed">
                {log.response_summary}
              </p>

              <div className="flex justify-end border-t border-line pt-3">
                <Link
                  href={`/?case=${log.case_id}`}
                  className="btn-press inline-flex h-11 items-center gap-1.5 px-3 text-sm font-medium text-ink hover:underline underline-offset-4"
                >
                  Buka kasus {log.ticket_number}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
