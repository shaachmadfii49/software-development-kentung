import { NextResponse } from "next/server";
import { z } from "zod";
import { buildActionPlan } from "@/lib/ai/agent";
import { addAuditEvent, getCaseBundle, updateCase } from "@/lib/db/store";
import { dispatchApprovedCase } from "@/lib/deterministic/dispatcher";

const ApproveSchema = z.object({
  confirm: z.literal(true, {
    errorMap: () => ({ message: "Persetujuan eksplisit wajib dicentang/dikonfirmasi." }),
  }),
  approvedBy: z.string().optional(),
  selectedChannels: z.object({
    bank: z.boolean(),
    iasc: z.boolean(),
    komdigi: z.boolean(),
    telegram: z.boolean(),
  }),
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

    // HARD GUARD: Human-in-the-loop enforcement on backend
    if (existing.status !== "AWAITING_APPROVAL") {
      return NextResponse.json(
        {
          error:
            existing.status === "NEEDS_CLARIFICATION"
              ? "Data belum diklarifikasi. Jawab pertanyaan AI dulu sebelum mengirim laporan."
              : `Kasus berada pada status ${existing.status} dan tidak bisa dikirim ulang.`,
        },
        { status: 409 }
      );
    }

    const input = ApproveSchema.parse(await req.json());
    const anySelected =
      input.selectedChannels.bank ||
      input.selectedChannels.iasc ||
      input.selectedChannels.komdigi ||
      input.selectedChannels.telegram;

    if (!anySelected) {
      return NextResponse.json(
        { error: "Pilih minimal 1 tujuan pengiriman laporan." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const approver = input.approvedBy?.trim() || existing.victim_name || "Pelapor";

    // Mark approved first so dispatch payload & PDF carry the approval timestamp
    const approvedCase = await updateCase(id, {
      selected_channels: input.selectedChannels,
      approved_at: now,
      approved_by: approver,
    });

    if (!approvedCase) {
      return NextResponse.json({ error: "Gagal mencatat persetujuan." }, { status: 500 });
    }

    await addAuditEvent({
      case_id: id,
      actor: "human",
      action: "SETUJU & IZIN PENGIRIMAN",
      detail: `${approver} menekan tombol SETUJU untuk mengirim laporan ke kanal terpilih.`,
    });

    const origin = new URL(req.url).origin;
    const dispatchLogs = await dispatchApprovedCase(
      approvedCase,
      input.selectedChannels,
      origin
    );

    const taskPlan = buildActionPlan({
      needsClarification: false,
      hasMatches: approvedCase.registry_matches.length > 0,
      hasPhishingUrl: Boolean(approvedCase.extracted_data.phishingUrl),
      status: "DISPATCHED",
    });

    await updateCase(id, {
      status: "DISPATCHED",
      dispatched_at: new Date().toISOString(),
      task_plan: taskPlan,
    });

    await addAuditEvent({
      case_id: id,
      actor: "system",
      action: "Pengiriman Laporan Selesai",
      detail: `${dispatchLogs.filter((l) => l.status === "sent").length}/${dispatchLogs.length} pengiriman berhasil dengan tanda bukti tiket ${approvedCase.ticket_number}.`,
    });

    const finalBundle = await getCaseBundle(id);
    return NextResponse.json(finalBundle);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Persetujuan tidak valid." },
        { status: 400 }
      );
    }
    const message = err instanceof Error ? err.message : "Gagal mengirim laporan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
