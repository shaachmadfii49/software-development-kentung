"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

  const filtered = useMemo(() => {
    if (typeFilter === "all") return records;
    return records.filter((r) => r.entity_type === typeFilter);
  }, [records, typeFilter]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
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
      setMessage("Catatan berhasil ditambahkan ke database.");
      await loadRecords(query);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  }

  function typeMeta(type: ScamRegistryRecord["entity_type"]) {
    switch (type) {
      case "bank_account":
        return { label: "Rekening bank", icon: Landmark };
      case "ewallet":
        return { label: "E-wallet", icon: Wallet };
      case "phone":
        return { label: "Nomor HP/WA", icon: Phone };
      case "url":
        return { label: "Tautan phishing", icon: Globe };
    }
  }

  function copyId(id: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  const inputClass =
    "w-full h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-ink focus:outline-none";

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">
            Buku Catatan Penipu
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Pencocokan deterministik terhadap rekening, e-wallet, nomor HP, dan domain phishing. Data awal bersifat simulasi
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="btn-press inline-flex items-center gap-1.5 h-9 rounded-lg bg-ink hover:bg-ink/90 text-surface px-4 text-sm font-medium shrink-0 self-start sm:self-auto"
        >
          {showAdd ? (
            <>
              <X className="h-4 w-4" strokeWidth={1.5} />
              Tutup form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              Tambah catatan
            </>
          )}
        </button>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-xl border border-positive-border bg-positive-soft px-4 py-3 text-sm text-positive"
        >
          {message}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="animate-enter bg-surface border border-line rounded-2xl p-6 shadow-subtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div className="space-y-1">
            <label className="block text-xs font-medium text-ink-secondary">
              Jenis identitas
            </label>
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
          <div className="space-y-1">
            <label className="block text-xs font-medium text-ink-secondary">
              Nomor atau URL
            </label>
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="884012349901"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-ink-secondary">
              Bank / provider (opsional)
            </label>
            <input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="BCA atau DANA"
              className={inputClass}
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-ink-secondary">
              Nama atau alias terduga
            </label>
            <input
              value={aliasName}
              onChange={(e) => setAliasName(e.target.value)}
              placeholder="Nama pemilik rekening"
              className={inputClass}
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-ink-secondary">
              Kategori modus
            </label>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-ink-secondary">
              Estimasi kerugian (Rp)
            </label>
            <input
              type="number"
              value={lossAmount}
              onChange={(e) => setLossAmount(e.target.value)}
              placeholder="0"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 space-y-1">
            <label className="block text-xs font-medium text-ink-secondary">
              Catatan
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ringkasan modus penipuan"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="btn-press h-9 rounded-lg border border-line-strong px-4 text-xs font-medium text-ink hover:bg-raised"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-press inline-flex items-center gap-1.5 h-9 rounded-lg bg-ink hover:bg-ink/90 text-surface px-4 text-xs font-medium"
            >
              {saving && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
              )}
              Simpan catatan
            </button>
          </div>
        </form>
      )}

      {/* Search + Type Filter */}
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
            className="w-full h-11 rounded-xl border border-line-strong bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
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
                className={`btn-press h-8 rounded-lg px-3 text-xs font-medium border tabular-nums ${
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

      {loading ? (
        <div className="bg-surface border border-line rounded-2xl p-10 text-center text-sm text-ink-muted flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Mencari di Buku Catatan Penipu
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rec) => {
            const meta = typeMeta(rec.entity_type);
            const Icon = meta.icon;
            return (
              <article
                key={rec.id}
                className="bg-surface border border-line rounded-2xl p-5 shadow-subtle space-y-3 hover:border-line-strong transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="h-8 w-8 rounded-lg bg-raised border border-line flex items-center justify-center text-ink-muted shrink-0 mt-0.5">
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs text-ink-muted">
                        {meta.label}
                        {rec.bank_name ? ` · ${rec.bank_name}` : ""}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono font-medium text-sm text-ink break-all">
                          {rec.identifier}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyId(rec.id, rec.identifier)}
                          className="btn-press rounded p-0.5 text-ink-muted hover:text-ink hover:bg-raised shrink-0"
                          title="Salin identitas"
                        >
                          {copiedId === rec.id ? (
                            <Check
                              className="h-3 w-3 text-positive"
                              strokeWidth={2}
                            />
                          ) : (
                            <Copy className="h-3 w-3" strokeWidth={1.5} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded bg-signal-soft border border-signal-border text-signal text-xs font-mono font-medium px-2 py-0.5 shrink-0 tabular-nums">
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
