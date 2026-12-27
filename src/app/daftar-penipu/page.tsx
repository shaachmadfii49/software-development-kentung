"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Database,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Globe,
  Phone,
  Landmark,
  Wallet,
} from "lucide-react";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import type { ScamRegistryRecord } from "@/types/scam";

export default function DaftarPenipuPage() {
  const [records, setRecords] = useState<ScamRegistryRecord[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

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
      setMessage("Entri berhasil ditambahkan ke Buku Catatan Penipu.");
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
        return { label: "Rekening Bank", icon: Landmark };
      case "ewallet":
        return { label: "E-Wallet", icon: Wallet };
      case "phone":
        return { label: "Nomor HP/WA", icon: Phone };
      case "url":
        return { label: "Link Phishing", icon: Globe };
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 flex items-center gap-2">
            <Database className="h-6 w-6 text-slate-700" />
            Buku Catatan Penipu (Database)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Pencocokan dilakukan secara deterministik (non-AI) terhadap nomor rekening, e-wallet, nomor HP, dan domain link palsu. Data awal adalah data fiktif untuk demonstrasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-sm font-semibold shrink-0"
        >
          <Plus className="h-4 w-4" />
          Tambah Catatan
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-soft grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Identitas
            </label>
            <select
              value={entityType}
              onChange={(e) =>
                setEntityType(e.target.value as ScamRegistryRecord["entity_type"])
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="bank_account">Rekening Bank</option>
              <option value="ewallet">E-Wallet</option>
              <option value="phone">Nomor HP / WhatsApp</option>
              <option value="url">URL / Domain Phishing</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor / URL <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Contoh: 884012349901 / https://..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Bank / Provider (opsional)
            </label>
            <input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Contoh: BCA / DANA"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama / Alias Terduga
            </label>
            <input
              value={aliasName}
              onChange={(e) => setAliasName(e.target.value)}
              placeholder="Contoh: Nama Rekening Penampung"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kategori Modus
            </label>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Estimasi Kerugian (Rp)
            </label>
            <input
              type="number"
              value={lossAmount}
              onChange={(e) => setLossAmount(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keterangan singkat modus penipuan..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-4 py-2 text-xs font-semibold"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan ke Database
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nomor rekening, nomor HP, nama bank, modus, atau domain phishing..."
          className="w-full rounded-2xl border border-slate-300 bg-white pl-11 pr-4 py-3 text-sm shadow-soft focus:border-slate-900 focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Mencari di Buku Catatan Penipu...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {records.map((rec) => {
            const meta = typeMeta(rec.entity_type);
            const Icon = meta.icon;
            return (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-soft space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-8 w-8 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center text-red-600 shrink-0">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">
                        {meta.label}
                        {rec.bank_name ? ` · ${rec.bank_name}` : ""}
                      </div>
                      <div className="font-mono font-bold text-sm text-slate-950 break-all">
                        {rec.identifier}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-600 text-white text-[11px] font-bold px-2.5 py-0.5 shrink-0">
                    <ShieldAlert className="h-3 w-3" />
                    {rec.report_count}x
                  </span>
                </div>

                <div className="text-sm font-semibold text-slate-800">
                  {rec.category}
                </div>
                {rec.alias_name && (
                  <div className="text-xs text-slate-600">
                    Alias: <strong className="text-slate-900">{rec.alias_name}</strong>
                  </div>
                )}
                {rec.notes && (
                  <p className="text-xs text-slate-500 leading-relaxed">{rec.notes}</p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <span>
                    Total dilaporkan:{" "}
                    <strong className="text-red-700">
                      {formatRupiah(rec.total_reported_loss)}
                    </strong>
                  </span>
                  <span>{formatDateTimeID(rec.last_reported_at)}</span>
                </div>
              </div>
            );
          })}
          {records.length === 0 && (
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              Tidak ada kecocokan untuk kata kunci &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
