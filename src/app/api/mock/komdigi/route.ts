import { NextResponse } from "next/server";
import { addDispatchLog, listDispatchLogs } from "@/lib/db/store";
import { generateReferenceCode } from "@/lib/format";

export async function GET() {
  const logs = await listDispatchLogs("komdigi");
  return NextResponse.json({ channel: "komdigi", logs });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    caseId: string;
    ticketNumber: string;
    extractedData?: { phishingUrl?: string };
  };
  const ref = generateReferenceCode("KMD");
  const url = body.extractedData?.phishingUrl || "-";

  const log = await addDispatchLog({
    case_id: body.caseId,
    ticket_number: body.ticketNumber,
    channel: "komdigi",
    recipient_name: "Komdigi — Aduan Konten & Phishing",
    delivery_mode: "mock_endpoint",
    status: "sent",
    reference_number: ref,
    payload: body as Record<string, unknown>,
    response_summary: `Diterima oleh Mock Komdigi. Tautan ${url} masuk daftar verifikasi pemblokiran DNS/Trust+ dengan ref ${ref}.`,
  });

  return NextResponse.json({ ok: true, referenceNumber: ref, log }, { status: 201 });
}
