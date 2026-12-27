import { NextResponse } from "next/server";
import { addDispatchLog, listDispatchLogs } from "@/lib/db/store";
import { generateReferenceCode } from "@/lib/format";

export async function GET() {
  const logs = await listDispatchLogs("iasc");
  return NextResponse.json({ channel: "iasc", logs });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    caseId: string;
    ticketNumber: string;
  };
  const ref = generateReferenceCode("IASC");

  const log = await addDispatchLog({
    case_id: body.caseId,
    ticket_number: body.ticketNumber,
    channel: "iasc",
    recipient_name: "IASC / OJK (Indonesia Anti-Scam Centre)",
    delivery_mode: "mock_endpoint",
    status: "sent",
    reference_number: ref,
    payload: body as Record<string, unknown>,
    response_summary: `Diterima oleh Mock IASC/OJK. Laporan terintegrasi lintas penyedia jasa keuangan tercatat dengan ref ${ref}.`,
  });

  return NextResponse.json({ ok: true, referenceNumber: ref, log }, { status: 201 });
}
