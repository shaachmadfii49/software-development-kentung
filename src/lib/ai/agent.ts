import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getServerConfig } from "@/lib/config";
import { formatDateID, formatRupiah, todayJakarta } from "@/lib/format";
import type {
  ClarificationQuestion,
  EvidenceUploadInput,
  ExtractedScamData,
  RegistryMatch,
  RiskAssessment,
  TaskPlanItem,
} from "@/types/scam";

const ExtractedSchema = z.object({
  bankName: z.string().default(""),
  accountNumber: z.string().default(""),
  accountHolder: z.string().default(""),
  amount: z.number().nullable().default(null),
  transactionDate: z.string().default(""),
  transactionTime: z.string().default(""),
  scammerPhone: z.string().default(""),
  phishingUrl: z.string().default(""),
  scamPlatform: z.string().default(""),
  scamCategory: z.string().default("Penipuan Digital"),
  referenceNumber: z.string().default(""),
  chronology: z.string().default(""),
  clarityScore: z.number().min(0).max(1).default(0.5),
  uncertainFields: z.array(z.string()).default([]),
  aiNotes: z.string().default(""),
});

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2] };
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(fenced) as Record<string, unknown>;
  } catch {
    const start = fenced.indexOf("{");
    const end = fenced.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(fenced.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error("Respon AI bukan format JSON yang valid.");
  }
}

/**
 * Fallback heuristik deterministik jika GEMINI_API_KEY & GROQ_API_KEY belum diisi.
 * Tetap anti-ngarang: kalau nominal/rekening tidak tertulis, dikosongkan dan masuk uncertainFields!
 */
function heuristicExtract(
  userStory: string,
  evidenceCount: number
): ExtractedScamData {
  const text = userStory;
  const lower = text.toLowerCase();
  const { date, time } = todayJakarta();

  // Bank / e-wallet
  let bankName = "";
  if (/\bbca\b/i.test(text)) bankName = "BCA";
  else if (/\bmandiri\b/i.test(text)) bankName = "Mandiri";
  else if (/\bbri\b/i.test(text)) bankName = "BRI";
  else if (/\bbni\b/i.test(text)) bankName = "BNI";
  else if (/\bbsi\b/i.test(text)) bankName = "BSI";
  else if (/\bjago\b/i.test(text)) bankName = "Bank Jago";
  else if (/\bseabank\b/i.test(text)) bankName = "SeaBank";
  else if (/\bdana\b/i.test(text)) bankName = "DANA";
  else if (/\bovo\b/i.test(text)) bankName = "OVO";
  else if (/\bgopay\b/i.test(text)) bankName = "GoPay";
  else if (/\bshopeepay\b/i.test(text)) bankName = "ShopeePay";

  // Account number (9-18 digits, not starting with 08 phone if another exists)
  const longDigitMatches = Array.from(text.matchAll(/\b\d{9,18}\b/g)).map((m) => m[0]);
  const phoneMatch = text.match(/(?:\+62|62|0)8\d{8,12}/);
  const scammerPhone = phoneMatch ? phoneMatch[0] : "";
  const accountNumber =
    longDigitMatches.find((n) => n !== scammerPhone.replace(/[^\d]/g, "")) ?? "";

  // Account holder (a.n. NAME)
  const holderMatch = text.match(
    /(?:a\.?\s*n\.?|atas nama)\s+([A-Za-z][A-Za-z\s.]{2,36}?)(?=\s+(?:sekitar|pukul|jam|no\.?|nomor|ref|tanggal|tgl|rp|$)|[.,!]|$)/i
  );
  const accountHolder = holderMatch ? holderMatch[1].trim() : "";

  // Amount (Rp 4.500.000 / 4,5 juta / 500rb)
  let amount: number | null = null;
  const rpMatch = text.match(/rp\.?\s*([\d.,]+)/i);
  if (rpMatch) {
    const cleaned = rpMatch[1].replace(/[^\d]/g, "");
    const num = Number(cleaned);
    if (Number.isFinite(num) && num >= 1000) amount = num;
  } else {
    const jutaMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)\b/i);
    if (jutaMatch) {
      const val = Number(jutaMatch[1].replace(",", "."));
      if (Number.isFinite(val)) amount = Math.round(val * 1_000_000);
    }
  }

  // URL phishing
  const urlMatch = text.match(/https?:\/\/[^\s)>,]+/i);
  const phishingUrl = urlMatch ? urlMatch[0].replace(/[.,!]+$/, "") : "";

  // Reference number
  const refMatch = text.match(/(?:ref|referensi|trf)[-:\s]*([A-Z0-9-]{6,22})/i);
  const referenceNumber = refMatch ? refMatch[1].toUpperCase() : "";

  // Relative minutes ago
  let transactionDate = date;
  let transactionTime = time;
  const minsAgoMatch = text.match(/(\d{1,3})\s*menit\s*(?:lalu|yang lalu|tadi)/i);
  if (minsAgoMatch) {
    const mins = Number(minsAgoMatch[1]);
    const past = new Date(Date.now() - mins * 60000);
    const tParts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(past);
    transactionTime = `${tParts.find((p) => p.type === "hour")?.value}:${tParts.find((p) => p.type === "minute")?.value}`;
  }

  // Platform & category
  let scamPlatform = "Tidak disebutkan";
  if (/\bwa\b|whatsapp/i.test(text)) scamPlatform = "WhatsApp";
  else if (/telegram/i.test(text)) scamPlatform = "Telegram";
  else if (/instagram|\big\b/i.test(text)) scamPlatform = "Instagram";
  else if (/facebook|\bfb\b/i.test(text)) scamPlatform = "Facebook";
  else if (/tiktok/i.test(text)) scamPlatform = "TikTok";

  let scamCategory = "Penipuan Transfer Online";
  if (/cs bank|biaya bulanan|blokir kartu|otp/i.test(lower)) {
    scamCategory = "Impersonasi CS Bank / Phishing";
  } else if (/part-?time|like video|misi|komisi|investasi/i.test(lower)) {
    scamCategory = "Lowongan / Misi Berbayar Palsu";
  } else if (/undangan|apk/i.test(lower)) {
    scamCategory = "Penipuan File APK / Undangan Digital";
  } else if (phishingUrl) {
    scamCategory = "Phishing Website Palsu";
  }

  const uncertainFields: string[] = [];
  const blurryHint = /buram|kepotong|blur|lupa|tidak jelas|nggak jelas|agak gelap|sejutaan|kira-kira/i.test(
    lower
  );

  if (!bankName) uncertainFields.push("bankName");
  if (!accountNumber) uncertainFields.push("accountNumber");
  if (amount === null) uncertainFields.push("amount");
  if (blurryHint && !accountNumber) uncertainFields.push("accountHolder");

  let clarityScore = 0.92;
  if (!accountNumber) clarityScore -= 0.3;
  if (amount === null) clarityScore -= 0.28;
  if (!bankName) clarityScore -= 0.12;
  if (blurryHint) clarityScore -= 0.22;
  clarityScore = Math.max(0.2, Math.min(0.95, Number(clarityScore.toFixed(2))));

  return {
    bankName,
    accountNumber,
    accountHolder,
    amount,
    transactionDate,
    transactionTime,
    scammerPhone,
    phishingUrl,
    scamPlatform,
    scamCategory,
    referenceNumber,
    chronology: text.trim(),
    clarityScore,
    uncertainFields: Array.from(new Set(uncertainFields)),
    aiNotes:
      evidenceCount > 0 && !process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY
        ? "Mode Demo Lokal: Ekstraksi berjalan dari teks cerita. Isi GEMINI_API_KEY atau GROQ_API_KEY untuk pembacaan OCR/Vision gambar bukti otomatis."
        : blurryHint
          ? "Pelapor menyebut bukti buram/tidak lengkap. AI memilih berhenti dan bertanya terlebih dahulu daripada menebak."
          : "Ekstraksi heuristik lokal berhasil dijalankan.",
  };
}

const EXTRACTION_SYSTEM_PROMPT = `Kamu adalah AI Agent Tanggap Darurat Penipuan Digital ("Golden Hour") di Indonesia.
Tugasmu HANYA membaca cerita korban dan foto bukti (bukti transfer / screenshot chat) lalu mengekstrak fakta secara SUPER JUJUR.

ATURAN ANTI-NGARANG (WAJIB):
1. Jika foto buram, terpotong, atau angka tidak terbaca 100%, JANGAN PERNAH menebak! Kosongkan field tersebut ("" atau null), turunkan clarityScore (< 0.65), dan masukkan nama field ke "uncertainFields".
2. Jangan pernah mengarang nomor rekening, nominal uang, atau nama bank.
3. Kembalikan HANYA JSON valid dengan keys tepat:
   - bankName (string, misal "BCA", "Mandiri", "BRI", "DANA", atau "")
   - accountNumber (string hanya angka tanpa spasi, atau "")
   - accountHolder (string atau "")
   - amount (number dalam Rupiah integer, atau null)
   - transactionDate (string YYYY-MM-DD, gunakan tanggal hari ini jika dikatakan "barusan/tadi", atau "")
   - transactionTime (string HH:mm format 24 jam WIB, atau "")
   - scammerPhone (string atau "")
   - phishingUrl (string URL lengkap jika ada, atau "")
   - scamPlatform (string: WhatsApp/Telegram/Instagram/dll.)
   - scamCategory (string ringkas dalam Bahasa Indonesia)
   - referenceNumber (string nomor referensi transfer jika terlihat, atau "")
   - chronology (string ringkasan kronologi objektif dalam Bahasa Indonesia)
   - clarityScore (number 0 sampai 1)
   - uncertainFields (array string dari nama field yang buram/meragukan/hilang)
   - aiNotes (string catatan jujur singkat dalam Bahasa Indonesia tentang kejelasan bukti)`;

export async function analyzeEvidenceWithAI(
  userStory: string,
  evidenceFiles: EvidenceUploadInput[]
): Promise<{ data: ExtractedScamData; provider: string }> {
  const cfg = getServerConfig();
  const { date, time } = todayJakarta();
  const userPrompt = `Waktu sekarang (WIB): ${date} ${time}.
Cerita pelapor:
"""
${userStory}
"""
Jumlah lampiran bukti gambar: ${evidenceFiles.length}.
Ekstrak seluruh fakta secara jujur ke format JSON.`;

  // 1. Primary AI: Google Gemini Flash via @google/genai
  if (cfg.geminiApiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: cfg.geminiApiKey });
      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [{ text: `${EXTRACTION_SYSTEM_PROMPT}\n\n${userPrompt}` }];

      for (const file of evidenceFiles.slice(0, 4)) {
        const parsed = parseDataUrl(file.dataUrl);
        if (parsed && parsed.mimeType.startsWith("image/")) {
          parts.push({
            inlineData: {
              mimeType: parsed.mimeType,
              data: parsed.base64,
            },
          });
        }
      }

      const response = await ai.models.generateContent({
        model: cfg.geminiModel,
        contents: [{ role: "user", parts }],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const rawText = response.text ?? "";
      const parsedJson = extractJsonObject(rawText);
      const validated = ExtractedSchema.parse(parsedJson);
      return {
        data: {
          ...validated,
          transactionDate: validated.transactionDate || date,
          chronology: validated.chronology || userStory.trim(),
        },
        provider: `Gemini Flash (${cfg.geminiModel})`,
      };
    } catch (err) {
      console.warn("Gemini extraction failed, trying Groq fallback:", err);
    }
  }

  // 2. Fallback AI: Groq API (vision if image attached, else Llama 3.3 70B)
  if (cfg.groqApiKey) {
    try {
      const hasImages = evidenceFiles.some((f) => f.mimeType.startsWith("image/"));
      const model = hasImages ? cfg.groqVisionModel : cfg.groqModel;

      const userContent = hasImages
        ? [
            { type: "text", text: userPrompt },
            ...evidenceFiles
              .filter((f) => f.mimeType.startsWith("image/"))
              .slice(0, 3)
              .map((f) => ({
                type: "image_url",
                image_url: { url: f.dataUrl },
              })),
          ]
        : userPrompt;

      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.groqApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
            { role: "user", content: userContent },
          ],
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = json.choices?.[0]?.message?.content ?? "";
        const validated = ExtractedSchema.parse(extractJsonObject(content));
        return {
          data: {
            ...validated,
            transactionDate: validated.transactionDate || date,
            chronology: validated.chronology || userStory.trim(),
          },
          provider: `Groq Fallback (${model})`,
        };
      }
    } catch (err) {
      console.warn("Groq extraction failed, falling back to local heuristic:", err);
    }
  }

  // 3. Offline / Demo Fallback
  return {
    data: heuristicExtract(userStory, evidenceFiles.length),
    provider: "Demo Lokal (Heuristik Anti-Ngarang)",
  };
}

export function buildClarificationQuestions(
  data: ExtractedScamData
): ClarificationQuestion[] {
  const questions: ClarificationQuestion[] = [];
  const uncertain = new Set(data.uncertainFields);
  const needsCoreCheck =
    data.clarityScore < 0.7 || !data.accountNumber || data.amount === null;

  if (!needsCoreCheck && uncertain.size === 0) {
    return [];
  }

  if (!data.bankName || uncertain.has("bankName")) {
    questions.push({
      field: "bankName",
      question: "Ke bank atau e-wallet apa kamu mentransfer uangnya?",
      reason: "Nama tujuan dibutuhkan agar laporan dikirim ke Unit Anti-Fraud yang tepat.",
      placeholder: "Contoh: BCA, Mandiri, BRI, DANA",
    });
  }

  if (!data.accountNumber || uncertain.has("accountNumber")) {
    questions.push({
      field: "accountNumber",
      question: "Berapa nomor rekening / nomor e-wallet penipu secara persis?",
      reason: "Aku tidak mau menebak angka karena salah nomor rekening bisa membahayakan orang tak bersalah.",
      placeholder: "Contoh: 1370098765432",
    });
  }

  if (data.amount === null || uncertain.has("amount")) {
    questions.push({
      field: "amount",
      question: "Berapa nominal uang persisnya yang tertransfer (dalam Rupiah)?",
      reason: "Dibutuhkan untuk surat laporan bank dan penghitungan skor bahaya.",
      placeholder: "Contoh: 1500000",
    });
  }

  if (!data.accountHolder && uncertain.has("accountHolder")) {
    questions.push({
      field: "accountHolder",
      question: "Siapa nama pemilik rekening penerima yang tertulis di bukti transfer?",
      reason: "Membantu bank memverifikasi rekening penampung.",
      placeholder: "Contoh: BUDI SANTOSO",
    });
  }

  return questions;
}

export function buildActionPlan(params: {
  needsClarification: boolean;
  hasMatches: boolean;
  hasPhishingUrl: boolean;
  status: "NEEDS_CLARIFICATION" | "AWAITING_APPROVAL" | "DISPATCHED" | "CANCELLED";
}): TaskPlanItem[] {
  const { needsClarification, hasMatches, hasPhishingUrl, status } = params;
  return [
    {
      id: "read_evidence",
      title: "Baca cerita panik & bukti transfer/chat",
      actor: "ai_agent",
      status: needsClarification ? "waiting_human" : "done",
      detail: needsClarification
        ? "Bukti belum 100% jelas — AI bertanya dulu, tidak menebak."
        : "Data rekening, nominal, waktu, nomor HP & link berhasil dirapikan.",
    },
    {
      id: "check_registry",
      title: "Cek Buku Catatan Penipu (Database)",
      actor: "system",
      status: "done",
      detail: hasMatches
        ? "COCOK! Identitas penipu ditemukan pada laporan sebelumnya."
        : "Pencarian selesai (belum ada laporan sebelumnya di database).",
    },
    {
      id: "calculate_risk",
      title: "Hitung tingkat gawat & Golden Hour",
      actor: "system",
      status: "done",
      detail: "Dihitung dengan rumus pasti (tanpa AI agar tidak mengarang).",
    },
    {
      id: "draft_pdf",
      title: "Susun surat laporan rapi (PDF A4)",
      actor: "system",
      status: needsClarification ? "pending" : "done",
      detail: needsClarification
        ? "Menunggu jawaban klarifikasi agar PDF bebas salah ketik."
        : "File PDF siap diperiksa dan diunduh.",
    },
    {
      id: "human_approval",
      title: "BERHENTI! Minta izin kamu dulu",
      actor: "human",
      status:
        status === "DISPATCHED"
          ? "done"
          : status === "CANCELLED"
            ? "blocked"
            : "waiting_human",
      detail:
        status === "DISPATCHED"
          ? "Disetujui secara eksplisit oleh pelapor."
          : status === "CANCELLED"
            ? "Dibatalkan oleh pelapor — tidak ada laporan yang dikirim."
            : "AI tidak boleh mengirim laporan sebelum kamu menekan SETUJU.",
    },
    {
      id: "dispatch",
      title: hasPhishingUrl
        ? "Kirim ke Bank, IASC/OJK, Komdigi & Keluarga"
        : "Kirim ke Bank, IASC/OJK & Keluarga",
      actor: "system",
      status:
        status === "DISPATCHED"
          ? "done"
          : status === "CANCELLED"
            ? "skipped"
            : "pending",
      detail:
        status === "DISPATCHED"
          ? "Semua laporan & notifikasi darurat telah terkirim."
          : "Menunggu tombol SETUJU & KIRIM SEKARANG.",
    },
  ];
}

export async function draftReportNarrative(params: {
  ticketNumber: string;
  victimName: string;
  victimContact: string;
  data: ExtractedScamData;
  matches: RegistryMatch[];
  risk: RiskAssessment;
}): Promise<string> {
  const { ticketNumber, victimName, victimContact, data, matches, risk } = params;
  const cfg = getServerConfig();

  const factualFallback = [
    `Kepada Yth. Unit Anti-Fraud ${data.bankName || "Bank Tujuan"}, Indonesia Anti-Scam Centre (IASC/OJK)${data.phishingUrl ? ", serta Tim Aduan Konten/Phishing Komdigi" : ""}.`,
    ``,
    `Dengan hormat, melalui laporan darurat bernomor tiket ${ticketNumber}, saya ${victimName || "Pelapor"} (${victimContact || "kontak terlampir"}) melaporkan dugaan tindak pidana penipuan digital dengan kategori "${data.scamCategory || "Penipuan Digital"}" melalui platform ${data.scamPlatform || "digital"}.`,
    ``,
    `Pada tanggal ${data.transactionDate ? formatDateID(data.transactionDate) : "-"} sekitar pukul ${data.transactionTime || "-"} WIB, telah terjadi transfer dana sebesar ${formatRupiah(data.amount)} menuju rekening/e-wallet ${data.bankName || "-"} nomor ${data.accountNumber || "-"} atas nama ${data.accountHolder || "tidak tercantum"}${data.referenceNumber ? ` (Nomor Referensi: ${data.referenceNumber})` : ""}.`,
    data.scammerPhone
      ? `Terduga pelaku menghubungi menggunakan nomor ${data.scammerPhone}.`
      : null,
    data.phishingUrl
      ? `Selain itu, terduga pelaku mengarahkan korban ke tautan mencurigakan/phishing: ${data.phishingUrl} untuk segera dilakukan peninjauan dan pemblokiran.`
      : null,
    matches.length > 0
      ? `Catatan sistem menunjukkan adanya kecocokan dengan ${matches.length} entri di Buku Catatan Penipu (${matches.map((m) => `${m.record.report_count} laporan terdahulu`).join(", ")}).`
      : null,
    ``,
    `Ringkasan kronologi: ${data.chronology || "-"}`,
    ``,
    `Berdasarkan penilaian urgensi sistem (${risk.level}, skor ${risk.score}/100), kami memohon bantuan segera untuk melakukan penahanan sementara/pemblokiran dana pada rekening tujuan serta pencatatan insiden sesuai prosedur resmi. Demikian laporan ini disampaikan setelah saya periksa dan setujui kebenarannya.`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  // Optionally polish prose via Gemini/Groq while injecting exact verified facts
  if (!cfg.geminiApiKey && !cfg.groqApiKey) {
    return factualFallback;
  }

  const prompt = `Rapikan surat laporan pengaduan penipuan digital resmi berbahasa Indonesia (3-4 paragraf formal, padat, jelas, tanpa markdown/bintang, tanpa mengarang fakta baru). Gunakan HANYA fakta berikut:
${factualFallback}`;

  if (cfg.geminiApiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: cfg.geminiApiKey });
      const res = await ai.models.generateContent({
        model: cfg.geminiModel,
        contents: prompt,
        config: { temperature: 0.2 },
      });
      const text = res.text?.trim();
      if (text && text.length > 120) return text;
    } catch {
      // fall through
    }
  }

  if (cfg.groqApiKey) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.groqApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: cfg.groqModel,
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "Kamu penulis surat resmi berbahasa Indonesia. Dilarang mengubah angka, nomor rekening, atau URL.",
            },
            { role: "user", content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = json.choices?.[0]?.message?.content?.trim();
        if (text && text.length > 120) return text;
      }
    } catch {
      // fall through
    }
  }

  return factualFallback;
}
