import { NextResponse } from "next/server";
import { getCaseBundle } from "@/lib/db/store";
import { generateIncidentReportPdf } from "@/lib/deterministic/pdf";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bundle = await getCaseBundle(id);
    if (!bundle) {
      return NextResponse.json({ error: "Kasus tidak ditemukan." }, { status: 404 });
    }

    const pdfBytes = await generateIncidentReportPdf(
      bundle.caseRecord,
      bundle.dispatchLogs
    );

    const filename = `Laporan-GoldenHour-${bundle.caseRecord.ticket_number}.pdf`;
    return new Response(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membuat file PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
