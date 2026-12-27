"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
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
  { key: "bank", label: "Bank (Mock)", icon: Landmark },
  { key: "iasc", label: "IASC / OJK (Mock)", icon: Building2 },
  { key: "komdigi", label: "Komdigi (Mock)", icon: GlobeLock },
  { key: "telegram", label: "Telegram Keluarga", icon: HeartHandshake },
];

export default function MockInboxPage() {
  const [tab, setTab] = useState<DispatchChannel | "all">("all");
  const [logs, setLogs] = useState<DispatchLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 flex items-center gap-2">
            <Inbox className="h-6 w-6 text-slate-700" />
            Inbox Instansi Tiruan &amp; Log Telegram
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Bukti nyata bahwa setelah kamu menekan <strong>SETUJU</strong>, laporan langsung mendarat di endpoint Bank, IASC/OJK, Komdigi, dan Telegram keluarga.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadLogs(tab)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Muat Ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors ${
              tab === key
                ? "bg-slate-950 text-white border-slate-950"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memuat inbox pengiriman...
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
          <Inbox className="h-10 w-10 text-slate-400 mx-auto" />
          <h2 className="font-bold text-slate-900">Inbox masih kosong</h2>
          <p className="text-sm text-slate-500">
            Laporan baru muncul di sini setelah pelapor menekan tombol{" "}
            <strong>SETUJU &amp; KIRIM SEKARANG</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <div
              key={log.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-soft space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-slate-900 text-white">
                    {log.ticket_number}
                  </span>
                  <span className="font-bold text-sm text-slate-900">
                    {log.recipient_name}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      log.delivery_mode === "telegram_live"
                        ? "bg-blue-600 text-white"
                        : log.delivery_mode === "telegram_simulated"
                          ? "bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    }`}
                  >
                    {log.delivery_mode === "telegram_live"
                      ? "Telegram Live"
                      : log.delivery_mode === "telegram_simulated"
                        ? "Telegram Simulasi"
                        : "Mock Endpoint"}
                  </span>
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  {formatDateTimeID(log.sent_at)}
                </span>
              </div>

              <div className="text-xs font-mono text-slate-600">
                Nomor Referensi: <strong className="text-slate-900">{log.reference_number}</strong> · Status:{" "}
                <strong className={log.status === "sent" ? "text-emerald-700" : "text-red-700"}>
                  {log.status.toUpperCase()}
                </strong>
              </div>

              <p className="text-sm text-slate-700">{log.response_summary}</p>

              <div className="flex justify-end">
                <Link
                  href={`/?case=${log.case_id}`}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Buka Kasus {log.ticket_number} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
