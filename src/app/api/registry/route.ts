import { NextResponse } from "next/server";
import { z } from "zod";
import { addRegistryRecord, listRegistryRecords } from "@/lib/db/store";

const CreateRegistrySchema = z.object({
  entity_type: z.enum(["bank_account", "phone", "url", "ewallet"]),
  identifier: z.string().min(4, "Identitas minimal 4 karakter."),
  bank_name: z.string().nullable().optional(),
  alias_name: z.string().nullable().optional(),
  category: z.string().min(2).default("Penipuan Online"),
  loss_amount: z.number().min(0).optional(),
  notes: z.string().nullable().optional(),
  verified_level: z.enum(["verified", "community", "watch"]).optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? undefined;
    const records = await listRegistryRecords(q);
    return NextResponse.json({ records });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat buku catatan penipu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const input = CreateRegistrySchema.parse(await req.json());
    const record = await addRegistryRecord(input);
    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 }
      );
    }
    const message = err instanceof Error ? err.message : "Gagal menyimpan entri.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
