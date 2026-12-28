"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  GlobeLock,
  Hand,
  HeartHandshake,
  HelpCircle,
  Landmark,
  Loader2,
  MessageSquareWarning,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { DEMO_SCENARIOS, type DemoScenario } from "@/lib/demo-samples";
import {
  fieldLabelID,
  formatDateID,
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
  ActorType,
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
    title: "Membaca kronologi dan bukti transfer atau chat",
    actor: "ai_agent",
    status: "in_progress",
    detail:
      "Mengekstrak nama bank, nomor rekening, nominal, nomor telepon, dan tautan mencurigakan tanpa menebak",
  },
  {
    id: "step_reg",
    title: "Memeriksa Buku Catatan Penipu",
    actor: "system",
    status: "pending",
    detail:
      "Mencocokkan nomor rekening, nomor HP, dan domain ke riwayat laporan terdahulu",
  },
  {
    id: "step_risk",
    title: "Menghitung skor risiko dan Golden Hour",
    actor: "system",
    status: "pending",
    detail: "Kalkulator deterministik menghitung skor 0 sampai 100",
  },
  {
    id: "step_pdf",
    title: "Menyusun draf surat laporan PDF A4",
    actor: "system",
    status: "pending",
    detail: "Menyiapkan dokumen laporan resmi dengan pdf-lib",
  },
  {
    id: "step_gate",
    title: "Menunggu persetujuan pelapor",
    actor: "human",
    status: "pending",
    detail: "Tidak ada laporan yang dikirim sebelum pelapor menekan Setuju",
  },
];

const STEPS = [
  { num: 1, label: "Cerita" },
  { num: 2, label: "Bukti" },
  { num: 3, label: "Periksa" },
  { num: 4, label: "Setujui" },
  { num: 5, label: "Kirim" },
];

const inputClass =
  "w-full h-11 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-ink focus:outline-none transition-colors";

type ReviewTab = "data" | "letter" | "plan";

function Field({
  label,
  className = "space-y-1.5",
  flagged = false,
  children,
}: {
  label: React.ReactNode;
  className?: string;
  flagged?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-ink-secondary">
          {label}
        </label>
        {flagged && (
          <span className="rounded border border-caution-border bg-caution-soft px-1.5 py-0.5 text-[11px] font-medium text-caution">
            Perlu diisi
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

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

  const [userStory, setUserStory] = useState("");
  const [victimName, setVictimName] = useState("");
  const [victimContact, setVictimContact] = useState("");
  const [familyContactName, setFamilyContactName] = useState("");
  const [familyTelegramChatId, setFamilyTelegramChatId] = useState("");
  const [uploads, setUploads] = useState<EvidenceUploadInput[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [selectedDemoId, setSelectedDemoId] = useState<string | null>(null);
  const [intakeStep, setIntakeStep] = useState<1 | 2>(1);
  const [reviewStep, setReviewStep] = useState<3 | 4>(3);
  const [demoOpen, setDemoOpen] = useState(false);

  const [activeCase, setActiveCase] = useState<ScamCaseRecord | null>(null);
  const [dispatchLogs, setDispatchLogs] = useState<DispatchLogRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);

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

  const [analyzing, setAnalyzing] = useState(false);
  const [revising, setRevising] = useState(false);
  const [approving, setApproving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfVersion, setPdfVersion] = useState(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [reviewTab, setReviewTab] = useState<ReviewTab>("data");
  const [auditFilter, setAuditFilter] = useState<ActorType | "all">("all");

  const patchData = (patch: Partial<ExtractedScamData>) =>
    editData && setEditData({ ...editData, ...patch });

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
    setReviewTab("data");
    setReviewStep(3);
    setAuditFilter("all");
    setPdfVersion((v) => v + 1);
  }

  function applyDemoScenario(demo: DemoScenario) {
    setSelectedDemoId(demo.id);
    setUserStory(demo.userStory);
    setVictimName(demo.victimName);
    setVictimContact(demo.victimContact);
    setFamilyContactName(demo.familyContactName);
    setError(null);
    setNotice(
      `Skenario "${demo.title}" dimuat. Lanjut ke langkah Bukti untuk menganalisis.`
    );
  }

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList) return;
    const files = Array.from(fileList).slice(0, 4 - uploads.length);
    const nextItems: EvidenceUploadInput[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setError("Hanya file gambar (PNG, JPG, WebP) yang didukung.");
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
        kind: /chat|wa|tele|ss/i.test(file.name)
          ? "chat_screenshot"
          : "transfer_receipt",
      });
    }
    setUploads((prev) => [...prev, ...nextItems]);
    setError(null);
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (userStory.trim().length < 5) {
      setError("Tuliskan kronologi singkat minimal satu kalimat terlebih dahulu.");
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
          ? "Klarifikasi diterima. Skor risiko dan draf surat PDF telah diperbarui."
          : "Perubahan tersimpan. Skor risiko dan draf surat PDF telah dibuat ulang."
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
      setError(
        "Centang pernyataan verifikasi data terlebih dahulu sebelum mengirim laporan."
      );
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
    setSelectedDemoId(null);
    setIntakeStep(1);
    setReviewStep(3);
    setDemoOpen(false);
    setError(null);
    setNotice(null);
    setConfirmChecked(false);
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState({}, "", "/");
    }
  }

  function copyValue(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  const clarifying = activeCase?.status === "NEEDS_CLARIFICATION";
  const reviewing =
    !!activeCase &&
    !!editData &&
    (clarifying || activeCase.status === "AWAITING_APPROVAL");
  const finished = activeCase?.status === "DISPATCHED";
  const cancelled = activeCase?.status === "CANCELLED";

  const currentStep = analyzing
    ? 3
    : !activeCase
      ? intakeStep
      : finished || cancelled
        ? 5
        : clarifying
          ? 3
          : reviewStep;

  const pdfUrl = activeCase ? `/api/cases/${activeCase.id}/pdf?v=${pdfVersion}` : "";
  const pdfName = `Laporan-GoldenHour-${activeCase?.ticket_number}.pdf`;
  const selectedChannelCount = Object.values(channels).filter(Boolean).length;

  const clarifyFields = new Set<string>(
    activeCase?.clarification_questions.map((q) => q.field) ?? []
  );
  const needsFill = (field: string) => clarifying && clarifyFields.has(field);

  // Approval sends the saved case, so unsaved edits must be saved before continuing.
  const dirty =
    !!activeCase &&
    !!editData &&
    (JSON.stringify(editData) !== JSON.stringify(activeCase.extracted_data) ||
      editVictimName !== activeCase.victim_name ||
      editVictimContact !== activeCase.victim_contact ||
      editFamilyName !== activeCase.family_contact_name ||
      editFamilyChatId !== activeCase.family_telegram_chat_id);
  const continueHint = clarifying
    ? "Jawab klarifikasi AI dulu sebelum lanjut."
    : dirty
      ? "Ada perubahan belum disimpan. Simpan di tab Data bukti dulu."
      : null;

  const channelsReady = selectedChannelCount > 0;
  const approveDisabled =
    approving || !channelsReady || clarifying || !confirmChecked;
  const approveHint = clarifying
    ? "Selesaikan klarifikasi di langkah Periksa dulu."
    : !channelsReady && !confirmChecked
      ? "Pilih minimal satu tujuan dan centang persetujuan."
      : !channelsReady
        ? "Pilih minimal satu tujuan laporan."
        : !confirmChecked
          ? "Centang pernyataan persetujuan di atas."
          : null;

  const introIncomplete = userStory.trim().length === 0 && uploads.length === 0;
  const storyTooShort = userStory.trim().length < 5;

  const checklistTotal = activeCase?.recovery_checklist.length ?? 0;
  const checklistDone =
    activeCase?.recovery_checklist.filter((i) => i.completed).length ?? 0;
  const checklistPct =
    checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  const filteredAudit =
    auditFilter === "all"
      ? auditEvents
      : auditEvents.filter((ev) => ev.actor === auditFilter);

  const reviewTitle = clarifying
    ? "Jawab klarifikasi AI"
    : currentStep === 4
      ? "Setujui pengiriman"
      : "Periksa data";
  const reviewSubtitle = clarifying
    ? "Isi jawaban agar nomor rekening dan nominal akurat tanpa tebakan."
    : currentStep === 4
      ? "Tinjau ringkasan, pilih tujuan, lalu setujui. Tidak ada yang dikirim tanpa persetujuan Anda."
      : "Koreksi data yang keliru sebelum menyetujui pengiriman.";

  // Case summary shown beside steps 3 and 4 on desktop, stacked below on mobile.
  const sideSummary = activeCase && (
    <>
      {(() => {
        const tone = riskTone(activeCase.risk_assessment.level);
        return (
          <section
            className={`rounded-2xl border p-5 shadow-subtle space-y-4 ${tone.bg} ${tone.border}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium ${tone.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                Risiko {activeCase.risk_assessment.level.toLowerCase()}
              </span>
              <RoleBadge actor="system" />
            </div>

            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-1 tabular-nums">
                <span
                  className={`text-4xl font-medium tracking-tight font-mono ${tone.text}`}
                >
                  {activeCase.risk_assessment.score}
                </span>
                <span className="text-sm font-mono text-ink-muted">/ 100</span>
              </div>
              {activeCase.risk_assessment.isWithinGoldenHour && (
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-signal bg-signal-soft px-2.5 py-1 rounded border border-signal-border tabular-nums">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {activeCase.risk_assessment.goldenHourRemainingMinutes} mnt tersisa
                </div>
              )}
            </div>

            <div className="h-1.5 w-full rounded-full bg-raised overflow-hidden">
              <div
                className={`h-full rounded-full motion-safe:transition-[width] duration-300 ${tone.bar}`}
                style={{ width: `${activeCase.risk_assessment.score}%` }}
              />
            </div>

            <p className="text-sm font-medium text-ink">
              {activeCase.risk_assessment.headline}
            </p>

            <ul className="divide-y divide-line border-t border-line">
              {activeCase.risk_assessment.factors.map((f) => (
                <li
                  key={f.code}
                  className="text-xs text-ink-secondary flex items-center justify-between gap-3 py-2"
                >
                  <span>{f.label}</span>
                  <span className="font-mono font-medium text-ink tabular-nums shrink-0">
                    +{f.points}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })()}

      <section
        className={`rounded-2xl border p-4 shadow-subtle space-y-2.5 ${
          activeCase.registry_matches.length > 0
            ? "border-signal-border bg-signal-soft/60"
            : "border-positive-border bg-positive-soft/50"
        }`}
      >
        <div className="flex items-center gap-2 text-sm font-medium">
          {activeCase.registry_matches.length > 0 ? (
            <>
              <ShieldAlert className="h-4 w-4 text-signal shrink-0" strokeWidth={1.5} />
              <span className="text-signal">
                Identitas ditemukan di Buku Catatan Penipu
              </span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4 text-positive shrink-0" strokeWidth={1.5} />
              <span className="text-positive">
                Belum tercatat di Buku Catatan Penipu
              </span>
            </>
          )}
        </div>
        {activeCase.registry_matches.length > 0 ? (
          <div className="space-y-2">
            {activeCase.registry_matches.map((m) => (
              <div
                key={m.record.id}
                className="rounded-xl bg-surface border border-line p-3 text-xs space-y-1"
              >
                <div className="font-medium text-ink tabular-nums">
                  {m.record.category} · {m.record.report_count}x dilaporkan
                </div>
                <div className="text-ink-secondary">{m.summary}</div>
                {m.record.alias_name && (
                  <div className="text-ink-muted">
                    Alias:{" "}
                    <span className="text-ink font-medium">{m.record.alias_name}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-secondary">
            Pelaku mungkin memakai rekening baru. Laporkan segera agar korban berikutnya tercegah.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4 shadow-subtle space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
            <span className="font-medium text-sm text-ink">Surat laporan PDF</span>
          </div>
          <RoleBadge actor="system" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPdfOpen(true)}
            className="btn-press inline-flex items-center justify-center gap-1.5 h-11 rounded-lg border border-line-strong bg-surface hover:bg-raised text-sm font-medium text-ink"
          >
            <Eye className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
            Pratinjau
          </button>
          <a
            href={pdfUrl}
            download={pdfName}
            className="btn-press inline-flex items-center justify-center gap-1.5 h-11 rounded-lg bg-ink hover:bg-ink/90 text-sm font-medium text-surface"
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            Unduh PDF
          </a>
        </div>
      </section>
    </>
  );

  return (
    <div className="space-y-6 animate-enter">
      {!activeCase && !analyzing && (
        <header className="max-w-2xl space-y-2">
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-ink leading-[1.15]">
            Tanggap darurat penipuan digital
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
            Unggah bukti transfer atau tangkapan layar chat. Sistem membaca bukti dan memeriksa database penipu, lalu menyusun surat PDF. Tidak ada yang dikirim sebelum Anda setujui.
          </p>
        </header>
      )}

      <nav
        aria-label="Tahapan laporan"
        className="grid grid-cols-5 gap-1 sm:gap-2 rounded-xl border border-line bg-surface p-1.5 sm:p-2"
      >
        {STEPS.map((step) => {
          const done = currentStep > step.num;
          const current = currentStep === step.num;
          return (
            <div
              key={step.num}
              aria-current={current ? "step" : undefined}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-lg px-1 sm:px-3 min-h-11 py-1.5 text-xs sm:text-sm transition-colors ${
                current
                  ? "bg-raised text-ink font-medium"
                  : done
                    ? "text-positive"
                    : "text-ink-muted"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-mono tabular-nums shrink-0 ${
                  current
                    ? "bg-ink text-surface"
                    : done
                      ? "bg-positive-soft border border-positive-border text-positive"
                      : "bg-raised border border-line text-ink-muted"
                }`}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={2} /> : step.num}
              </span>
              <span className="truncate max-w-full">{step.label}</span>
            </div>
          );
        })}
      </nav>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-signal-border bg-signal-soft px-4 py-3 text-sm text-signal flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-xl border border-positive-border bg-positive-soft px-4 py-3 text-sm text-ink flex items-start gap-2.5"
        >
          <ShieldCheck className="h-4 w-4 text-positive mt-0.5 shrink-0" strokeWidth={1.5} />
          <span>{notice}</span>
        </div>
      )}

      {/* STEP 1-2: CERITA & BUKTI */}
      {!activeCase && !analyzing && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAnalyze}
            className="lg:col-span-8 bg-surface border border-line rounded-2xl p-5 sm:p-8 space-y-6 shadow-subtle"
          >
            {intakeStep === 1 ? (
              <>
                <div className="space-y-1">
                  <h2 className="text-lg font-medium text-ink">Ceritakan kejadiannya</h2>
                  <p className="text-sm text-ink-muted">
                    Tulis dengan bahasa Anda sendiri. Nominal, nomor rekening, dan jam transaksi sangat membantu.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="user-story" className="text-sm font-medium text-ink">
                      Apa yang terjadi?
                    </label>
                    <span className="text-xs font-mono text-ink-muted tabular-nums">
                      {userStory.length} karakter
                    </span>
                  </div>
                  <textarea
                    id="user-story"
                    rows={8}
                    value={userStory}
                    onChange={(e) => setUserStory(e.target.value)}
                    placeholder="Contoh: Transfer Rp 4.500.000 ke BCA 884012349901 a.n. Budi Santoso melalui arahan CS palsu di WhatsApp 081299887766"
                    className="w-full rounded-lg border border-line-strong bg-surface px-3.5 py-3 text-base sm:text-sm text-ink placeholder:text-ink-muted/70 focus:border-ink focus:outline-none transition-colors leading-relaxed"
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setDemoOpen((open) => !open)}
                    aria-expanded={demoOpen}
                    aria-controls="demo-list"
                    className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-line-strong bg-surface hover:bg-raised px-4 text-sm font-medium text-ink"
                  >
                    Coba skenario demo
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntakeStep(2)}
                    className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg bg-ink hover:bg-ink/90 text-surface px-5 text-sm font-medium"
                  >
                    Lanjut ke bukti
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>

                {demoOpen && (
                  <div id="demo-list" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {DEMO_SCENARIOS.map((demo) => {
                      const isSelected = selectedDemoId === demo.id;
                      return (
                        <button
                          key={demo.id}
                          type="button"
                          onClick={() => applyDemoScenario(demo)}
                          className={`btn-press w-full text-left rounded-xl border p-3.5 min-h-11 ${
                            isSelected
                              ? "border-ink bg-raised"
                              : "border-line bg-surface hover:bg-raised/60 hover:border-line-strong"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-mono text-ink-muted">{demo.badge}</span>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 text-positive" strokeWidth={2} />
                            )}
                          </div>
                          <div className="font-medium text-sm text-ink">{demo.title}</div>
                          <p className="text-xs text-ink-secondary mt-1 leading-snug">
                            {demo.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-lg font-medium text-ink">
                      Unggah bukti transfer atau chat
                    </h2>
                    <p className="text-sm text-ink-muted">
                      Maksimal 4 gambar. PNG, JPG, atau WebP hingga 6 MB per file.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-ink-muted tabular-nums shrink-0">
                    {uploads.length}/4 gambar
                  </span>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  aria-disabled={uploads.length >= 4}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (uploads.length < 4) handleFilesSelected(e.dataTransfer.files);
                  }}
                  onClick={() => {
                    if (uploads.length < 4) fileInputRef.current?.click();
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && uploads.length < 4) {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`rounded-xl border border-dashed px-5 py-10 text-center transition-colors min-h-11 ${
                    uploads.length >= 4 ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                  } ${
                    dragActive
                      ? "border-ink bg-raised"
                      : "border-line-strong bg-canvas hover:bg-raised/70"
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
                  <Upload className="h-6 w-6 text-ink-muted mx-auto mb-3" strokeWidth={1.5} />
                  <p className="text-sm font-medium text-ink">
                    {uploads.length >= 4
                      ? "Batas 4 gambar sudah tercapai"
                      : "Unggah bukti transfer atau chat"}
                  </p>
                  <p className="text-xs text-ink-muted mt-1">
                    {uploads.length >= 4
                      ? "Hapus salah satu gambar untuk menambah"
                      : "Pilih gambar atau seret ke area ini"}
                  </p>
                </div>

                {uploads.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {uploads.map((file, idx) => (
                      <div
                        key={`${file.name}-${idx}`}
                        className="relative rounded-lg overflow-hidden border border-line bg-raised"
                      >
                        <img
                          src={file.dataUrl}
                          alt={file.name}
                          className="h-28 sm:h-24 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setUploads((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="btn-press absolute top-1 right-1 flex h-11 w-11 items-center justify-center rounded-lg bg-ink/85 text-surface hover:bg-signal"
                          aria-label="Hapus gambar bukti"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                        <div className="px-2 py-1 text-xs text-ink-secondary truncate bg-surface border-t border-line">
                          {file.name}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <details className="rounded-xl border border-line bg-canvas px-4 py-2">
                  <summary className="cursor-pointer min-h-11 flex items-center text-sm font-medium text-ink">
                    Data pelapor &amp; keluarga (opsional)
                  </summary>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 pb-4">
                    <Field label="Nama pelapor">
                      <input
                        type="text"
                        value={victimName}
                        onChange={(e) => setVictimName(e.target.value)}
                        placeholder="Rina Kartika"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Nomor HP atau email pelapor">
                      <input
                        type="text"
                        value={victimContact}
                        onChange={(e) => setVictimContact(e.target.value)}
                        placeholder="081355443322"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Nama kontak keluarga">
                      <input
                        type="text"
                        value={familyContactName}
                        onChange={(e) => setFamilyContactName(e.target.value)}
                        placeholder="Kak Andi"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Telegram Chat ID keluarga (opsional)">
                      <input
                        type="text"
                        value={familyTelegramChatId}
                        onChange={(e) => setFamilyTelegramChatId(e.target.value)}
                        placeholder="Gunakan default dari .env"
                        className={`${inputClass} font-mono`}
                      />
                    </Field>
                  </div>
                </details>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIntakeStep(1)}
                    className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-line-strong bg-surface hover:bg-raised px-4 text-sm font-medium text-ink"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                    Kembali
                  </button>
                  <div className="flex flex-col sm:items-end gap-1.5">
                    <button
                      type="submit"
                      disabled={introIncomplete}
                      className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg bg-ink hover:bg-ink/90 disabled:bg-line-strong disabled:text-ink-muted text-surface px-5 text-sm font-medium"
                    >
                      <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
                      Analisis bukti &amp; susun surat
                    </button>
                    {(introIncomplete || storyTooShort) && (
                      <p className="text-xs text-caution">
                        {introIncomplete
                          ? "Unggah bukti atau tulis kejadian dulu."
                          : "Kronologi perlu minimal satu kalimat. Kembali ke langkah Cerita."}
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </form>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-line bg-surface p-5 space-y-2 shadow-subtle">
              <div className="flex items-center gap-2 text-sm font-medium text-ink">
                <Hand className="h-4 w-4 text-positive" strokeWidth={1.5} />
                Kendali tetap di Anda
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                AI tidak mengirim laporan sendiri dan tidak menebak nominal yang buram. AI bertanya bila ragu, dan setiap laporan menunggu persetujuan Anda.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* ANALYZING */}
      {analyzing && (
        <section className="bg-surface border border-line rounded-2xl p-6 sm:p-8 shadow-subtle max-w-3xl mx-auto space-y-6 animate-enter">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-raised border border-line flex items-center justify-center shrink-0">
              <Loader2
                className="h-5 w-5 text-ink motion-safe:animate-spin"
                strokeWidth={1.5}
              />
            </div>
            <div>
              <h2 className="text-lg font-medium text-ink">Membaca bukti dan menyusun data</h2>
              <p className="text-sm text-ink-secondary">
                Ekstraksi AI dipisah dari kalkulasi deterministik agar data tetap akurat
              </p>
            </div>
          </div>
          <TaskPlanList items={ANALYZING_STEPS} />
        </section>
      )}

      {/* STEP 3-4: PERIKSA & SETUJUI */}
      {reviewing && editData && activeCase && (
        <div className="space-y-6 animate-enter">
          <div
            className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface ${
              clarifying ? "border-caution-border" : "border-line-strong"
            }`}
          >
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyValue("ticket", activeCase.ticket_number)}
                  className="btn-press inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 sm:h-7 font-mono text-xs font-medium px-2.5 rounded bg-raised border border-line text-ink hover:border-ink"
                  title="Salin nomor tiket"
                >
                  {activeCase.ticket_number}
                  {copiedKey === "ticket" ? (
                    <Check className="h-3 w-3 text-positive" strokeWidth={2} />
                  ) : (
                    <Copy className="h-3 w-3 text-ink-muted" strokeWidth={1.5} />
                  )}
                </button>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded border ${statusTone(activeCase.status)}`}
                >
                  {statusLabel(activeCase.status)}
                </span>
                <span className="text-xs font-mono text-ink-muted">
                  {activeCase.ai_provider}
                </span>
              </div>
              <div className="flex items-start gap-3">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    clarifying
                      ? "bg-caution-soft border-caution-border text-caution"
                      : "bg-raised border-line text-ink"
                  }`}
                >
                  {clarifying ? (
                    <HelpCircle className="h-5 w-5" strokeWidth={1.5} />
                  ) : currentStep === 4 ? (
                    <Send className="h-5 w-5" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-5 w-5" strokeWidth={1.5} />
                  )}
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-lg font-medium text-ink">{reviewTitle}</h2>
                  <p className="text-sm text-ink-secondary">{reviewSubtitle}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={resetAll}
              className="btn-press inline-flex items-center justify-center gap-1.5 h-11 sm:h-9 rounded-lg border border-line-strong bg-surface px-3.5 text-xs font-medium text-ink hover:bg-raised shrink-0 self-start sm:self-center"
            >
              <RotateCcw className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
              Laporan baru
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              {/* Clarification: blocks progression until answered and saved */}
              {clarifying && activeCase.clarification_questions.length > 0 && (
                <section className="rounded-2xl border border-caution-border bg-surface p-5 sm:p-6 shadow-subtle space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-medium text-ink flex items-center gap-2 text-sm">
                        <MessageSquareWarning className="h-4 w-4 text-caution" strokeWidth={1.5} />
                        Klarifikasi dari AI Agent
                      </h3>
                      <p className="text-xs text-ink-secondary mt-1 tabular-nums">
                        Kejelasan bukti:{" "}
                        <span className="font-mono font-medium text-caution">
                          {Math.round(activeCase.extracted_data.clarityScore * 100)}%
                        </span>{" "}
                        — {activeCase.extracted_data.aiNotes}
                      </p>
                    </div>
                    <RoleBadge actor="ai_agent" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeCase.clarification_questions.map((q) => (
                      <div
                        key={q.field}
                        className="rounded-xl border border-line bg-canvas p-4 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="block text-sm font-medium text-ink">
                            {q.question}
                          </label>
                          <span className="shrink-0 rounded border border-caution-border bg-caution-soft px-1.5 py-0.5 text-[11px] font-medium text-caution">
                            Perlu diisi
                          </span>
                        </div>
                        <p className="text-xs text-ink-muted">{q.reason}</p>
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
                          className={`${inputClass} mt-1`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleCancelCase}
                      disabled={cancelling}
                      className="btn-press inline-flex items-center justify-center gap-1.5 h-11 rounded-lg border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-raised"
                    >
                      {cancelling ? (
                        <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" strokeWidth={1.5} />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                      )}
                      Batalkan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevise(true)}
                      disabled={revising}
                      className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg bg-ink hover:bg-ink/90 text-surface px-4 text-sm font-medium"
                    >
                      {revising ? (
                        <Loader2 className="h-4 w-4 motion-safe:animate-spin" strokeWidth={1.5} />
                      ) : (
                        <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                      )}
                      Simpan jawaban &amp; buat surat PDF
                    </button>
                  </div>
                </section>
              )}

              {currentStep === 3 && (
                <>
                  <div
                    role="tablist"
                    aria-label="Detail verifikasi"
                    className="flex flex-wrap rounded-lg border border-line bg-surface p-1 gap-1"
                  >
                    {[
                      { key: "data" as const, label: "Data bukti" },
                      { key: "letter" as const, label: "Draf surat" },
                      { key: "plan" as const, label: `Daftar kerja (${activeCase.task_plan.length})` },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        role="tab"
                        aria-selected={reviewTab === tab.key}
                        type="button"
                        onClick={() => setReviewTab(tab.key)}
                        className={`btn-press min-h-11 sm:min-h-0 sm:h-8 flex-1 sm:flex-none rounded-md px-3 text-sm sm:text-xs font-medium tabular-nums ${
                          reviewTab === tab.key
                            ? "bg-ink text-surface"
                            : "text-ink-secondary hover:bg-raised hover:text-ink"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {reviewTab === "data" && (
                    <section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-subtle space-y-5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="font-medium text-ink text-sm">Data transaksi</h3>
                          <p className="text-xs text-ink-muted mt-0.5">
                            Pastikan rekening dan nominal sesuai bukti asli
                          </p>
                        </div>
                        <RoleBadge actor="human" />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label={fieldLabelID("bankName")} flagged={needsFill("bankName")}>
                          <input
                            type="text"
                            value={editData.bankName}
                            onChange={(e) => patchData({ bankName: e.target.value })}
                            className={inputClass}
                          />
                        </Field>
                        <Field label={fieldLabelID("accountNumber")} flagged={needsFill("accountNumber")}>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={editData.accountNumber}
                            onChange={(e) =>
                              patchData({
                                accountNumber: e.target.value.replace(/[^\d]/g, ""),
                              })
                            }
                            className={`${inputClass} font-mono tabular-nums`}
                          />
                        </Field>
                        <Field label={fieldLabelID("amount")} flagged={needsFill("amount")}>
                          <input
                            type="number"
                            value={editData.amount ?? ""}
                            onChange={(e) =>
                              patchData({
                                amount: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            className={`${inputClass} font-mono tabular-nums`}
                          />
                        </Field>
                        <Field label={fieldLabelID("transactionDate")} flagged={needsFill("transactionDate")}>
                          <input
                            type="date"
                            value={editData.transactionDate}
                            onChange={(e) => patchData({ transactionDate: e.target.value })}
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      <details
                        open={clarifying}
                        className="rounded-xl border border-line bg-canvas px-4 py-2"
                      >
                        <summary className="cursor-pointer min-h-11 flex items-center text-sm font-medium text-ink">
                          Data lain &amp; kontak
                        </summary>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 pb-4">
                          <Field label={fieldLabelID("accountHolder")} flagged={needsFill("accountHolder")}>
                            <input
                              type="text"
                              value={editData.accountHolder}
                              onChange={(e) => patchData({ accountHolder: e.target.value })}
                              className={inputClass}
                            />
                          </Field>
                          <Field label={`${fieldLabelID("transactionTime")} (WIB)`} flagged={needsFill("transactionTime")}>
                            <input
                              type="time"
                              value={editData.transactionTime}
                              onChange={(e) => patchData({ transactionTime: e.target.value })}
                              className={`${inputClass} tabular-nums`}
                            />
                          </Field>
                          <Field label={fieldLabelID("scammerPhone")} flagged={needsFill("scammerPhone")}>
                            <input
                              type="text"
                              value={editData.scammerPhone}
                              onChange={(e) => patchData({ scammerPhone: e.target.value })}
                              className={`${inputClass} font-mono`}
                            />
                          </Field>
                          <Field label={fieldLabelID("referenceNumber")} flagged={needsFill("referenceNumber")}>
                            <input
                              type="text"
                              value={editData.referenceNumber}
                              onChange={(e) => patchData({ referenceNumber: e.target.value })}
                              className={`${inputClass} font-mono`}
                            />
                          </Field>
                          <Field
                            label={fieldLabelID("phishingUrl")}
                            flagged={needsFill("phishingUrl")}
                            className="sm:col-span-2 space-y-1.5"
                          >
                            <input
                              type="text"
                              value={editData.phishingUrl}
                              onChange={(e) => patchData({ phishingUrl: e.target.value })}
                              placeholder="Kosongkan jika tidak ada tautan palsu"
                              className={`${inputClass} font-mono`}
                            />
                          </Field>
                          <Field
                            label={fieldLabelID("chronology")}
                            flagged={needsFill("chronology")}
                            className="sm:col-span-2 space-y-1.5"
                          >
                            <textarea
                              rows={3}
                              value={editData.chronology}
                              onChange={(e) => patchData({ chronology: e.target.value })}
                              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-sm text-ink focus:border-ink focus:outline-none transition-colors"
                            />
                          </Field>
                          <Field label="Nama pelapor">
                            <input
                              type="text"
                              value={editVictimName}
                              onChange={(e) => setEditVictimName(e.target.value)}
                              className={inputClass}
                            />
                          </Field>
                          <Field label="Kontak pelapor">
                            <input
                              type="text"
                              value={editVictimContact}
                              onChange={(e) => setEditVictimContact(e.target.value)}
                              className={inputClass}
                            />
                          </Field>
                          <Field label="Nama kontak keluarga">
                            <input
                              type="text"
                              value={editFamilyName}
                              onChange={(e) => setEditFamilyName(e.target.value)}
                              className={inputClass}
                            />
                          </Field>
                          <Field label="Telegram Chat ID keluarga">
                            <input
                              type="text"
                              value={editFamilyChatId}
                              onChange={(e) => setEditFamilyChatId(e.target.value)}
                              placeholder="Opsional (default .env)"
                              className={`${inputClass} font-mono`}
                            />
                          </Field>
                        </div>
                      </details>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRevise(false)}
                          disabled={revising}
                          className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-line-strong bg-surface hover:bg-raised text-ink px-4 text-sm font-medium"
                        >
                          {revising ? (
                            <Loader2 className="h-4 w-4 motion-safe:animate-spin" strokeWidth={1.5} />
                          ) : (
                            <RefreshCw className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                          )}
                          Simpan &amp; buat ulang surat
                        </button>
                      </div>
                    </section>
                  )}

                  {reviewTab === "letter" && (
                    <section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-subtle space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="font-medium text-ink text-sm">Draf surat laporan</h3>
                          <p className="text-xs text-ink-muted mt-0.5">
                            Teks yang akan dimuat di dokumen PDF resmi
                          </p>
                        </div>
                        <RoleBadge actor="ai_agent" />
                      </div>
                      <div className="rounded-xl bg-canvas border border-line p-5 text-sm text-ink leading-relaxed whitespace-pre-wrap">
                        {activeCase.report_narrative}
                      </div>
                    </section>
                  )}

                  {reviewTab === "plan" && (
                    <section className="space-y-3">
                      <TaskPlanList items={activeCase.task_plan} />
                    </section>
                  )}

                  <div className="rounded-2xl border border-line-strong bg-surface p-4 sm:p-5 shadow-float space-y-2">
                    <button
                      type="button"
                      onClick={() => setReviewStep(4)}
                      disabled={clarifying || dirty}
                      aria-describedby={continueHint ? "continue-hint" : undefined}
                      className="btn-press w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-ink hover:bg-ink/90 disabled:bg-line-strong disabled:text-ink-muted text-surface font-medium text-sm"
                    >
                      Lanjut ke persetujuan
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                    {continueHint && (
                      <p id="continue-hint" className="text-xs text-caution">
                        {continueHint}
                      </p>
                    )}
                  </div>
                </>
              )}

              {currentStep === 4 && (
                <>
                  <section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-subtle space-y-4">
                    <h3 className="font-medium text-ink text-sm">Ringkasan data</h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-line bg-canvas p-4">
                        <dt className="text-xs text-ink-muted">Nominal</dt>
                        <dd className="mt-1 font-mono text-lg font-medium text-ink tabular-nums">
                          {formatRupiah(editData.amount)}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-line bg-canvas p-4">
                        <dt className="text-xs text-ink-muted">Rekening tujuan</dt>
                        <dd className="mt-1 font-mono text-lg font-medium text-ink tabular-nums break-all">
                          {editData.accountNumber || "-"}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-line bg-canvas p-4">
                        <dt className="text-xs text-ink-muted">Bank</dt>
                        <dd className="mt-1 text-sm font-medium text-ink">
                          {editData.bankName || "-"}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-line bg-canvas p-4">
                        <dt className="text-xs text-ink-muted">Tanggal transaksi</dt>
                        <dd className="mt-1 text-sm font-medium text-ink">
                          {formatDateID(editData.transactionDate)}
                          {editData.transactionTime ? `, ${editData.transactionTime} WIB` : ""}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-subtle space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-medium text-ink text-sm">Pilih tujuan laporan</h3>
                      <span className="text-xs font-mono text-ink-muted tabular-nums">
                        {selectedChannelCount} dipilih
                      </span>
                    </div>

                    <div className="space-y-2">
                      {[
                        {
                          key: "bank" as const,
                          label: `Unit Anti-Fraud ${editData.bankName || "Bank"}`,
                          sub: "Simulasi endpoint bank untuk penahanan dana",
                          icon: Landmark,
                        },
                        {
                          key: "iasc" as const,
                          label: "IASC / OJK",
                          sub: "Simulasi laporan lintas bank",
                          icon: Building2,
                        },
                        {
                          key: "komdigi" as const,
                          label: "Komdigi (aduan tautan)",
                          sub: editData.phishingUrl
                            ? "Disarankan karena tautan palsu terdeteksi"
                            : "Opsional tanpa tautan phishing",
                          icon: GlobeLock,
                        },
                        {
                          key: "telegram" as const,
                          label: "Telegram keluarga",
                          sub: editFamilyName
                            ? `Pesan darurat untuk ${editFamilyName} via Telegram Bot API`
                            : "Pesan darurat via Telegram Bot API",
                          icon: HeartHandshake,
                        },
                      ].map(({ key, label, sub, icon: Icon }) => (
                        <label
                          key={key}
                          className={`flex items-start gap-3 rounded-xl border p-3.5 min-h-11 cursor-pointer transition-colors ${
                            channels[key]
                              ? "border-ink/40 bg-raised/60"
                              : "border-line bg-surface hover:bg-raised/50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={channels[key]}
                            onChange={(e) =>
                              setChannels((prev) => ({
                                ...prev,
                                [key]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 h-5 w-5 accent-ink rounded shrink-0"
                          />
                          <Icon className="h-4 w-4 text-ink-muted mt-0.5 shrink-0" strokeWidth={1.5} />
                          <div className="text-xs leading-snug">
                            <div className="font-medium text-sm text-ink">{label}</div>
                            <div className="text-ink-muted mt-0.5">{sub}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </section>

                  <section className="bg-surface border border-line-strong rounded-2xl p-5 sm:p-6 shadow-float space-y-4">
                    <label className="flex items-start gap-3 rounded-xl bg-canvas border border-line p-4 min-h-11 text-sm text-ink cursor-pointer leading-relaxed">
                      <input
                        type="checkbox"
                        checked={confirmChecked}
                        onChange={(e) => setConfirmChecked(e.target.checked)}
                        className="mt-0.5 h-5 w-5 accent-ink rounded shrink-0"
                      />
                      <span>Saya sudah memeriksa data ini dan menyetujui pengiriman.</span>
                    </label>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={handleApproveDispatch}
                        disabled={approveDisabled}
                        aria-describedby={approveHint ? "approve-hint" : undefined}
                        className="btn-press w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-positive hover:bg-[#166534] disabled:bg-line-strong disabled:text-ink-muted text-surface font-medium text-sm"
                      >
                        {approving ? (
                          <Loader2 className="h-4 w-4 motion-safe:animate-spin" strokeWidth={1.5} />
                        ) : (
                          <Send className="h-4 w-4" strokeWidth={1.5} />
                        )}
                        Setuju &amp; kirim laporan
                      </button>
                      {approveHint && (
                        <p id="approve-hint" className="text-xs text-caution">
                          {approveHint}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-between">
                      <button
                        type="button"
                        onClick={() => setReviewStep(3)}
                        disabled={approving}
                        className="btn-press inline-flex items-center justify-center gap-1.5 h-11 rounded-lg border border-line-strong bg-surface hover:bg-raised px-4 text-sm font-medium text-ink"
                      >
                        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                        Kembali periksa
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelCase}
                        disabled={cancelling || approving}
                        className="btn-press inline-flex items-center justify-center gap-1.5 h-11 rounded-lg border border-line-strong bg-surface hover:bg-signal-soft hover:border-signal-border hover:text-signal px-4 text-sm font-medium text-ink-secondary"
                      >
                        {cancelling ? (
                          <Loader2 className="h-4 w-4 motion-safe:animate-spin" strokeWidth={1.5} />
                        ) : (
                          <XCircle className="h-4 w-4" strokeWidth={1.5} />
                        )}
                        Batalkan
                      </button>
                    </div>
                  </section>
                </>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">{sideSummary}</div>
          </div>
        </div>
      )}

      {/* STEP 5: KIRIM (dispatched) */}
      {activeCase && finished && (
        <div className="space-y-6 animate-enter">
          <section className="rounded-2xl border border-positive-border bg-surface p-6 sm:p-8 shadow-subtle">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 rounded border border-positive-border bg-positive-soft px-2.5 py-0.5 text-xs font-medium text-positive">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Terkirim atas izin pelapor
                </div>
                <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-ink">
                  Laporan terkirim
                </h2>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Disetujui oleh{" "}
                  <span className="font-medium text-ink">{activeCase.approved_by}</span>{" "}
                  pada {formatDateTimeID(activeCase.approved_at)}. Simpan nomor tiket dan PDF sebagai bukti.
                </p>
                <Link
                  href="/riwayat"
                  className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-ink underline underline-offset-4"
                >
                  Lihat riwayat laporan
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Link>
              </div>

              <div className="rounded-xl bg-canvas border border-line p-5 shrink-0 space-y-4 w-full md:w-72">
                <div className="text-xs text-ink-muted">Nomor tiket</div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-lg font-medium text-ink tabular-nums break-all">
                    {activeCase.ticket_number}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyValue("ticket_done", activeCase.ticket_number)}
                    className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-surface hover:bg-raised text-ink-muted hover:text-ink"
                    title="Salin nomor tiket"
                    aria-label="Salin nomor tiket"
                  >
                    {copiedKey === "ticket_done" ? (
                      <Check className="h-4 w-4 text-positive" strokeWidth={2} />
                    ) : (
                      <Copy className="h-4 w-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={pdfUrl}
                    download={pdfName}
                    className="btn-press inline-flex items-center justify-center gap-1.5 h-11 rounded-lg bg-ink hover:bg-ink/90 text-surface font-medium px-3 text-sm"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.5} />
                    Unduh PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => setPdfOpen(true)}
                    className="btn-press inline-flex items-center justify-center gap-1.5 h-11 rounded-lg border border-line-strong bg-surface hover:bg-raised text-ink font-medium px-3 text-sm"
                  >
                    <Eye className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                    Lihat PDF
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-6 bg-surface border border-line rounded-2xl p-6 shadow-subtle space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium text-ink text-sm tabular-nums">
                  Bukti pengiriman ({dispatchLogs.length})
                </h3>
                <Link
                  href="/mock-inbox"
                  className="text-xs font-medium text-ink-secondary hover:text-ink underline underline-offset-4"
                >
                  Buka inbox instansi
                </Link>
              </div>
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                {dispatchLogs.map((log) => (
                  <div key={log.id} className="p-4 space-y-1.5 bg-surface">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-ink">{log.recipient_name}</span>
                      <span className="text-xs font-mono text-ink-muted">
                        {log.delivery_mode === "telegram_live"
                          ? "Telegram live"
                          : log.delivery_mode === "telegram_simulated"
                            ? "Telegram simulasi"
                            : "Mock endpoint"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs text-ink-muted">
                      <span>Ref: {log.reference_number}</span>
                      <button
                        type="button"
                        onClick={() => copyValue(`ref_${log.id}`, log.reference_number)}
                        className="btn-press flex h-11 w-11 -my-3 -mr-3 items-center justify-center rounded hover:bg-raised text-ink-muted hover:text-ink"
                        title="Salin nomor referensi"
                        aria-label="Salin nomor referensi"
                      >
                        {copiedKey === `ref_${log.id}` ? (
                          <Check className="h-3.5 w-3.5 text-positive" strokeWidth={2} />
                        ) : (
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {log.response_summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 bg-surface border border-line rounded-2xl p-6 shadow-subtle space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium text-ink text-sm">
                    Checklist pemulihan &amp; pencegahan
                  </h3>
                  <span className="text-xs font-mono text-ink-muted tabular-nums">
                    {checklistDone}/{checklistTotal} selesai
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-raised overflow-hidden">
                  <div
                    className="h-full rounded-full bg-positive motion-safe:transition-[width] duration-300"
                    style={{ width: `${checklistPct}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                {activeCase.recovery_checklist.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 min-h-11 cursor-pointer transition-colors ${
                      item.completed
                        ? "border-positive-border bg-positive-soft/40"
                        : "border-line bg-surface hover:bg-raised/50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={(e) => handleToggleChecklist(item.id, e.target.checked)}
                      className="mt-0.5 h-5 w-5 accent-positive rounded shrink-0"
                    />
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-medium text-sm ${
                            item.completed ? "line-through text-ink-muted" : "text-ink"
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="text-xs font-mono text-ink-muted">
                          {item.priority.toLowerCase()}
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </section>
          </div>

          <section className="bg-surface border border-line rounded-2xl p-6 shadow-subtle space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-medium text-ink text-sm">Jejak audit tindakan</h3>
              <div className="flex flex-wrap gap-1">
                {[
                  { key: "all" as const, label: "Semua" },
                  { key: "ai_agent" as const, label: "AI Agent" },
                  { key: "system" as const, label: "Sistem" },
                  { key: "human" as const, label: "Pelapor" },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setAuditFilter(f.key)}
                    className={`btn-press h-11 sm:h-7 rounded-md px-3 sm:px-2.5 text-xs font-medium ${
                      auditFilter === f.key
                        ? "bg-ink text-surface"
                        : "bg-raised text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-line">
              {filteredAudit.map((ev) => (
                <div
                  key={ev.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <RoleBadge actor={ev.actor} />
                    <div>
                      <span className="font-medium text-ink">{ev.action}: </span>
                      <span className="text-ink-secondary">{ev.detail}</span>
                    </div>
                  </div>
                  <span className="text-ink-muted font-mono tabular-nums shrink-0">
                    {formatDateTimeID(ev.created_at)}
                  </span>
                </div>
              ))}
              {filteredAudit.length === 0 && (
                <div className="py-6 text-center text-xs text-ink-muted">
                  Tidak ada catatan untuk peran ini
                </div>
              )}
            </div>
          </section>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={resetAll}
              className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-line-strong bg-surface hover:bg-raised text-ink px-5 text-sm font-medium"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
              Buat laporan baru
            </button>
          </div>
        </div>
      )}

      {/* CANCELLED */}
      {activeCase && cancelled && (
        <section className="max-w-xl mx-auto rounded-2xl border border-line bg-surface p-8 text-center shadow-subtle space-y-4 animate-enter">
          <div className="h-12 w-12 rounded-xl bg-raised border border-line flex items-center justify-center mx-auto">
            <XCircle className="h-6 w-6 text-ink-muted" strokeWidth={1.5} />
          </div>
          <h2 className="text-xl font-medium text-ink">Pengiriman dibatalkan</h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Nomor tiket{" "}
            <span className="font-mono font-medium text-ink">{activeCase.ticket_number}</span>{" "}
            dihentikan. Tidak ada laporan yang dikirim ke bank, instansi, maupun keluarga.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="btn-press inline-flex items-center justify-center gap-2 h-11 rounded-lg bg-ink hover:bg-ink/90 text-surface px-5 text-sm font-medium"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            Mulai laporan baru
          </button>
        </section>
      )}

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
