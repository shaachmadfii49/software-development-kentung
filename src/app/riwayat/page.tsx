"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  FileWarning,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import {
  formatDateTimeID,
  formatRupiah,
  riskTone,
  statusLabel,
  statusTone,
} from "@/lib/format";
import type { CaseStatus, ScamCaseRecord } from "@/types/scam";

const STATUS_FILTERS: Array<{ key: CaseStatus | "all"; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "AWAITING_APPROVAL", label: "Menunggu izin" },
  { key: "NEEDS_CLARIFICATION", label: "Perlu klarifikasi" },
  { key: "DISPATCHED", label: "Terkirim" },
  { key: "CANCELLED", label: "Dibatalkan" },
];

export default function RiwayatPage() {
  const [cases, setCases] = useState<ScamCaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<CaseStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cases")
      .then((r) => r.json())
      .then((d: { cases?: ScamCaseRecord[]; error?: string }) => {
        if (d.error) throw new Error(d.error);
        setCases(d.cases ?? []);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Gagal memuat riwayat.")
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((item) => {
      if (filter !== "all" && item.status !== filter) return false;
      if (!q) return true;
      return (
        item.ticket_number.toLowerCase().includes(q) ||
        (item.extracted_data.bankName || "").toLowerCase().includes(q) ||
        (item.extracted_data.accountNumber || "").toLowerCase().includes(q) ||
        (item.victim_name || "").toLowerCase().includes(q)
      );
    });
  }, [cases, filter, query]);

  function copyTicket(id: string, ticket: string) {
    navigator.clipboard.writeText(ticket);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">
            Riwayat kasus
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Daftar laporan yang telah diproses beserta nomor tiket, status izin, dan dokumen PDF
          </p>
        </div>
        <Link
          href="/"
          className="btn-press inline-flex items-center gap-1.5 h-9 rounded-lg bg-signal hover:bg-signal-hover text-surface px-4 text-sm font-medium shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          Laporan baru
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map(({ key, label }) => {
            const count =
              key === "all"
                ? cases.length
                : cases.filter((c) => c.status === key).length;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`btn-press h-8 rounded-lg px-3 text-xs font-medium border tabular-nums ${
                  filter === key
                    ? "bg-ink text-surface border-ink"
                    : "bg-surface text-ink-secondary border-line hover:bg-raised hover:text-ink"
                }`}
              >
                {label}
                <span className="ml-1.5 opacity-65 font-mono">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative md:w-64">
          <Search
            className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tiket atau rekening"
            className="w-full h-9 rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
        </div>
      </div>

      {loading && (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Memuat riwayat kasus
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-signal-border bg-signal-soft p-4 text-sm text-signal">
          {error}
        </div>
      )}

      {!loading && !error && cases.length === 0 && (
        <div className="bg-surface border border-line rounded-2xl p-12 text-center space-y-3">
          <FileWarning
            className="h-8 w-8 text-ink-muted mx-auto"
            strokeWidth={1.5}
          />
          <h2 className="font-medium text-ink">Belum ada kasus tersimpan</h2>
          <p className="text-sm text-ink-secondary">
            Buat laporan baru atau jalankan skenario simulasi di halaman Darurat
          </p>
          <Link
            href="/"
            className="btn-press inline-flex items-center gap-1.5 h-9 rounded-lg bg-ink text-surface px-4 text-xs font-medium mt-1"
          >
            Buka halaman Darurat
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      )}

      {!loading && !error && cases.length > 0 && filtered.length === 0 && (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-ink-muted">
          Tidak ada kasus yang cocok dengan filter saat ini
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="divide-y divide-line border border-line rounded-2xl bg-surface overflow-hidden shadow-subtle">
          {filtered.map((item) => {
            const rt = riskTone(item.risk_assessment.level);
            return (
              <div
                key={item.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-canvas/60 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyTicket(item.id, item.ticket_number)}
                      className="btn-press inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink bg-raised border border-line px-2 py-0.5 rounded hover:border-ink tabular-nums"
                      title="Salin nomor tiket"
                    >
                      {item.ticket_number}
                      {copiedId === item.id ? (
                        <Check
                          className="h-3 w-3 text-positive"
                          strokeWidth={2}
                        />
                      ) : (
                        <Copy
                          className="h-3 w-3 text-ink-muted"
                          strokeWidth={1.5}
                        />
                      )}
                    </button>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded border ${statusTone(item.status)}`}
                    >
                      {statusLabel(item.status)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded tabular-nums ${rt.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${rt.dot}`} />
                      {item.risk_assessment.level.toLowerCase()} {item.risk_assessment.score}
                    </span>
                  </div>
                  <div className="font-medium text-ink text-sm tabular-nums">
                    {item.extracted_data.bankName || "Bank belum diketahui"}{" "}
                    <span className="font-mono text-ink-secondary">
                      {item.extracted_data.accountNumber || "(nomor belum lengkap)"}
                    </span>{" "}
                    · {formatRupiah(item.extracted_data.amount)}
                  </div>
                  <p className="text-xs text-ink-muted tabular-nums">
                    Pelapor: {item.victim_name || "-"} ·{" "}
                    {formatDateTimeID(item.created_at)} · {item.ai_provider}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`/api/cases/${item.id}/pdf`}
                    download={`Laporan-GoldenHour-${item.ticket_number}.pdf`}
                    className="btn-press inline-flex items-center gap-1.5 h-8 rounded-lg border border-line-strong bg-surface hover:bg-raised px-3 text-xs font-medium text-ink"
                  >
                    <Download
                      className="h-3.5 w-3.5 text-ink-muted"
                      strokeWidth={1.5}
                    />
                    PDF
                  </a>
                  <Link
                    href={`/?case=${item.id}`}
                    className="btn-press inline-flex items-center gap-1.5 h-8 rounded-lg bg-ink hover:bg-ink/90 px-3 text-xs font-medium text-surface"
                  >
                    Detail
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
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
