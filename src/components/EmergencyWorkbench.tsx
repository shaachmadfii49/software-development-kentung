"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Flame,
  Hand,
  HelpCircle,
  Loader2,
  MessageSquareWarning,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
  Building2,
  Landmark,
  GlobeLock,
  HeartHandshake,
} from "lucide-react";
import { DEMO_SCENARIOS, type DemoScenario } from "@/lib/demo-samples";
import {
  fieldLabelID,
  formatDateTimeID,
  formatRupiah,
  riskTone,
  statusLabel,
  statusTone,
} from "@/lib/format";
import { PdfPreviewModal } from "@/components/PdfPreviewModal";
import { RoleBadge } from "@/components/RoleBadge";
import { TaskPlanList } from "@/components/TaskPlanList";
import type {
  AuditEventRecord,
  CaseBundle,
  ChannelSelection,
  DispatchLogRecord,
  EvidenceUploadInput,
  ExtractedScamData,
  ScamCaseRecord,
  TaskPlanItem,
} from "@/types/scam";

const ANALYZING_STEPS: TaskPlanItem[] = [
  {
    id: "step_read",
    title: "Baca cerita panik & bukti transfer/chat",
    actor: "ai_agent",
    status: "in_progress",
    detail: "Mengekstrak bank, nomor rekening, nominal, nomor HP & link palsu tanpa menebak...",
  },
  {
    id: "step_reg",
    title: "Cek Buku Catatan Penipu (Database)",
    actor: "system",
    status: "pending",
    detail: "Mencocokkan nomor rekening/HP/domain ke laporan korban terdahulu.",
  },
  {
    id: "step_risk",
    title: "Hitung tingkat gawat & Golden Hour",
    actor: "system",
    status: "pending",
    detail: "Kalkulator pasti (non-AI) menghitung skor 0-100.",
  },
  {
    id: "step_pdf",
    title: "Susun draf surat laporan PDF A4",
    actor: "system",
    status: "pending",
    detail: "Menyiapkan surat lengkap menggunakan pdf-lib.",
  },
  {
    id: "step_gate",
    title: "BERHENTI! Minta izin kamu dulu",
    actor: "human",
    status: "pending",
    detail: "Tidak ada laporan yang dikirim sebelum kamu menekan SETUJU.",
  },
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Gagal membaca file ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function EmergencyWorkbench({
  initialCaseId,
}: {
  initialCaseId?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Phase 1 intake form state
  const [userStory, setUserStory] = useState("");
  const [victimName, setVictimName] = useState("");
  const [victimContact, setVictimContact] = useState("");
  const [familyContactName, setFamilyContactName] = useState("");
  const [familyTelegramChatId, setFamilyTelegramChatId] = useState("");
  const [uploads, setUploads] = useState<EvidenceUploadInput[]>([]);
  const [dragActive, setDragActive] = useState(false);

  // Active case state
  const [activeCase, setActiveCase] = useState<ScamCaseRecord | null>(null);
  const [dispatchLogs, setDispatchLogs] = useState<DispatchLogRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);

  // Review / edit state
  const [editData, setEditData] = useState<ExtractedScamData | null>(null);
  const [editVictimName, setEditVictimName] = useState("");
  const [editVictimContact, setEditVictimContact] = useState("");
  const [editFamilyName, setEditFamilyName] = useState("");
  const [editFamilyChatId, setEditFamilyChatId] = useState("");
  const [clarifyAnswers, setClarifyAnswers] = useState<Record<string, string>>({});
  const [channels, setChannels] = useState<ChannelSelection>({
    bank: true,
    iasc: true,
    komdigi: false,
    telegram: true,
  });

  // UI states
  const [analyzing, setAnalyzing] = useState(false);
  const [revising, setRevising] = useState(false);
  const [approving, setApproving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfVersion, setPdfVersion] = useState(1);
  const [copiedTicket, setCopiedTicket] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);

  // Load existing case when navigated from /riwayat?case=<id>
  useEffect(() => {
    if (!initialCaseId) return;
    fetch(`/api/cases/${initialCaseId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((bundle: CaseBundle | null) => {
        if (!bundle) return;
        hydrateCase(bundle.caseRecord, bundle.dispatchLogs, bundle.auditEvents);
      })
      .catch(() => undefined);
  }, [initialCaseId]);

  function hydrateCase(
    record: ScamCaseRecord,
    logs: DispatchLogRecord[] = [],
    events: AuditEventRecord[] = []
  ) {
    setActiveCase(record);
    setDispatchLogs(logs);
    setAuditEvents(events);
    setEditData({ ...record.extracted_data });
    setEditVictimName(record.victim_name);
    setEditVictimContact(record.victim_contact);
    setEditFamilyName(record.family_contact_name);
    setEditFamilyChatId(record.family_telegram_chat_id);
    setClarifyAnswers(record.clarification_answers || {});
    setChannels(record.selected_channels);
    setConfirmChecked(false);
    setPdfVersion((v) => v + 1);
  }

  function applyDemoScenario(demo: DemoScenario) {
    setUserStory(demo.userStory);
    setVictimName(demo.victimName);
    setVictimContact(demo.victimContact);
    setFamilyContactName(demo.familyContactName);
    setError(null);
    setNotice(`Contoh "${demo.title}" dimuat. Klik "Analisis Bukti & Buat Daftar Kerja" untuk melihat prosesnya.`);
  }

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList) return;
    const files = Array.from(fileList).slice(0, 4 - uploads.length);
    const nextItems: EvidenceUploadInput[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setError("Hanya file gambar (PNG, JPG, WebP) yang didukung untuk bukti foto.");
        continue;
      }
      if (file.size > 6 * 1024 * 1024) {
        setError(`Ukuran file ${file.name} melebihi 6 MB.`);
        continue;
      }
      const dataUrl = await fileToDataUrl(file);
      nextItems.push({
        name: file.name,
        mimeType: file.type,
        dataUrl,
        kind: /chat|wa|tele|ss/i.test(file.name) ? "chat_screenshot" : "transfer_receipt",
      });
    }
    setUploads((prev) => [...prev, ...nextItems]);
    setError(null);
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (userStory.trim().length < 5) {
      setError("Ceritakan singkat kejadiannya dulu (misalnya: \"Aku barusan ketipu transfer ke...\").");
      return;
    }
    setError(null);
    setNotice(null);
    setAnalyzing(true);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userStory,
          victimName,
          victimContact,
          familyContactName,
          familyTelegramChatId,
          evidenceFiles: uploads,
        }),
      });
      const json = (await res.json()) as {
        caseRecord?: ScamCaseRecord;
        error?: string;
      };
      if (!res.ok || !json.caseRecord) {
        throw new Error(json.error || "Gagal menganalisis laporan.");
      }
      // Fetch full bundle to include audit events
      const bundleRes = await fetch(`/api/cases/${json.caseRecord.id}`);
      const bundle = (await bundleRes.json()) as CaseBundle;
      hydrateCase(bundle.caseRecord, bundle.dispatchLogs, bundle.auditEvents);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleRevise(fromClarification = false) {
    if (!activeCase || !editData) return;
    setError(null);
    setNotice(null);
    setRevising(true);
    try {
      const payload = {
        victimName: editVictimName,
        victimContact: editVictimContact,
        familyContactName: editFamilyName,
        familyTelegramChatId: editFamilyChatId,
        clarificationAnswers: clarifyAnswers,
        extractedData: fromClarification
          ? undefined
          : {
              bankName: editData.bankName,
              accountNumber: editData.accountNumber,
              accountHolder: editData.accountHolder,
              amount: editData.amount,
              transactionDate: editData.transactionDate,
              transactionTime: editData.transactionTime,
              scammerPhone: editData.scammerPhone,
              phishingUrl: editData.phishingUrl,
              scamPlatform: editData.scamPlatform,
              scamCategory: editData.scamCategory,
              referenceNumber: editData.referenceNumber,
              chronology: editData.chronology,
            },
        selectedChannels: channels,
      };
      const res = await fetch(`/api/cases/${activeCase.id}/revise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as CaseBundle & { error?: string };
      if (!res.ok || !json.caseRecord) {
        throw new Error(json.error || "Gagal menyusun ulang surat.");
      }
      hydrateCase(json.caseRecord, json.dispatchLogs, json.auditEvents);
      setNotice(
        fromClarification
          ? "Terima kasih! Jawaban klarifikasi diterima. Surat laporan PDF & skor bahaya sudah diperbarui — silakan cek sebelum menekan SETUJU."
          : "Koreksi tersimpan! Skor bahaya, pengecekan Buku Penipu, dan surat PDF sudah dibuat ulang."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui data.");
    } finally {
      setRevising(false);
    }
  }

  async function handleApproveDispatch() {
    if (!activeCase) return;
    if (!confirmChecked) {
      setError("Centang dulu pernyataan pengecekan data sebelum menekan SETUJU & KIRIM.");
      return;
    }
    setError(null);
    setNotice(null);
    setApproving(true);
    try {
      const res = await fetch(`/api/cases/${activeCase.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirm: true,
          approvedBy: editVictimName || "Pelapor",
          selectedChannels: channels,
        }),
      });
      const json = (await res.json()) as CaseBundle & { error?: string };
      if (!res.ok || !json.caseRecord) {
        throw new Error(json.error || "Gagal mengirim laporan.");
      }
      hydrateCase(json.caseRecord, json.dispatchLogs, json.auditEvents);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pengiriman gagal.");
    } finally {
      setApproving(false);
    }
  }

  async function handleCancelCase() {
    if (!activeCase) return;
    setError(null);
    setCancelling(true);
    try {
      const res = await fetch(`/api/cases/${activeCase.id}/cancel`, {
        method: "POST",
      });
      const json = (await res.json()) as CaseBundle & { error?: string };
      if (!res.ok || !json.caseRecord) {
        throw new Error(json.error || "Gagal membatalkan laporan.");
      }
      hydrateCase(json.caseRecord, json.dispatchLogs, json.auditEvents);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membatalkan.");
    } finally {
      setCancelling(false);
    }
  }

  async function handleToggleChecklist(itemId: string, completed: boolean) {
    if (!activeCase) return;
    // Optimistic update
    setActiveCase({
      ...activeCase,
      recovery_checklist: activeCase.recovery_checklist.map((i) =>
        i.id === itemId ? { ...i, completed } : i
      ),
    });
    await fetch(`/api/cases/${activeCase.id}/checklist`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, completed }),
    });
  }

  function resetAll() {
    setActiveCase(null);
    setDispatchLogs([]);
    setAuditEvents([]);
    setEditData(null);
    setUploads([]);
    setUserStory("");
    setError(null);
    setNotice(null);
    setConfirmChecked(false);
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState({}, "", "/");
    }
  }

  function copyTicket() {
    if (!activeCase) return;
    navigator.clipboard.writeText(activeCase.ticket_number);
    setCopiedTicket(true);
    setTimeout(() => setCopiedTicket(false), 1800);
  }

  // Stepper stage 1-4
  const stepIndex = analyzing
    ? 2
    : !activeCase
      ? 1
      : activeCase.status === "DISPATCHED" || activeCase.status === "CANCELLED"
        ? 4
        : 3;

  const pdfUrl = activeCase
    ? `/api/cases/${activeCase.id}/pdf?v=${pdfVersion}`
    : "";

  const STEPS = [
    { num: 1, label: "Lapor & Bukti" },
    { num: 2, label: "Analisis AI" },
    { num: 3, label: "Cek & Izin (Stop!)" },
    { num: 4, label: "Tiket & Pemulihan" },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Hero / 10-Second Pitch */}
      {!activeCase && !analyzing && (
        <section className="rounded-3xl bg-slate-950 text-white p-6 sm:p-8 shadow-card relative overflow-hidden">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-red-600/20 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-red-500/15 border border-red-400/30 px-3 py-1 text-xs font-semibold text-red-200">
                <Flame className="h-3.5 w-3.5 text-red-400" />
                Golden Hour — 60 Menit Pertama Penentu Penyelamatan Dana
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
                Ini bukan chatbot curhat.{" "}
                <span className="text-red-400">Ini asisten daruratmu.</span>
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Lempar bukti transfer &amp; screenshot chat penipu. Asisten langsung
                membaca bukti, mengecek Buku Catatan Penipu, menghitung skor bahaya,
                menyusun surat laporan PDF, <strong className="text-white">menunggu izin kamu</strong>,
                lalu mengirim laporan ke bank, IASC/OJK, Komdigi, dan keluarga.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 shrink-0 lg:w-64">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-blue-400 mt-0.5 shrink-0" />
                <div className="text-xs">
                  <div className="font-semibold text-white">AI Agent</div>
                  <div className="text-slate-400">Baca bukti, bikin rencana &amp; rapikan surat.</div>
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-start gap-2.5">
                <FileText className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                <div className="text-xs">
                  <div className="font-semibold text-white">Sistem Biasa (Non-AI)</div>
                  <div className="text-slate-400">Skor bahaya, cek database, buat PDF &amp; kirim.</div>
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-start gap-2.5">
                <Hand className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <div className="text-xs">
                  <div className="font-semibold text-white">Kamu (Bosnya)</div>
                  <div className="text-slate-400">Pegang tombol Setuju / Batal sebelum kirim.</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4-Step Progress Stepper */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:px-5 shadow-soft">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((step) => {
            const done = stepIndex > step.num;
            const current = stepIndex === step.num;
            return (
              <div
                key={step.num}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                  current
                    ? "bg-slate-950 text-white"
                    : done
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-slate-50 text-slate-400"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0 ${
                    current
                      ? "bg-red-500 text-white"
                      : done
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : step.num}
                </span>
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* PHASE 1: PANIC INTAKE FORM */}
      {!activeCase && !analyzing && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAnalyze}
            className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-soft space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                1. Ceritakan singkat &amp; unggah bukti
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Nggak perlu bahasa rapi. Tulis aja sepaniknya, lampirkan bukti transfer atau screenshot chat jika ada.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Apa yang barusan terjadi? <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                value={userStory}
                onChange={(e) => setUserStory(e.target.value)}
                placeholder='Contoh: "Aku barusan ketipu! Transfer Rp 4.500.000 ke BCA 884012349901 a.n. BUDI SANTOSO gara-gara CS bank palsu di WA 081299887766 dan link https://..."'
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            {/* Drag & Drop Evidence Upload */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Foto Bukti Transfer &amp; Screenshot Chat{" "}
                <span className="text-xs font-normal text-slate-500">(opsional, maks. 4 gambar)</span>
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                  dragActive
                    ? "border-slate-900 bg-slate-100"
                    : "border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/70"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
                <Upload className="h-6 w-6 text-slate-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-800">
                  Klik untuk pilih foto atau seret gambar ke sini
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mendukung PNG, JPG, WebP (maks. 6 MB/file). Dibaca otomatis oleh Gemini Flash Vision / fallback Groq.
                </p>
              </div>

              {uploads.length > 0 && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {uploads.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={file.dataUrl}
                        alt={file.name}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setUploads((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="absolute top-1.5 right-1.5 rounded-full bg-slate-950/80 text-white p-1 hover:bg-red-600 transition-colors"
                        aria-label="Hapus bukti"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <div className="px-2 py-1 text-[10px] text-slate-700 truncate bg-white/95">
                        {file.name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reporter & Family Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama kamu (untuk surat laporan)
                </label>
                <input
                  type="text"
                  value={victimName}
                  onChange={(e) => setVictimName(e.target.value)}
                  placeholder="Contoh: Rina Kartika"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor HP / Email kamu
                </label>
                <input
                  type="text"
                  value={victimContact}
                  onChange={(e) => setVictimContact(e.target.value)}
                  placeholder="Contoh: 081355443322"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama keluarga / teman dekat
                </label>
                <input
                  type="text"
                  value={familyContactName}
                  onChange={(e) => setFamilyContactName(e.target.value)}
                  placeholder="Contoh: Kak Andi"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telegram Chat ID keluarga{" "}
                  <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <input
                  type="text"
                  value={familyTelegramChatId}
                  onChange={(e) => setFamilyTelegramChatId(e.target.value)}
                  placeholder="Otomatis pakai .env jika kosong"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold py-3.5 px-5 text-sm sm:text-base shadow-sm transition-colors"
            >
              <ShieldAlert className="h-5 w-5" />
              Analisis Bukti &amp; Buat Daftar Kerja
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Right Sidebar: Quick Demo Scenarios */}
          <aside className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-soft space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Coba Demo 1 Klik
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Belum punya screenshot bukti? Gunakan skenario fiktif di bawah untuk menguji alur lengkap dalam hitungan detik.
              </p>

              <div className="space-y-2.5">
                {DEMO_SCENARIOS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => applyDemoScenario(demo)}
                    className="w-full text-left rounded-xl border border-slate-200 hover:border-slate-900 bg-slate-50 hover:bg-white p-3.5 transition-all group"
                  >
                    <span className="inline-block rounded-full bg-slate-900 text-white text-[10px] font-semibold px-2 py-0.5 mb-1.5">
                      {demo.badge}
                    </span>
                    <div className="font-semibold text-sm text-slate-900 group-hover:text-red-700">
                      {demo.title}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                      {demo.subtitle}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Hand className="h-4 w-4 text-emerald-700" />
                Aman &amp; Anti Salah Lapor
              </div>
              <p className="text-emerald-800/90 leading-relaxed">
                AI <strong>tidak pernah</strong> mengirim laporan sendiri atau menebak angka buram. Kamu selalu memeriksa data &amp; memegang tombol <strong>SETUJU / BATAL</strong>.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* PHASE 2: LIVE ANALYZING VIEW */}
      {analyzing && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-card max-w-3xl mx-auto space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center">
              <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Asisten sedang menyusun daftar kerja &amp; membaca bukti...
              </h2>
              <p className="text-sm text-slate-500">
                Sabar sebentar—sistem sedang memisahkan tugas AI dan perhitungan pasti agar tidak ada data karangan.
              </p>
            </div>
          </div>
          <TaskPlanList items={ANALYZING_STEPS} />
        </section>
      )}

      {/* PHASE 3: HUMAN-IN-THE-LOOP GATE (Clarification OR Review & Approval) */}
      {activeCase &&
        editData &&
        (activeCase.status === "NEEDS_CLARIFICATION" ||
          activeCase.status === "AWAITING_APPROVAL") && (
          <div className="space-y-6">
            {/* Hard Stop Banner */}
            <div
              className={`rounded-2xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                activeCase.status === "NEEDS_CLARIFICATION"
                  ? "border-amber-400 bg-amber-50"
                  : "border-blue-500 bg-blue-50/70"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    activeCase.status === "NEEDS_CLARIFICATION"
                      ? "bg-amber-500 text-white"
                      : "bg-blue-600 text-white"
                  }`}
                >
                  {activeCase.status === "NEEDS_CLARIFICATION" ? (
                    <HelpCircle className="h-6 w-6" />
                  ) : (
                    <Hand className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      {activeCase.ticket_number}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusTone(activeCase.status)}`}
                    >
                      {statusLabel(activeCase.status)}
                    </span>
                    <span className="text-xs text-slate-600">
                      AI: <strong>{activeCase.ai_provider}</strong>
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-950 mt-1">
                    {activeCase.status === "NEEDS_CLARIFICATION"
                      ? "Bentar dulu! Buktinya kurang jelas — aku nggak mau nebak."
                      : "Berhenti dulu! Cek datanya sebelum aku kirim ke mana-mana."}
                  </h2>
                  <p className="text-sm text-slate-700 mt-0.5">
                    {activeCase.status === "NEEDS_CLARIFICATION"
                      ? "Jawab pertanyaan singkat di bawah biar nomor rekening dan nominalnya 100% akurat."
                      : "Kalau ada angka salah, perbaiki lalu klik \"Buat Ulang Surat\". Laporan HANYA terkirim kalau kamu tekan \"SETUJU\"."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 self-start sm:self-center"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Laporan Baru
              </button>
            </div>

            {/* Anti-Hallucination Clarification Card */}
            {activeCase.status === "NEEDS_CLARIFICATION" &&
              activeCase.clarification_questions.length > 0 && (
                <section className="rounded-2xl border border-amber-300 bg-white p-5 sm:p-6 shadow-soft space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <MessageSquareWarning className="h-5 w-5 text-amber-600" />
                        Pertanyaan Klarifikasi dari AI Agent
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Skor kejelasan bukti:{" "}
                        <strong className="text-amber-700">
                          {Math.round(activeCase.extracted_data.clarityScore * 100)}%
                        </strong>{" "}
                        — {activeCase.extracted_data.aiNotes}
                      </p>
                    </div>
                    <RoleBadge actor="ai_agent" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeCase.clarification_questions.map((q) => (
                      <div
                        key={q.field}
                        className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1.5"
                      >
                        <label className="block text-sm font-semibold text-slate-900">
                          {q.question}
                        </label>
                        <p className="text-xs text-slate-600">{q.reason}</p>
                        <input
                          type="text"
                          value={clarifyAnswers[q.field] ?? ""}
                          onChange={(e) =>
                            setClarifyAnswers((prev) => ({
                              ...prev,
                              [q.field]: e.target.value,
                            }))
                          }
                          placeholder={q.placeholder}
                          className="w-full mt-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleCancelCase}
                      disabled={cancelling}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <XCircle className="h-4 w-4" />
                      Batalkan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevise(true)}
                      disabled={revising}
                      className="inline-flex items-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 text-sm font-semibold shadow-sm"
                    >
                      {revising ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Simpan Jawaban &amp; Buat Surat PDF
                    </button>
                  </div>
                </section>
              )}

            {/* Main 2-Column Verification & Decision Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT: Editable Form + Letter Draft + Task Plan */}
              <div className="lg:col-span-7 space-y-6">
                <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-soft space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Periksa &amp; Koreksi Data Bukti
                      </h3>
                      <p className="text-xs text-slate-500">
                        Pastikan nomor rekening dan nominal benar-benar sesuai bukti transfer aslimu.
                      </p>
                    </div>
                    <RoleBadge actor="human" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("bankName")}
                      </label>
                      <input
                        type="text"
                        value={editData.bankName}
                        onChange={(e) =>
                          setEditData({ ...editData, bankName: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("accountNumber")}
                      </label>
                      <input
                        type="text"
                        value={editData.accountNumber}
                        onChange={(e) =>
                          setEditData({
                            ...editData,
                            accountNumber: e.target.value.replace(/[^\d]/g, ""),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono font-semibold focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("accountHolder")}
                      </label>
                      <input
                        type="text"
                        value={editData.accountHolder}
                        onChange={(e) =>
                          setEditData({ ...editData, accountHolder: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("amount")}
                      </label>
                      <input
                        type="number"
                        value={editData.amount ?? ""}
                        onChange={(e) =>
                          setEditData({
                            ...editData,
                            amount: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono font-semibold focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("transactionDate")}
                      </label>
                      <input
                        type="date"
                        value={editData.transactionDate}
                        onChange={(e) =>
                          setEditData({ ...editData, transactionDate: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("transactionTime")} (WIB)
                      </label>
                      <input
                        type="time"
                        value={editData.transactionTime}
                        onChange={(e) =>
                          setEditData({ ...editData, transactionTime: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("scammerPhone")}
                      </label>
                      <input
                        type="text"
                        value={editData.scammerPhone}
                        onChange={(e) =>
                          setEditData({ ...editData, scammerPhone: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("referenceNumber")}
                      </label>
                      <input
                        type="text"
                        value={editData.referenceNumber}
                        onChange={(e) =>
                          setEditData({ ...editData, referenceNumber: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("phishingUrl")}
                      </label>
                      <input
                        type="text"
                        value={editData.phishingUrl}
                        onChange={(e) =>
                          setEditData({ ...editData, phishingUrl: e.target.value })
                        }
                        placeholder="Kosongkan jika tidak ada link palsu"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {fieldLabelID("chronology")}
                      </label>
                      <textarea
                        rows={3}
                        value={editData.chronology}
                        onChange={(e) =>
                          setEditData({ ...editData, chronology: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Victim & Family Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Nama Pelapor
                      </label>
                      <input
                        type="text"
                        value={editVictimName}
                        onChange={(e) => setEditVictimName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Kontak Pelapor
                      </label>
                      <input
                        type="text"
                        value={editVictimContact}
                        onChange={(e) => setEditVictimContact(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Nama Kontak Keluarga
                      </label>
                      <input
                        type="text"
                        value={editFamilyName}
                        onChange={(e) => setEditFamilyName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Telegram Chat ID Keluarga
                      </label>
                      <input
                        type="text"
                        value={editFamilyChatId}
                        onChange={(e) => setEditFamilyChatId(e.target.value)}
                        placeholder="Opsional (default .env)"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleRevise(false)}
                      disabled={revising}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-900 bg-white hover:bg-slate-900 hover:text-white text-slate-900 px-4 py-2 text-sm font-semibold transition-colors"
                    >
                      {revising ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Perbaiki &amp; Buat Ulang Surat
                    </button>
                  </div>
                </section>

                {/* Narrative Letter Preview */}
                <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-soft space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900 text-sm">
                      Isi Draf Surat Laporan
                    </h3>
                    <RoleBadge actor="ai_agent" />
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {activeCase.report_narrative}
                  </div>
                </section>

                {/* Action Plan Checklist */}
                <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-soft space-y-3">
                  <h3 className="font-bold text-slate-900 text-sm">
                    Daftar Kerja Agen (Siapa Ngerjain Apa)
                  </h3>
                  <TaskPlanList items={activeCase.task_plan} />
                </section>
              </div>

              {/* RIGHT: Sticky Command Summary & Approval Gate */}
              <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
                {/* Risk Score Card */}
                {(() => {
                  const tone = riskTone(activeCase.risk_assessment.level);
                  return (
                    <section
                      className={`rounded-2xl border p-5 shadow-soft space-y-3 ${tone.bg} ${tone.border}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${tone.badge}`}>
                          BAHAYA {activeCase.risk_assessment.level}
                        </span>
                        <RoleBadge actor="system" />
                      </div>
                      <div className="flex items-baseline justify-between">
                        <div className={`text-3xl font-extrabold tracking-tight ${tone.text}`}>
                          {activeCase.risk_assessment.score}
                          <span className="text-base font-semibold text-slate-500">/100</span>
                        </div>
                        {activeCase.risk_assessment.isWithinGoldenHour && (
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-white/80 px-2.5 py-1 rounded-lg border border-red-200">
                            <Clock className="h-3.5 w-3.5" />
                            Golden Hour ({activeCase.risk_assessment.goldenHourRemainingMinutes} mnt)
                          </div>
                        )}
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-white/80 overflow-hidden border border-slate-200/70">
                        <div
                          className={`h-full rounded-full transition-all ${tone.bar}`}
                          style={{ width: `${activeCase.risk_assessment.score}%` }}
                        />
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        {activeCase.risk_assessment.headline}
                      </p>
                      <ul className="space-y-1.5 pt-1">
                        {activeCase.risk_assessment.factors.map((f) => (
                          <li
                            key={f.code}
                            className="text-xs text-slate-700 flex items-start justify-between gap-2 bg-white/70 rounded-lg px-2.5 py-1.5"
                          >
                            <span>{f.label}</span>
                            <span className="font-mono font-bold shrink-0">+{f.points}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })()}

                {/* Scam Registry Hit Alert */}
                <section
                  className={`rounded-2xl border p-4 shadow-soft space-y-2.5 ${
                    activeCase.registry_matches.length > 0
                      ? "border-red-300 bg-red-50"
                      : "border-emerald-200 bg-emerald-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      {activeCase.registry_matches.length > 0 ? (
                        <>
                          <ShieldAlert className="h-4 w-4 text-red-600" />
                          <span className="text-red-800">
                            Rekening / Identitas Sudah Pernah Nipu!
                          </span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4 text-emerald-600" />
                          <span className="text-emerald-800">
                            Belum Ada di Buku Catatan Penipu
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {activeCase.registry_matches.length > 0 ? (
                    <div className="space-y-2">
                      {activeCase.registry_matches.map((m) => (
                        <div
                          key={m.record.id}
                          className="rounded-xl bg-white border border-red-200 p-3 text-xs space-y-1"
                        >
                          <div className="font-bold text-red-700">
                            {m.record.category} — {m.record.report_count}x dilaporkan
                          </div>
                          <div className="text-slate-700">{m.summary}</div>
                          {m.record.alias_name && (
                            <div className="text-slate-500">
                              Alias: <strong className="text-slate-800">{m.record.alias_name}</strong>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-800/90">
                      Tetap waspada—pelaku bisa memakai rekening baru. Segera laporkan agar tidak menipu orang lain.
                    </p>
                  )}
                </section>

                {/* PDF Preview & Download Card */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-slate-700" />
                      <span className="font-bold text-sm text-slate-900">
                        Surat Laporan PDF
                      </span>
                    </div>
                    <RoleBadge actor="system" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPdfOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 py-2 px-3 text-xs font-semibold text-slate-800"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Lihat PDF
                    </button>
                    <a
                      href={pdfUrl}
                      download={`Laporan-GoldenHour-${activeCase.ticket_number}.pdf`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 py-2 px-3 text-xs font-semibold text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Unduh PDF
                    </a>
                  </div>
                </section>

                {/* Recipient Channels + Final Decision Box */}
                <section className="rounded-2xl border-2 border-slate-900 bg-white p-5 shadow-card space-y-4">
                  <h3 className="font-bold text-slate-950 text-sm">
                    Mau dikirim ke mana saja?
                  </h3>

                  <div className="space-y-2">
                    {[
                      {
                        key: "bank" as const,
                        label: `Unit Anti-Fraud ${editData.bankName || "Bank"}`,
                        sub: "Endpoint tiruan bank (mock) untuk penahanan dana",
                        icon: Landmark,
                      },
                      {
                        key: "iasc" as const,
                        label: "IASC / OJK (Anti-Scam Centre)",
                        sub: "Endpoint tiruan laporan lintas bank",
                        icon: Building2,
                      },
                      {
                        key: "komdigi" as const,
                        label: "Komdigi (Aduan Link Phishing)",
                        sub: editData.phishingUrl
                          ? "Disarankan karena terdeteksi link palsu"
                          : "Opsional (tidak ada URL phishing)",
                        icon: GlobeLock,
                      },
                      {
                        key: "telegram" as const,
                        label: `Keluarga / Teman (${editFamilyName || "Telegram"})`,
                        sub: "Kirim pesan darurat lewat Telegram Bot API",
                        icon: HeartHandshake,
                      },
                    ].map(({ key, label, sub, icon: Icon }) => (
                      <label
                        key={key}
                        className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                          channels[key]
                            ? "border-slate-900 bg-slate-50"
                            : "border-slate-200 bg-white opacity-70"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={channels[key]}
                          onChange={(e) =>
                            setChannels((prev) => ({ ...prev, [key]: e.target.checked }))
                          }
                          className="mt-1 h-4 w-4 accent-slate-900 rounded"
                        />
                        <Icon className="h-4 w-4 text-slate-700 mt-0.5 shrink-0" />
                        <div className="text-xs leading-snug">
                          <div className="font-semibold text-slate-900">{label}</div>
                          <div className="text-slate-500">{sub}</div>
                        </div>
                      </label>
                    ))}
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmChecked}
                      onChange={(e) => setConfirmChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-emerald-600 rounded"
                    />
                    <span>
                      Saya sudah mengecek nomor rekening (
                      <strong className="font-mono">{editData.accountNumber || "-"}</strong>)
                      dan nominal (<strong>{formatRupiah(editData.amount)}</strong>) benar, dan saya mengizinkan laporan dikirim.
                    </span>
                  </label>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleApproveDispatch}
                      disabled={
                        approving || activeCase.status === "NEEDS_CLARIFICATION"
                      }
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold py-3.5 px-4 text-sm shadow-sm transition-colors"
                    >
                      {approving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      SETUJU &amp; KIRIM SEKARANG
                    </button>

                    <button
                      type="button"
                      onClick={handleCancelCase}
                      disabled={cancelling}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 text-slate-700 font-semibold py-2.5 px-4 text-xs transition-colors"
                    >
                      {cancelling ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      BATALKAN (Berhenti, Jangan Kirim Apa-Apa)
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

      {/* PHASE 4A: DISPATCHED SUCCESS + RECEIPTS + RECOVERY CHECKLIST */}
      {activeCase && activeCase.status === "DISPATCHED" && (
        <div className="space-y-6">
          <section className="rounded-3xl bg-emerald-950 text-white p-6 sm:p-8 shadow-card">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Laporan Terkirim Atas Izin Anda
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Selesai! Semua laporan darurat sudah meluncur.
                </h2>
                <p className="text-emerald-100/80 text-sm">
                  Disetujui oleh <strong>{activeCase.approved_by}</strong> pada{" "}
                  {formatDateTimeID(activeCase.approved_at)}. Simpan nomor tiket dan
                  PDF berikut sebagai bukti resmi.
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/20 p-4 shrink-0 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                  Nomor Tiket
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl font-bold text-white">
                    {activeCase.ticket_number}
                  </span>
                  <button
                    type="button"
                    onClick={copyTicket}
                    className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-white"
                    title="Salin nomor tiket"
                  >
                    {copiedTicket ? (
                      <Check className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <div className="flex gap-2 pt-1">
                  <a
                    href={pdfUrl}
                    download={`Laporan-GoldenHour-${activeCase.ticket_number}.pdf`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => setPdfOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold px-3 py-1.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Delivery Receipts */}
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-soft space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900">
                  Tanda Bukti Pengiriman ({dispatchLogs.length})
                </h3>
                <Link
                  href="/mock-inbox"
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Lihat Inbox Instansi →
                </Link>
              </div>
              <div className="space-y-3">
                {dispatchLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`rounded-xl border p-4 space-y-1.5 ${
                      log.status === "sent"
                        ? "border-emerald-200 bg-emerald-50/50"
                        : "border-red-200 bg-red-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {log.recipient_name}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          log.delivery_mode === "telegram_live"
                            ? "bg-blue-600 text-white"
                            : log.delivery_mode === "telegram_simulated"
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : "bg-slate-900 text-white"
                        }`}
                      >
                        {log.delivery_mode === "telegram_live"
                          ? "Telegram Live"
                          : log.delivery_mode === "telegram_simulated"
                            ? "Telegram Simulasi"
                            : "Mock Endpoint"}
                      </span>
                    </div>
                    <div className="font-mono text-xs text-slate-600">
                      Ref: <strong className="text-slate-900">{log.reference_number}</strong>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {log.response_summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Anti-Double-Scam Recovery Checklist */}
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-soft space-y-4">
              <div>
                <h3 className="font-bold text-slate-900">
                  Langkah Wajib Biar Nggak Ketipu Kedua Kalinya
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Centang satu per satu setelah selesai kamu lakukan.
                </p>
              </div>
              <div className="space-y-2.5">
                {activeCase.recovery_checklist.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                      item.completed
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={(e) =>
                        handleToggleChecklist(item.id, e.target.checked)
                      }
                      className="mt-1 h-4 w-4 accent-emerald-600 rounded"
                    />
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold text-sm ${
                            item.completed
                              ? "line-through text-slate-400"
                              : "text-slate-900"
                          }`}
                        >
                          {item.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            item.priority === "DARURAT"
                              ? "bg-red-100 text-red-700"
                              : item.priority === "TINGGI"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.priority}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Audit Log */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-soft space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">
              Jejak Audit Lengkap (Siapa Ngerjain Apa)
            </h3>
            <div className="divide-y divide-slate-100">
              {auditEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-start sm:items-center gap-2.5">
                    <RoleBadge actor={ev.actor} />
                    <div>
                      <span className="font-semibold text-slate-900">{ev.action}: </span>
                      <span className="text-slate-600">{ev.detail}</span>
                    </div>
                  </div>
                  <span className="text-slate-400 font-mono shrink-0">
                    {formatDateTimeID(ev.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold"
            >
              <RotateCcw className="h-4 w-4" />
              Buat Laporan Darurat Baru
            </button>
          </div>
        </div>
      )}

      {/* PHASE 4B: CANCELLED */}
      {activeCase && activeCase.status === "CANCELLED" && (
        <section className="max-w-2xl mx-auto rounded-2xl border border-slate-300 bg-white p-8 text-center shadow-soft space-y-4">
          <div className="h-14 w-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
            <XCircle className="h-7 w-7 text-slate-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Pengiriman Dibatalkan — Tidak Ada yang Dikirim
          </h2>
          <p className="text-sm text-slate-600">
            Nomor tiket <strong className="font-mono">{activeCase.ticket_number}</strong> telah
            dihentikan sesuai permintaanmu. AI tidak mengirim laporan apa pun ke bank,
            instansi, maupun keluarga.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold"
          >
            <RotateCcw className="h-4 w-4" />
            Kembali &amp; Mulai Laporan Baru
          </button>
        </section>
      )}

      {/* PDF Modal */}
      {activeCase && (
        <PdfPreviewModal
          open={pdfOpen}
          onClose={() => setPdfOpen(false)}
          pdfUrl={pdfUrl}
          ticketNumber={activeCase.ticket_number}
        />
      )}
    </div>
  );
}
