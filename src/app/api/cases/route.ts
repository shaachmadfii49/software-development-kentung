import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  analyzeEvidenceWithAI,
  buildActionPlan,
  buildClarificationQuestions,
  draftReportNarrative,
} from "@/lib/ai/agent";
import { addAuditEvent, createCase, listCases } from "@/lib/db/store";
import { checkScamRegistry } from "@/lib/deterministic/registry";
import {
  buildDefaultRecoveryChecklist,
  calculateRiskAssessment,
} from "@/lib/deterministic/risk";
import { generateTicketNumber } from "@/lib/format";
import type { EvidenceFileMeta } from "@/types/scam";

const AnalyzeRequestSchema = z.object({
  userStory: z.string().min(5, "Ceritakan kejadian singkat minimal 5 karakter."),
  victimName: z.string().optional().default(""),
  victimContact: z.string().optional().default(""),
  familyContactName: z.string().optional().default(""),
  familyTelegramChatId: z.string().optional().default(""),
  evidenceFiles: z
    .array(
      z.object({
        name: z.string(),
        mimeType: z.string(),
        dataUrl: z.string(),
        kind: z.enum(["transfer_receipt", "chat_screenshot", "other"]).optional(),
      })
    )
    .optional()
    .default([]),
});

export async function GET() {
  try {
    const cases = await listCases();
    return NextResponse.json({ cases });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat kasus.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = AnalyzeRequestSchema.parse(body);

    const ticketNumber = generateTicketNumber();

    // 1. AI AGENT: Baca bukti foto + cerita panik
    const { data: extractedData, provider } = await analyzeEvidenceWithAI(
      input.userStory,
      input.evidenceFiles
    );

    // 2. SISTEM BIASA: Cek Buku Catatan Penipu (tanpa AI)
    const registryMatches = await checkScamRegistry(extractedData);

    // 3. SISTEM BIASA: Hitung skor bahaya & Golden Hour (tanpa AI)
    const riskAssessment = calculateRiskAssessment(extractedData, registryMatches);

    // 4. CEK ANTI-NGARANG: Apakah AI perlu bertanya dulu?
    const clarificationQuestions = buildClarificationQuestions(extractedData);
    const needsClarification = clarificationQuestions.length > 0;
    const status = needsClarification ? "NEEDS_CLARIFICATION" : "AWAITING_APPROVAL";

    // 5. Susun daftar kerja (Action Plan)
    const taskPlan = buildActionPlan({
      needsClarification,
      hasMatches: registryMatches.length > 0,
      hasPhishingUrl: Boolean(extractedData.phishingUrl),
      status,
    });

    // 6. AI merapikan narasi surat laporan (hanya dari fakta terverifikasi)
    const reportNarrative = await draftReportNarrative({
      ticketNumber,
      victimName: input.victimName,
      victimContact: input.victimContact,
      data: extractedData,
      matches: registryMatches,
      risk: riskAssessment,
    });

    const evidenceMeta: EvidenceFileMeta[] = input.evidenceFiles.map((f) => ({
      id: crypto.randomUUID(),
      name: f.name,
      mimeType: f.mimeType,
      size: Math.round((f.dataUrl.length * 3) / 4),
      kind: f.kind ?? "other",
    }));

    const selectedChannels = {
      bank: true,
      iasc: true,
      komdigi: Boolean(extractedData.phishingUrl),
      telegram: true,
    };

    const recoveryChecklist = buildDefaultRecoveryChecklist(extractedData);

    const created = await createCase({
      ticket_number: ticketNumber,
      status,
      ai_provider: provider,
      user_story: input.userStory,
      victim_name: input.victimName,
      victim_contact: input.victimContact,
      family_contact_name: input.familyContactName,
      family_telegram_chat_id: input.familyTelegramChatId,
      extracted_data: extractedData,
      task_plan: taskPlan,
      clarification_questions: clarificationQuestions,
      clarification_answers: {},
      registry_matches: registryMatches,
      risk_assessment: riskAssessment,
      report_narrative: reportNarrative,
      evidence_files: evidenceMeta,
      selected_channels: selectedChannels,
      recovery_checklist: recoveryChecklist,
      approved_at: null,
      approved_by: null,
      cancelled_at: null,
      dispatched_at: null,
    });

    await addAuditEvent({
      case_id: created.id,
      actor: "human",
      action: "Lapor Darurat Dimulai",
      detail: `Pelapor mengirim kronologi dan ${evidenceMeta.length} file bukti.`,
    });
    await addAuditEvent({
      case_id: created.id,
      actor: "ai_agent",
      action: "Ekstraksi Bukti & Rencana Kerja",
      detail: needsClarification
        ? `Provider: ${provider}. Bukti belum lengkap (skor kejelasan ${Math.round(extractedData.clarityScore * 100)}%) — AI berhenti dan mengajukan ${clarificationQuestions.length} pertanyaan klarifikasi.`
        : `Provider: ${provider}. Seluruh data inti berhasil diekstrak dengan skor kejelasan ${Math.round(extractedData.clarityScore * 100)}%.`,
    });
    await addAuditEvent({
      case_id: created.id,
      actor: "system",
      action: "Pencocokan Registry & Skor Bahaya",
      detail: `Ditemukan ${registryMatches.length} kecocokan di Buku Catatan Penipu. Skor bahaya: ${riskAssessment.score}/100 (${riskAssessment.level}).`,
    });

    return NextResponse.json({ caseRecord: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 }
      );
    }
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
