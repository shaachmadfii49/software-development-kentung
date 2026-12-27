import { listRegistryRecords } from "@/lib/db/store";
import {
  formatRupiah,
  normalizeAccountNumber,
  normalizeDomain,
  normalizePhone,
} from "@/lib/format";
import type { ExtractedScamData, RegistryMatch } from "@/types/scam";

/**
 * SISTEM BIASA (DETERMINISTIK - TANPA AI):
 * Mencocokkan nomor rekening, nomor HP penipu, dan domain link palsu
 * langsung ke Buku Catatan Penipu (Supabase PostgreSQL / store lokal).
 */
export async function checkScamRegistry(
  data: Pick<ExtractedScamData, "accountNumber" | "scammerPhone" | "phishingUrl">
): Promise<RegistryMatch[]> {
  const allRecords = await listRegistryRecords();
  const matches: RegistryMatch[] = [];
  const seenIds = new Set<string>();

  const normAccount = normalizeAccountNumber(data.accountNumber || "");
  const normPhone = normalizePhone(data.scammerPhone || "");
  const normDomain = normalizeDomain(data.phishingUrl || "");

  for (const record of allRecords) {
    if (seenIds.has(record.id)) continue;

    if (
      normAccount &&
      normAccount.length >= 6 &&
      (record.entity_type === "bank_account" || record.entity_type === "ewallet") &&
      record.normalized_identifier.replace(/[^\d]/g, "") === normAccount
    ) {
      seenIds.add(record.id);
      matches.push({
        record,
        matchedField: "accountNumber",
        matchedValue: data.accountNumber,
        summary: `Nomor rekening/e-wallet ${record.identifier} pernah dilaporkan ${record.report_count}x (total kerugian ${formatRupiah(record.total_reported_loss)}).`,
      });
      continue;
    }

    if (
      normPhone &&
      normPhone.length >= 8 &&
      (record.entity_type === "phone" || record.entity_type === "ewallet") &&
      normalizePhone(record.normalized_identifier) === normPhone
    ) {
      seenIds.add(record.id);
      matches.push({
        record,
        matchedField: "scammerPhone",
        matchedValue: data.scammerPhone,
        summary: `Nomor kontak ${record.identifier} sudah tercatat ${record.report_count}x sebagai ${record.category}.`,
      });
      continue;
    }

    if (
      normDomain &&
      record.entity_type === "url" &&
      (record.normalized_identifier === normDomain ||
        normDomain.endsWith(`.${record.normalized_identifier}`))
    ) {
      seenIds.add(record.id);
      matches.push({
        record,
        matchedField: "phishingUrl",
        matchedValue: data.phishingUrl,
        summary: `Domain palsu ${record.normalized_identifier} telah dilaporkan ${record.report_count}x sebagai situs phishing aktif.`,
      });
    }
  }

  return matches.sort((a, b) => b.record.report_count - a.record.report_count);
}
