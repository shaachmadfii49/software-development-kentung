import { NextResponse } from "next/server";
import { buildActionPlan } from "@/lib/ai/agent";
import { addAuditEvent, getCaseBundle, updateCase } from "@/lib/db/store";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bundle = await getCaseBundle(id);
    if (!bundle) {
      return NextResponse.json({ error: "Kasus tidak ditemukan." }, { status: 404 });
    }
    if (bundle.caseRecord.status === "DISPATCHED") {
      return NextResponse.json(
        { error: "Laporan sudah terkirim dan tidak dapat dibatalkan." },
        { status: 409 }
      );
    }

    const taskPlan = buildActionPlan({
      needsClarification: false,
      hasMatches: bundle.caseRecord.registry_matches.length > 0,
      hasPhishingUrl: Boolean(bundle.caseRecord.extracted_data.phishingUrl),
      status: "CANCELLED",
    });

    await updateCase(id, {
      status: "CANCELLED",
      cancelled_at: new Date().toISOString(),
      task_plan: taskPlan,
    });

    await addAuditEvent({
      case_id: id,
      actor: "human",
      action: "DIBATALKAN OLEH PELAPOR",
      detail: "Pelapor menekan Batal. AI berhenti total dan tidak ada laporan yang dikirim ke mana pun.",
    });

    return NextResponse.json(await getCaseBundle(id));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membatalkan kasus.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
