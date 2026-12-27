"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Download, FileWarning, History, Loader2 } from "lucide-react";
import {
  formatDateTimeID,
  formatRupiah,
  riskTone,
  statusLabel,
  statusTone,
} from "@/lib/format";
import type { ScamCaseRecord } from "@/types/scam";

export default function RiwayatPage() {
  const [cases, setCases] = useState<ScamCaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cases")
      .then((r) => r.json())
      .then((d: { cases?: ScamCaseRecord[]; error?: string }) => {
        if (d.error) throw new Error(d.error);
        setCases(d.cases ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 flex items-center gap-2">
            <History className="h-6 w-6 text-slate-700" />
            Riwayat Kasus &amp; Nomor Tiket
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Daftar semua laporan darurat yang pernah diproses, lengkap dengan status izin dan file PDF.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-semibold shrink-0"
        >
          + Laporan Darurat Baru
        </Link>
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memuat riwayat kasus...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && cases.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <FileWarning className="h-10 w-10 text-slate-400 mx-auto" />
          <h2 className="font-bold text-slate-900">Belum ada kasus tersimpan</h2>
          <p className="text-sm text-slate-500">
            Coba buat laporan darurat atau klik skenario demo di halaman utama.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-semibold"
          >
            Buka Halaman Darurat <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {!loading && cases.length > 0 && (
        <div className="grid grid-cols-1 gap-4">
          {cases.map((item) => {
            const rt = riskTone(item.risk_assessment.level);
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-950 bg-slate-100 px-2.5 py-0.5 rounded-md">
                      {item.ticket_number}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusTone(item.status)}`}
                    >
                      {statusLabel(item.status)}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${rt.badge}`}>
                      {item.risk_assessment.level} ({item.risk_assessment.score})
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 text-sm">
                    {item.extracted_data.bankName || "Bank?"}{" "}
                    <span className="font-mono">
                      {item.extracted_data.accountNumber || "(No. rek belum lengkap)"}
                    </span>{" "}
                    — {formatRupiah(item.extracted_data.amount)}
                  </div>
                  <p className="text-xs text-slate-500">
                    Pelapor: {item.victim_name || "-"} · Dibuat {formatDateTimeID(item.created_at)} · AI: {item.ai_provider}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`/api/cases/${item.id}/pdf`}
                    download={`Laporan-GoldenHour-${item.ticket_number}.pdf`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </a>
                  <Link
                    href={`/?case=${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    Buka Detail
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
