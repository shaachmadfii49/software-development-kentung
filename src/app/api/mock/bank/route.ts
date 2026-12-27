import { NextResponse } from "next/server";
import { addDispatchLog, listDispatchLogs } from "@/lib/db/store";
import { generateReferenceCode } from "@/lib/format";

export async function GET() {
  const logs = await listDispatchLogs("bank");
  return NextResponse.json({ channel: "bank", logs });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    caseId: string;
    ticketNumber: string;
    extractedData?: { bankName?: string };
  };
  const bankLabel = body.extractedData?.bankName || "Bank Tujuan";
  const ref = generateReferenceCode("BNK");

  const log = await addDispatchLog({
    case_id: body.caseId,
    ticket_number: body.ticketNumber,
    channel: "bank",
    recipient_name: `Unit Anti-Fraud ${bankLabel}`,
    delivery_mode: "mock_endpoint",
    status: "sent",
    reference_number: ref,
    payload: body as Record<string, unknown>,
    response_summary: `Diterima oleh Mock Anti-Fraud ${bankLabel}. Permintaan penahanan sementara rekening telah masuk antrean prioritas dengan ref ${ref}.`,
  });

  return NextResponse.json({ ok: true, referenceNumber: ref, log }, { status: 201 });
}
