import { NextResponse } from "next/server";
import { deleteCase, getCaseBundle } from "@/lib/db/store";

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
    return NextResponse.json(bundle);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat kasus.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bundle = await getCaseBundle(id);
    if (!bundle) {
      return NextResponse.json({ error: "Kasus tidak ditemukan." }, { status: 404 });
    }
    // Hanya kasus yang dibatalkan yang boleh dihapus; laporan terkirim tetap tersimpan.
    if (bundle.caseRecord.status !== "CANCELLED") {
      return NextResponse.json(
        { error: "Hanya kasus yang dibatalkan yang bisa dihapus." },
        { status: 409 }
      );
    }
    await deleteCase(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menghapus kasus.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
