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
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

  async function removeCase(item: ScamCaseRecord) {
    if (!window.confirm(`Hapus kasus ${item.ticket_number} secara permanen? Data tidak bisa dikembalikan.`)) return;
    setDeletingId(item.id);
    try {
      const res = await fetch(`/api/cases/${item.id}`, { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menghapus kasus.");
      setCases((prev) => prev.filter((c) => c.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus kasus.");
    } finally {
      setDeletingId(null);
    }
  }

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
    <div className="mx-auto w-full max-w-3xl space-y-5 animate-enter">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">
              Riwayat kasus
            </h1>
            <p className="text-sm text-ink-secondary mt-1">
              Lihat laporan yang sudah diproses, nomor tiket, dan status izin.
            </p>
          </div>
          <Link
            href="/"
            className="btn-press inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-signal hover:bg-signal-hover text-surface px-4 text-sm font-medium shrink-0"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            Buat laporan baru
          </Link>
        </div>

        <div className="relative">
          <Search
            className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor tiket atau rekening"
            className="w-full h-11 rounded-xl border border-line-strong bg-surface pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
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
                aria-pressed={filter === key}
                className={`btn-press inline-flex h-11 items-center rounded-full px-4 text-xs font-medium border tabular-nums sm:h-9 ${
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
        <div className="bg-surface border border-line rounded-2xl p-10 text-center space-y-3">
          <FileWarning
            className="h-8 w-8 text-ink-muted mx-auto"
            strokeWidth={1.5}
          />
          <h2 className="font-medium text-ink">Belum ada kasus tersimpan</h2>
          <p className="text-sm text-ink-secondary">
            Buat laporan baru atau jalankan simulasi di halaman Darurat
          </p>
          <Link
            href="/"
            className="btn-press inline-flex h-11 items-center gap-1.5 rounded-lg bg-ink text-surface px-4 text-sm font-medium"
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
        <div className="space-y-3">
          {filtered.map((item) => {
            const rt = riskTone(item.risk_assessment.level);
            return (
              <article
                key={item.id}
                className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-subtle space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => copyTicket(item.id, item.ticket_number)}
                    className="btn-press inline-flex h-11 items-center gap-1.5 font-mono text-xs font-medium text-ink bg-raised border border-line px-3 rounded-lg hover:border-ink tabular-nums"
                    title="Salin nomor tiket"
                  >
                    {item.ticket_number}
                    {copiedId === item.id ? (
                      <Check
                        className="h-3.5 w-3.5 text-positive"
                        strokeWidth={2}
                      />
                    ) : (
                      <Copy
                        className="h-3.5 w-3.5 text-ink-muted"
                        strokeWidth={1.5}
                      />
                    )}
                  </button>
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-md border ${statusTone(item.status)}`}
                  >
                    {statusLabel(item.status)}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="font-medium text-ink text-sm tabular-nums break-words">
                    {item.extracted_data.bankName || "Bank belum diketahui"}{" "}
                    <span className="font-mono text-ink-secondary">
                      {item.extracted_data.accountNumber || "(nomor belum lengkap)"}
                    </span>{" "}
                    · {formatRupiah(item.extracted_data.amount)}
                  </div>
                  <p className="text-xs text-ink-muted tabular-nums">
                    Pelapor: {item.victim_name || "-"} · {formatDateTimeID(item.created_at)}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded tabular-nums ${rt.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${rt.dot}`} />
                    {item.risk_assessment.level.toLowerCase()} {item.risk_assessment.score}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-line">
                  <a
                    href={`/api/cases/${item.id}/pdf`}
                    download={`Laporan-GoldenHour-${item.ticket_number}.pdf`}
                    className="btn-press inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface hover:bg-raised px-3 text-sm font-medium text-ink"
                  >
                    <Download
                      className="h-4 w-4 text-ink-muted"
                      strokeWidth={1.5}
                    />
                    Unduh PDF
                  </a>
                  <Link
                    href={`/?case=${item.id}`}
                    className="btn-press inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-ink hover:bg-ink/90 px-3 text-sm font-medium text-surface"
                  >
                    Detail
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Link>
                </div>
                {item.status === "CANCELLED" && (
                  <button
                    type="button"
                    onClick={() => removeCase(item)}
                    disabled={deletingId === item.id}
                    className="btn-press mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg border border-signal-border text-sm font-medium text-signal hover:bg-signal-soft disabled:opacity-50"
                  >
                    {deletingId === item.id ? "Menghapus..." : "Hapus permanen"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
