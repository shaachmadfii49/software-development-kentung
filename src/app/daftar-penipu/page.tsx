"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Globe,
  Landmark,
  Loader2,
  Phone,
  Plus,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import type { ScamRegistryRecord } from "@/types/scam";

const TYPE_META = {
  bank_account: { label: "Rekening bank", icon: Landmark },
  ewallet: { label: "E-wallet", icon: Wallet },
  phone: { label: "Nomor HP/WA", icon: Phone },
  url: { label: "Tautan phishing", icon: Globe },
} satisfies Record<ScamRegistryRecord["entity_type"], { label: string; icon: typeof Landmark }>;

const TYPE_FILTERS: Array<{
  key: ScamRegistryRecord["entity_type"] | "all";
  label: string;
}> = [
  { key: "all", label: "Semua" },
  { key: "bank_account", label: "Rekening bank" },
  { key: "ewallet", label: "E-wallet" },
  { key: "phone", label: "Nomor HP/WA" },
  { key: "url", label: "Tautan phishing" },
];

const SAVED_MESSAGE = "Catatan berhasil ditambahkan ke database.";

export default function DaftarPenipuPage() {
  const [records, setRecords] = useState<ScamRegistryRecord[]>([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<
    ScamRegistryRecord["entity_type"] | "all"
  >("all");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [entityType, setEntityType] =
    useState<ScamRegistryRecord["entity_type"]>("bank_account");
  const [identifier, setIdentifier] = useState("");
  const [bankName, setBankName] = useState("");
  const [aliasName, setAliasName] = useState("");
  const [category, setCategory] = useState("Penipuan Online");
  const [lossAmount, setLossAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageIsError, setMessageIsError] = useState(false);

  const loadRecords = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const url = q.trim()
        ? `/api/registry?q=${encodeURIComponent(q.trim())}`
        : "/api/registry";
      const res = await fetch(url);
      const data = (await res.json()) as { records?: ScamRegistryRecord[] };
      setRecords(data.records ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadRecords(query), 200);
    return () => clearTimeout(timer);
  }, [query, loadRecords]);

  const filtered =
    typeFilter === "all"
      ? records
      : records.filter((r) => r.entity_type === typeFilter);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setMessageIsError(false);
    try {
      const res = await fetch("/api/registry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity_type: entityType,
          identifier,
          bank_name: bankName || null,
          alias_name: aliasName || null,
          category,
          loss_amount: lossAmount ? Number(lossAmount) : 0,
          notes: notes || null,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || "Gagal menyimpan.");
      }
      setIdentifier("");
      setBankName("");
      setAliasName("");
      setLossAmount("");
      setNotes("");
      setShowAdd(false);
      setMessage(SAVED_MESSAGE);
      await loadRecords(query);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Terjadi kesalahan.");
      setMessageIsError(true);
    } finally {
      setSaving(false);
    }
  }

  function copyId(id: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  const inputClass =
    "w-full h-11 rounded-lg border border-line-strong bg-surface px-3 text-base sm:text-sm text-ink placeholder:text-ink-muted/70 focus:border-ink focus:outline-none";
  const labelClass = "block text-sm font-medium text-ink-secondary";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 animate-enter">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">
            Buku Catatan Penipu
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Cocokkan rekening, e-wallet, nomor HP, dan domain phishing. Data awal bersifat simulasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          aria-expanded={showAdd}
          className="btn-press inline-flex h-11 items-center gap-1.5 rounded-lg bg-ink hover:bg-ink/90 text-surface px-4 text-sm font-medium shrink-0"
        >
          {showAdd ? (
            <>
              <X className="h-4 w-4" strokeWidth={1.5} />
              Tutup
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              Tambah data
            </>
          )}
        </button>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search
            className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor rekening, HP, bank, modus, atau domain"
            className="w-full h-11 rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-base sm:text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {TYPE_FILTERS.map(({ key, label }) => {
            const count =
              key === "all"
                ? records.length
                : records.filter((r) => r.entity_type === key).length;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                aria-pressed={typeFilter === key}
                className={`btn-press inline-flex h-11 items-center rounded-full px-4 text-xs font-medium border tabular-nums sm:h-9 ${
                  typeFilter === key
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

      {message && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            messageIsError
              ? "border-signal-border bg-signal-soft text-signal"
              : "border-positive-border bg-positive-soft text-positive"
          }`}
        >
          {message}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="animate-enter mx-auto w-full max-w-xl bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-subtle flex flex-col gap-4"
        >
          <h2 className="font-medium text-ink">Tambah data penipu</h2>
          <div className="space-y-1.5">
            <label className={labelClass}>Jenis identitas</label>
            <select
              value={entityType}
              onChange={(e) =>
                setEntityType(e.target.value as ScamRegistryRecord["entity_type"])
              }
              className={inputClass}
            >
              <option value="bank_account">Rekening bank</option>
              <option value="ewallet">E-wallet</option>
              <option value="phone">Nomor HP / WhatsApp</option>
              <option value="url">URL / domain phishing</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Nomor atau URL</label>
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="884012349901"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Bank / provider (opsional)</label>
            <input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="BCA atau DANA"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Nama atau alias terduga</label>
            <input
              value={aliasName}
              onChange={(e) => setAliasName(e.target.value)}
              placeholder="Nama pemilik rekening"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Kategori modus</label>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Estimasi kerugian (Rp)</label>
            <input
              type="number"
              value={lossAmount}
              onChange={(e) => setLossAmount(e.target.value)}
              placeholder="0"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Catatan</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ringkasan modus penipuan"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="btn-press h-11 rounded-lg border border-line-strong px-4 text-sm font-medium text-ink hover:bg-raised"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-press inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-ink hover:bg-ink/90 text-surface px-4 text-sm font-medium disabled:opacity-60"
            >
              {saving && (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              )}
              Simpan catatan
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Mencari di Buku Catatan Penipu
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {filtered.map((rec) => {
            const meta = TYPE_META[rec.entity_type];
            const Icon = meta.icon;
            return (
              <article
                key={rec.id}
                className="bg-surface border border-line rounded-2xl p-4 sm:p-5 shadow-subtle space-y-3 hover:border-line-strong transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="h-9 w-9 rounded-lg bg-raised border border-line flex items-center justify-center text-ink-muted shrink-0">
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs text-ink-muted">
                        {meta.label}
                        {rec.bank_name ? ` · ${rec.bank_name}` : ""}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="font-mono font-medium text-sm text-ink break-all">
                          {rec.identifier}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyId(rec.id, rec.identifier)}
                          className="btn-press inline-flex h-11 w-11 -my-2 -mr-2 items-center justify-center rounded text-ink-muted hover:text-ink hover:bg-raised shrink-0"
                          title="Salin identitas"
                          aria-label="Salin identitas"
                        >
                          {copiedId === rec.id ? (
                            <Check
                              className="h-4 w-4 text-positive"
                              strokeWidth={2}
                            />
                          ) : (
                            <Copy className="h-4 w-4" strokeWidth={1.5} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded-md bg-signal-soft border border-signal-border text-signal text-xs font-mono font-medium px-2 py-0.5 shrink-0 tabular-nums">
                    {rec.report_count}x
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-sm font-medium text-ink">
                    {rec.category}
                  </div>
                  {rec.alias_name && (
                    <div className="text-xs text-ink-secondary">
                      Alias:{" "}
                      <span className="font-medium text-ink">
                        {rec.alias_name}
                      </span>
                    </div>
                  )}
                  {rec.notes && (
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {rec.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-line text-xs text-ink-muted tabular-nums">
                  <span>
                    Kerugian:{" "}
                    <span className="font-mono font-medium text-ink">
                      {formatRupiah(rec.total_reported_loss)}
                    </span>
                  </span>
                  <span className="font-mono">
                    {formatDateTimeID(rec.last_reported_at)}
                  </span>
                </div>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <div className="md:col-span-2 bg-surface border border-line rounded-2xl p-10 text-center text-sm text-ink-muted">
              Tidak ada kecocokan untuk pencarian saat ini
            </div>
          )}
        </div>
      )}
    </div>
  );
}
