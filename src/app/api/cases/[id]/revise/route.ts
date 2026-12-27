import { NextResponse } from "next/server";
import { z } from "zod";
import { buildActionPlan, draftReportNarrative } from "@/lib/ai/agent";
import { addAuditEvent, getCaseBundle, updateCase } from "@/lib/db/store";
import { checkScamRegistry } from "@/lib/deterministic/registry";
import {
  buildDefaultRecoveryChecklist,
  calculateRiskAssessment,
} from "@/lib/deterministic/risk";

const ReviseSchema = z.object({
  victimName: z.string().optional(),
  victimContact: z.string().optional(),
  familyContactName: z.string().optional(),
  familyTelegramChatId: z.string().optional(),
  clarificationAnswers: z.record(z.string()).optional(),
  extractedData: z
    .object({
      bankName: z.string().optional(),
      accountNumber: z.string().optional(),
      accountHolder: z.string().optional(),
      amount: z.number().nullable().optional(),
      transactionDate: z.string().optional(),
      transactionTime: z.string().optional(),
      scammerPhone: z.string().optional(),
      phishingUrl: z.string().optional(),
      scamPlatform: z.string().optional(),
      scamCategory: z.string().optional(),
      referenceNumber: z.string().optional(),
      chronology: z.string().optional(),
    })
    .optional(),
  selectedChannels: z
    .object({
      bank: z.boolean(),
      iasc: z.boolean(),
      komdigi: z.boolean(),
      telegram: z.boolean(),
    })
    .optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bundle = await getCaseBundle(id);
    if (!bundle) {
      return NextResponse.json({ error: "Kasus tidak ditemukan." }, { status: 404 });
    }
    const existing = bundle.caseRecord;

    if (existing.status === "DISPATCHED" || existing.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Kasus yang sudah dikirim atau dibatalkan tidak bisa diubah." },
        { status: 409 }
      );
    }

    const input = ReviseSchema.parse(await req.json());
    const mergedAnswers = {
      ...existing.clarification_answers,
      ...(input.clarificationAnswers ?? {}),
    };

    const nextData = {
      ...existing.extracted_data,
      ...(input.extractedData ?? {}),
    };

    // Apply clarification answers directly if provided
    if (mergedAnswers.bankName && !input.extractedData?.bankName) {
      nextData.bankName = mergedAnswers.bankName.trim();
    }
    if (mergedAnswers.accountNumber && !input.extractedData?.accountNumber) {
      nextData.accountNumber = mergedAnswers.accountNumber.replace(/[^\d]/g, "");
    }
    if (mergedAnswers.accountHolder && !input.extractedData?.accountHolder) {
      nextData.accountHolder = mergedAnswers.accountHolder.trim();
    }
    if (mergedAnswers.amount && input.extractedData?.amount === undefined) {
      const parsedAmount = Number(mergedAnswers.amount.replace(/[^\d]/g, ""));
      if (Number.isFinite(parsedAmount) && parsedAmount > 0) {
        nextData.amount = parsedAmount;
      }
    }

    // Human verified/edited data -> clear uncertainty
    nextData.clarityScore = 1.0;
    nextData.uncertainFields = [];
    nextData.aiNotes = "Data telah diverifikasi atau dikoreksi langsung oleh pelapor.";

    // Re-run deterministic engines (NO AI guessing)
    const registryMatches = await checkScamRegistry(nextData);
    const riskAssessment = calculateRiskAssessment(nextData, registryMatches);

    const nextVictimName = input.victimName ?? existing.victim_name;
    const nextVictimContact = input.victimContact ?? existing.victim_contact;
    const nextFamilyName = input.familyContactName ?? existing.family_contact_name;
    const nextFamilyChatId =
      input.familyTelegramChatId ?? existing.family_telegram_chat_id;

    const nextChannels = input.selectedChannels ?? {
      ...existing.selected_channels,
      komdigi: Boolean(nextData.phishingUrl) || existing.selected_channels.komdigi,
    };

    const reportNarrative = await draftReportNarrative({
      ticketNumber: existing.ticket_number,
      victimName: nextVictimName,
      victimContact: nextVictimContact,
      data: nextData,
      matches: registryMatches,
      risk: riskAssessment,
    });

    const taskPlan = buildActionPlan({
      needsClarification: false,
      hasMatches: registryMatches.length > 0,
      hasPhishingUrl: Boolean(nextData.phishingUrl),
      status: "AWAITING_APPROVAL",
    });

    const updated = await updateCase(id, {
      status: "AWAITING_APPROVAL",
      victim_name: nextVictimName,
      victim_contact: nextVictimContact,
      family_contact_name: nextFamilyName,
      family_telegram_chat_id: nextFamilyChatId,
      extracted_data: nextData,
      clarification_answers: mergedAnswers,
      clarification_questions: [],
      registry_matches: registryMatches,
      risk_assessment: riskAssessment,
      report_narrative: reportNarrative,
      task_plan: taskPlan,
      selected_channels: nextChannels,
      recovery_checklist: buildDefaultRecoveryChecklist(nextData),
    });

    await addAuditEvent({
      case_id: id,
      actor: "human",
      action: "Koreksi & Klarifikasi Pelapor",
      detail: "Pelapor melengkapi/memperbaiki data dan meminta surat PDF disusun ulang.",
    });
    await addAuditEvent({
      case_id: id,
      actor: "system",
      action: "Hitung Ulang & Perbarui PDF",
      detail: `Registry check (${registryMatches.length} cocok) dan skor bahaya diperbarui ke ${riskAssessment.score}/100 (${riskAssessment.level}). Status: Menunggu Izin Akhir.`,
    });

    return NextResponse.json({
      caseRecord: updated,
      dispatchLogs: bundle.dispatchLogs,
      auditEvents: (await getCaseBundle(id))?.auditEvents ?? bundle.auditEvents,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Input koreksi tidak valid." },
        { status: 400 }
      );
    }
    const message = err instanceof Error ? err.message : "Gagal memperbarui surat.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
