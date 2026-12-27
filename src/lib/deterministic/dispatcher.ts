import { getServerConfig } from "@/lib/config";
import { addDispatchLog } from "@/lib/db/store";
import { formatDateTimeID, formatRupiah, generateReferenceCode } from "@/lib/format";
import type {
  ChannelSelection,
  DispatchLogRecord,
  ScamCaseRecord,
} from "@/types/scam";

/**
 * SISTEM BIASA (TUKANG POS DETERMINISTIK - TANPA AI):
 * Hanya boleh dipanggil SETELAH manusia menekan tombol "SETUJU & KIRIM SEKARANG".
 * Mengirim ke endpoint mock Bank / IASC / Komdigi + Telegram Bot API asli jika dikonfigurasi.
 */
async function postToMockAgency(
  channel: "bank" | "iasc" | "komdigi",
  record: ScamCaseRecord,
  originUrl: string
): Promise<DispatchLogRecord> {
  const endpointMap = {
    bank: {
      path: "/api/mock/bank",
      name: `Unit Anti-Fraud ${record.extracted_data.bankName || "Bank Tujuan"}`,
      prefix: "BNK",
    },
    iasc: {
      path: "/api/mock/iasc",
      name: "IASC / OJK (Indonesia Anti-Scam Centre)",
      prefix: "IASC",
    },
    komdigi: {
      path: "/api/mock/komdigi",
      name: "Komdigi — Aduan Konten & Phishing",
      prefix: "KMD",
    },
  };

  const target = endpointMap[channel];
  const body = {
    caseId: record.id,
    ticketNumber: record.ticket_number,
    victimName: record.victim_name,
    victimContact: record.victim_contact,
    riskLevel: record.risk_assessment.level,
    riskScore: record.risk_assessment.score,
    extractedData: record.extracted_data,
    registryMatchCount: record.registry_matches.length,
    narrative: record.report_narrative,
    approvedAt: record.approved_at,
  };

  try {
    const res = await fetch(`${originUrl}${target.path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });

    if (res.ok) {
      const json = (await res.json()) as { log: DispatchLogRecord };
      return json.log;
    }
  } catch {
    // Fallback if internal loopback fetch is blocked in serverless/sandbox runtime
  }

  const ref = generateReferenceCode(target.prefix);
  return addDispatchLog({
    case_id: record.id,
    ticket_number: record.ticket_number,
    channel,
    recipient_name: target.name,
    delivery_mode: "mock_endpoint",
    status: "sent",
    reference_number: ref,
    payload: body,
    response_summary: `Laporan diterima oleh server simulasi ${target.name} dengan nomor registrasi ${ref}.`,
  });
}

async function sendTelegramFamilyAlert(
  record: ScamCaseRecord
): Promise<DispatchLogRecord> {
  const cfg = getServerConfig();
  const chatId = record.family_telegram_chat_id?.trim() || cfg.telegramChatId;
  const recipientName = record.family_contact_name?.trim() || "Kontak Keluarga / Teman Dekat";

  const message = [
    `🚨 *DARURAT PENIPUAN DIGITAL — ${record.ticket_number}*`,
    ``,
    `Pelapor: ${record.victim_name || "Pengguna Golden Hour"}`,
    `Status Risiko: *${record.risk_assessment.level}* (${record.risk_assessment.score}/100)`,
    `Nominal: *${formatRupiah(record.extracted_data.amount)}*`,
    `Rekening Terduga Penipu: ${record.extracted_data.bankName || "-"} \`${record.extracted_data.accountNumber || "-"}\` a.n. ${record.extracted_data.accountHolder || "-"}`,
    record.extracted_data.phishingUrl
      ? `Link Palsu: ${record.extracted_data.phishingUrl}`
      : null,
    ``,
    `Mohon segera hubungi ${record.victim_name || "dia"} untuk mendampingi agar tidak panik dan jangan sampai mengirim uang lagi / percaya jasa uang balik berbayar.`,
    `Waktu persetujuan: ${formatDateTimeID(record.approved_at)}`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  if (cfg.telegramBotToken && chatId) {
    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: "Markdown",
          }),
          signal: AbortSignal.timeout(8000),
        }
      );

      const tgJson = (await tgRes.json()) as {
        ok?: boolean;
        result?: { message_id?: number };
        description?: string;
      };

      if (tgRes.ok && tgJson.ok) {
        const ref = `TG-${tgJson.result?.message_id ?? Date.now()}`;
        return addDispatchLog({
          case_id: record.id,
          ticket_number: record.ticket_number,
          channel: "telegram",
          recipient_name: recipientName,
          delivery_mode: "telegram_live",
          status: "sent",
          reference_number: ref,
          payload: { chatId, message },
          response_summary: `Pesan darurat NYATA terkirim ke Telegram (${recipientName}). Message ID: ${tgJson.result?.message_id}.`,
        });
      }

      return addDispatchLog({
        case_id: record.id,
        ticket_number: record.ticket_number,
        channel: "telegram",
        recipient_name: recipientName,
        delivery_mode: "telegram_live",
        status: "failed",
        reference_number: generateReferenceCode("TG-ERR"),
        payload: { chatId, error: tgJson.description || `HTTP ${tgRes.status}` },
        response_summary: `Gagal mengirim Telegram nyata: ${tgJson.description || `HTTP ${tgRes.status}`}. Periksa TELEGRAM_BOT_TOKEN & chat_id.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Koneksi Telegram gagal";
      return addDispatchLog({
        case_id: record.id,
        ticket_number: record.ticket_number,
        channel: "telegram",
        recipient_name: recipientName,
        delivery_mode: "telegram_live",
        status: "failed",
        reference_number: generateReferenceCode("TG-ERR"),
        payload: { chatId, error: msg },
        response_summary: `Gagal terhubung ke Telegram Bot API: ${msg}`,
      });
    }
  }

  // Simulasi Telegram jika env belum diisi
  const ref = generateReferenceCode("TG-SIM");
  return addDispatchLog({
    case_id: record.id,
    ticket_number: record.ticket_number,
    channel: "telegram",
    recipient_name: recipientName,
    delivery_mode: "telegram_simulated",
    status: "sent",
    reference_number: ref,
    payload: { chatId: chatId || "(belum diisi)", message },
    response_summary: `Simulasi Telegram berhasil (isi TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID di .env.local untuk kirim nyata ke HP keluarga).`,
  });
}

export async function dispatchApprovedCase(
  record: ScamCaseRecord,
  channels: ChannelSelection,
  originUrl: string
): Promise<DispatchLogRecord[]> {
  const tasks: Promise<DispatchLogRecord>[] = [];

  if (channels.bank) {
    tasks.push(postToMockAgency("bank", record, originUrl));
  }
  if (channels.iasc) {
    tasks.push(postToMockAgency("iasc", record, originUrl));
  }
  if (channels.komdigi) {
    tasks.push(postToMockAgency("komdigi", record, originUrl));
  }
  if (channels.telegram) {
    tasks.push(sendTelegramFamilyAlert(record));
  }

  if (tasks.length === 0) return [];
  return Promise.all(tasks);
}
