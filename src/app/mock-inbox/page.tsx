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

  useEffect(() => {
    loadLogs(tab);
  }, [tab, loadLogs]);

  function copyRef(id: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">
            Inbox instansi &amp; log Telegram
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Catatan pengiriman yang mendarat di endpoint simulasi bank, IASC/OJK, Komdigi, dan Telegram keluarga setelah disetujui pelapor
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadLogs(tab)}
          className="btn-press inline-flex items-center gap-1.5 h-9 rounded-lg border border-line-strong bg-surface hover:bg-raised px-3.5 text-xs font-medium text-ink shrink-0 self-start sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-ink-muted ${loading ? "animate-spin" : ""}`}
            strokeWidth={1.5}
          />
          Muat ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`btn-press inline-flex items-center gap-1.5 h-9 rounded-lg px-3.5 text-xs font-medium border ${
              tab === key
                ? "bg-ink text-surface border-ink"
                : "bg-surface text-ink-secondary border-line hover:bg-raised hover:text-ink"
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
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
        <div className="bg-surface border border-line rounded-2xl p-12 text-center space-y-2">
          <Inbox className="h-8 w-8 text-ink-muted mx-auto" strokeWidth={1.5} />
          <h2 className="font-medium text-ink">Inbox masih kosong</h2>
          <p className="text-sm text-ink-secondary">
            Laporan muncul di sini setelah pelapor menekan Setuju &amp; kirim laporan
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line border border-line rounded-2xl bg-surface overflow-hidden shadow-subtle">
          {logs.map((log) => (
            <article
              key={log.id}
              className="p-5 space-y-2.5 hover:bg-canvas/60 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-raised border border-line text-ink tabular-nums">
                    {log.ticket_number}
                  </span>
                  <span className="font-medium text-sm text-ink">
                    {log.recipient_name}
                  </span>
                  <span className="text-xs font-mono text-ink-muted">
                    {log.delivery_mode === "telegram_live"
                      ? "Telegram live"
                      : log.delivery_mode === "telegram_simulated"
                        ? "Telegram simulasi"
                        : "Mock endpoint"}
                  </span>
                </div>
                <span className="text-xs text-ink-muted font-mono tabular-nums">
                  {formatDateTimeID(log.sent_at)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-ink-muted">
                <span>Ref: {log.reference_number}</span>
                <button
                  type="button"
                  onClick={() => copyRef(log.id, log.reference_number)}
                  className="btn-press rounded p-0.5 hover:bg-raised text-ink-muted hover:text-ink"
                  title="Salin nomor referensi"
                >
                  {copiedId === log.id ? (
                    <Check
                      className="h-3 w-3 text-positive"
                      strokeWidth={2}
                    />
                  ) : (
                    <Copy className="h-3 w-3" strokeWidth={1.5} />
                  )}
                </button>
                <span>·</span>
                <span
                  className={
                    log.status === "sent" ? "text-positive" : "text-signal"
                  }
                >
                  {log.status === "sent" ? "Terkirim" : "Gagal"}
                </span>
              </div>

              <p className="text-sm text-ink-secondary leading-relaxed">
                {log.response_summary}
              </p>

              <div className="flex justify-end pt-1">
                <Link
                  href={`/?case=${log.case_id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline underline-offset-4"
                >
                  Buka kasus {log.ticket_number}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
