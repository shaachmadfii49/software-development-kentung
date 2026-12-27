import { NextResponse } from "next/server";
import { z } from "zod";
import { getCaseBundle, updateCase } from "@/lib/db/store";

const ChecklistSchema = z.object({
  itemId: z.string(),
  completed: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bundle = await getCaseBundle(id);
    if (!bundle) {
      return NextResponse.json({ error: "Kasus tidak ditemukan." }, { status: 404 });
    }
    const { itemId, completed } = ChecklistSchema.parse(await req.json());

    const nextChecklist = bundle.caseRecord.recovery_checklist.map((item) =>
      item.id === itemId ? { ...item, completed } : item
    );

    const updated = await updateCase(id, { recovery_checklist: nextChecklist });
    return NextResponse.json({ caseRecord: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui checklist.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
