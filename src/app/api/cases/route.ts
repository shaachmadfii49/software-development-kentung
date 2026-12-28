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
  victimName: z.string().default(""),
  victimContact: z.string().default(""),
  familyContactName: z.string().default(""),
  familyTelegramChatId: z.string().default(""),
  evidenceFiles: z
    .array(
      z.object({
        name: z.string(),
        mimeType: z.string(),
        dataUrl: z.string(),
        kind: z.enum(["transfer_receipt", "chat_screenshot", "other"]).optional(),
      })
    )
    .default([]),
});

export async function GET() {
  try {
    return NextResponse.json({ cases: await listCases() });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat kasus.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const input = AnalyzeRequestSchema.parse(await req.json());
    const ticketNumber = generateTicketNumber();

    // AI hanya untuk ekstraksi bukti dan narasi; registry, skor, dan Golden Hour deterministik.
    const { data: extractedData, provider } = await analyzeEvidenceWithAI(
      input.userStory,
      input.evidenceFiles
    );
    const registryMatches = await checkScamRegistry(extractedData);
    const riskAssessment = calculateRiskAssessment(extractedData, registryMatches);

    // Anti-ngarang: AI bertanya dulu bila data belum jelas.
    const clarificationQuestions = buildClarificationQuestions(extractedData);
    const needsClarification = clarificationQuestions.length > 0;
    const status = needsClarification ? "NEEDS_CLARIFICATION" : "AWAITING_APPROVAL";

    const taskPlan = buildActionPlan({
      needsClarification,
      hasMatches: registryMatches.length > 0,
      hasPhishingUrl: Boolean(extractedData.phishingUrl),
      status,
    });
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
      selected_channels: {
        bank: true,
        iasc: true,
        komdigi: Boolean(extractedData.phishingUrl),
        telegram: true,
      },
      recovery_checklist: buildDefaultRecoveryChecklist(extractedData),
      approved_at: null,
      approved_by: null,
      cancelled_at: null,
      dispatched_at: null,
    });

    const clarity = Math.round(extractedData.clarityScore * 100);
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
        ? `Provider: ${provider}. Bukti belum lengkap (skor kejelasan ${clarity}%) — AI berhenti dan mengajukan ${clarificationQuestions.length} pertanyaan klarifikasi.`
        : `Provider: ${provider}. Seluruh data inti berhasil diekstrak dengan skor kejelasan ${clarity}%.`,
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
