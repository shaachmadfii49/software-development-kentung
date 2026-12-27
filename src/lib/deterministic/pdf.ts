import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { formatDateID, formatDateTimeID, formatRupiah, safeAscii } from "@/lib/format";
import type { DispatchLogRecord, ScamCaseRecord } from "@/types/scam";

const PAGE_W = 595.28; // A4 width
const PAGE_H = 841.89; // A4 height
const MARGIN = 44;
const CONTENT_W = PAGE_W - MARGIN * 2;

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = safeAscii(text || "-");
  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }
    const words = para.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle extremely long unbroken words (e.g. URLs)
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/**
 * SISTEM BIASA (PDF GENERATOR DETERMINISTIK - TANPA AI):
 * Menggunakan pdf-lib untuk menyusun Surat Laporan Pengaduan resmi (A4)
 * yang bersih, akurat, dan siap dikirim atau diunduh.
 */
export async function generateIncidentReportPdf(
  record: ScamCaseRecord,
  dispatchLogs: DispatchLogRecord[] = []
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Laporan Penipuan Digital - ${record.ticket_number}`);
  pdfDoc.setAuthor("Golden Hour Scam Response Agent");
  pdfDoc.setSubject("Surat Laporan Darurat Penipuan Digital");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.059, 0.09, 0.165);
  const red = rgb(0.863, 0.149, 0.149);
  const orange = rgb(0.851, 0.467, 0.024);
  const emerald = rgb(0.02, 0.588, 0.412);
  const slate = rgb(0.278, 0.333, 0.412);
  const muted = rgb(0.392, 0.455, 0.545);
  const lineCol = rgb(0.886, 0.91, 0.941);
  const bgLight = rgb(0.973, 0.98, 0.988);
  const redSoft = rgb(0.996, 0.949, 0.949);

  let page: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H;

  const ensureSpace = (neededHeight: number) => {
    if (y - neededHeight < 58) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
    }
  };

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: PAGE_H - 96,
    width: PAGE_W,
    height: 96,
    color: navy,
  });
  page.drawRectangle({
    x: 0,
    y: PAGE_H - 101,
    width: PAGE_W,
    height: 5,
    color: red,
  });

  page.drawText("SURAT LAPORAN DARURAT PENIPUAN DIGITAL", {
    x: MARGIN,
    y: PAGE_H - 38,
    size: 15,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText("Golden Hour Scam Response Agent - Dokumen Pengaduan Terverifikasi Manusia", {
    x: MARGIN,
    y: PAGE_H - 56,
    size: 9.5,
    font: fontRegular,
    color: rgb(0.8, 0.85, 0.92),
  });

  // Ticket Box on right side of header
  page.drawRectangle({
    x: PAGE_W - MARGIN - 156,
    y: PAGE_H - 80,
    width: 156,
    height: 54,
    color: rgb(0.118, 0.161, 0.231),
    borderColor: rgb(0.278, 0.333, 0.412),
    borderWidth: 1,
  });
  page.drawText("NOMOR TIKET", {
    x: PAGE_W - MARGIN - 144,
    y: PAGE_H - 42,
    size: 7.5,
    font: fontBold,
    color: rgb(0.65, 0.72, 0.82),
  });
  page.drawText(safeAscii(record.ticket_number), {
    x: PAGE_W - MARGIN - 144,
    y: PAGE_H - 59,
    size: 12,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(
    safeAscii(
      record.status === "DISPATCHED"
        ? "STATUS: TERKIRIM"
        : record.status === "CANCELLED"
          ? "STATUS: DIBATALKAN"
          : "STATUS: MENUNGGU IZIN"
    ),
    {
      x: PAGE_W - MARGIN - 144,
      y: PAGE_H - 72,
      size: 7,
      font: fontBold,
      color: record.status === "DISPATCHED" ? rgb(0.2, 0.85, 0.6) : rgb(0.98, 0.75, 0.25),
    }
  );

  y = PAGE_H - 122;

  const drawSectionTitle = (title: string) => {
    ensureSpace(34);
    page.drawRectangle({
      x: MARGIN,
      y: y - 18,
      width: 4,
      height: 15,
      color: navy,
    });
    page.drawText(safeAscii(title.toUpperCase()), {
      x: MARGIN + 11,
      y: y - 14,
      size: 10,
      font: fontBold,
      color: navy,
    });
    page.drawLine({
      start: { x: MARGIN, y: y - 24 },
      end: { x: PAGE_W - MARGIN, y: y - 24 },
      thickness: 0.75,
      color: lineCol,
    });
    y -= 34;
  };

  const drawKeyValueRows = (rows: Array<[string, string]>) => {
    const labelW = 168;
    const valueW = CONTENT_W - labelW - 18;
    for (const [label, rawValue] of rows) {
      const valLines = wrapText(rawValue || "-", fontRegular, 9.2, valueW);
      const rowH = Math.max(20, valLines.length * 13 + 8);
      ensureSpace(rowH + 2);

      page.drawRectangle({
        x: MARGIN,
        y: y - rowH,
        width: CONTENT_W,
        height: rowH,
        color: bgLight,
        borderColor: lineCol,
        borderWidth: 0.5,
      });
      page.drawText(safeAscii(label), {
        x: MARGIN + 8,
        y: y - 14,
        size: 8.8,
        font: fontBold,
        color: slate,
      });
      valLines.forEach((line, idx) => {
        page.drawText(line, {
          x: MARGIN + labelW + 10,
          y: y - 14 - idx * 13,
          size: 9.2,
          font: fontRegular,
          color: navy,
        });
      });
      y -= rowH;
    }
    y -= 12;
  };

  // Risk & Golden Hour Summary Card
  const riskColor =
    record.risk_assessment.level === "KRITIS"
      ? red
      : record.risk_assessment.level === "TINGGI"
        ? orange
        : record.risk_assessment.level === "SEDANG"
          ? rgb(0.75, 0.55, 0.05)
          : emerald;

  page.drawRectangle({
    x: MARGIN,
    y: y - 54,
    width: CONTENT_W,
    height: 54,
    color: record.risk_assessment.level === "KRITIS" ? redSoft : bgLight,
    borderColor: riskColor,
    borderWidth: 1,
  });
  page.drawText(
    safeAscii(
      `TINGKAT BAHAYA: ${record.risk_assessment.level} (SKOR ${record.risk_assessment.score}/100)`
    ),
    {
      x: MARGIN + 12,
      y: y - 20,
      size: 10.5,
      font: fontBold,
      color: riskColor,
    }
  );
  const headlineLines = wrapText(
    record.risk_assessment.headline,
    fontRegular,
    9,
    CONTENT_W - 140
  );
  page.drawText(headlineLines[0] || "", {
    x: MARGIN + 12,
    y: y - 36,
    size: 9,
    font: fontRegular,
    color: navy,
  });
  page.drawText(
    safeAscii(
      record.risk_assessment.isWithinGoldenHour
        ? `GOLDEN HOUR AKTIF (${record.risk_assessment.goldenHourRemainingMinutes ?? 0} mnt tersisa)`
        : "Tgl Lapor: " + formatDateTimeID(record.created_at)
    ),
    {
      x: PAGE_W - MARGIN - 165,
      y: y - 20,
      size: 7.8,
      font: fontBold,
      color: riskColor,
    }
  );
  page.drawText(safeAscii(`Perhitungan: Sistem Deterministik`), {
    x: PAGE_W - MARGIN - 165,
    y: y - 36,
    size: 7.5,
    font: fontRegular,
    color: muted,
  });
  y -= 70;

  // Section 1: Identitas Pelapor
  drawSectionTitle("1. Identitas Pelapor");
  drawKeyValueRows([
    ["Nama Pelapor", record.victim_name || "Tidak dicantumkan"],
    ["Kontak Pelapor", record.victim_contact || "Tidak dicantumkan"],
    [
      "Kontak Keluarga / Darurat",
      record.family_contact_name
        ? `${record.family_contact_name}${record.family_telegram_chat_id ? ` (Telegram ID: ${record.family_telegram_chat_id})` : ""}`
        : "Belum diatur",
    ],
    ["Waktu Dibuat", formatDateTimeID(record.created_at)],
  ]);

  // Section 2: Data Terduga Penipu & Transaksi
  drawSectionTitle("2. Data Terduga Penipu & Rincian Transaksi");
  const d = record.extracted_data;
  drawKeyValueRows([
    ["Bank / E-Wallet Tujuan", d.bankName || "-"],
    ["No. Rekening / E-Wallet", d.accountNumber || "-"],
    ["Nama Pemilik Rekening", d.accountHolder || "-"],
    ["Nominal Kerugian", formatRupiah(d.amount)],
    [
      "Tanggal & Jam Transaksi",
      `${d.transactionDate ? formatDateID(d.transactionDate) : "-"} ${d.transactionTime ? `pukul ${d.transactionTime} WIB` : ""}`,
    ],
    ["Nomor Referensi Transfer", d.referenceNumber || "-"],
    ["Nomor HP / WA Penipu", d.scammerPhone || "-"],
    ["Link / Situs Palsu", d.phishingUrl || "-"],
    ["Platform & Modus", `${d.scamPlatform || "-"} / ${d.scamCategory || "-"}`],
  ]);

  // Section 3: Registry Match Alert
  if (record.registry_matches.length > 0) {
    drawSectionTitle("3. Temuan Buku Catatan Penipu (Pencocokan Otomatis)");
    for (const m of record.registry_matches) {
      const matchLines = wrapText(m.summary, fontRegular, 9, CONTENT_W - 24);
      const boxH = matchLines.length * 13 + 24;
      ensureSpace(boxH + 6);
      page.drawRectangle({
        x: MARGIN,
        y: y - boxH,
        width: CONTENT_W,
        height: boxH,
        color: redSoft,
        borderColor: red,
        borderWidth: 0.75,
      });
      page.drawText(
        safeAscii(
          `[COCOK] ${m.record.category} (${m.record.report_count} laporan sebelumnya)`
        ),
        {
          x: MARGIN + 10,
          y: y - 14,
          size: 8.8,
          font: fontBold,
          color: red,
        }
      );
      matchLines.forEach((line, idx) => {
        page.drawText(line, {
          x: MARGIN + 10,
          y: y - 28 - idx * 13,
          size: 9,
          font: fontRegular,
          color: navy,
        });
      });
      y -= boxH + 6;
    }
    y -= 6;
  }

  // Section 4: Kronologi Kejadian
  drawSectionTitle(
    record.registry_matches.length > 0
      ? "4. Kronologi Kejadian & Isi Surat Laporan"
      : "3. Kronologi Kejadian & Isi Surat Laporan"
  );
  const narrativeLines = wrapText(
    record.report_narrative || d.chronology || record.user_story,
    fontRegular,
    9.4,
    CONTENT_W - 20
  );
  for (const line of narrativeLines) {
    ensureSpace(15);
    page.drawText(line, {
      x: MARGIN + 10,
      y: y - 10,
      size: 9.4,
      font: fontRegular,
      color: navy,
    });
    y -= 13.5;
  }
  y -= 12;

  // Section 5: Lampiran Bukti & Tujuan Pengiriman
  const nextIdx = record.registry_matches.length > 0 ? 5 : 4;
  drawSectionTitle(`${nextIdx}. Lampiran Bukti & Penerima Laporan`);
  const evidenceText =
    record.evidence_files.length > 0
      ? record.evidence_files
          .map((f, i) => `${i + 1}. ${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB)`)
          .join("\n")
      : "Tidak ada lampiran gambar (laporan berdasarkan kronologi teks pelapor).";
  const targets = [
    record.selected_channels.bank ? "Unit Anti-Fraud Bank Tujuan (Simulasi Mock Endpoint)" : null,
    record.selected_channels.iasc ? "Indonesia Anti-Scam Centre / IASC OJK (Simulasi Mock Endpoint)" : null,
    record.selected_channels.komdigi ? "Aduan Konten / Phishing Komdigi (Simulasi Mock Endpoint)" : null,
    record.selected_channels.telegram ? "Kontak Keluarga / Teman Dekat (Telegram Bot API)" : null,
  ]
    .filter(Boolean)
    .join("\n");

  drawKeyValueRows([
    ["Daftar Bukti Digital", evidenceText],
    ["Instansi & Kontak Tujuan", targets || "Belum dipilih"],
    [
      "Persetujuan Manusia",
      record.approved_at
        ? `DISETUJUI oleh ${record.approved_by || "Pelapor"} pada ${formatDateTimeID(record.approved_at)}`
        : "Menunggu peninjauan & persetujuan eksplisit dari Pelapor",
    ],
  ]);

  // Delivery receipts if dispatched
  if (dispatchLogs.length > 0) {
    drawSectionTitle(`${nextIdx + 1}. Tanda Bukti Pengiriman`);
    drawKeyValueRows(
      dispatchLogs.map((log) => [
        log.recipient_name,
        `${log.status.toUpperCase()} | Ref: ${log.reference_number} | Mode: ${log.delivery_mode} | ${formatDateTimeID(log.sent_at)}`,
      ])
    );
  }

  // Disclaimer Footer on every page
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: MARGIN, y: 40 },
      end: { x: PAGE_W - MARGIN, y: 40 },
      thickness: 0.6,
      color: lineCol,
    });
    p.drawText(
      "Dokumen dibuat oleh Golden Hour Scam Response Agent. Pengiriman ke instansi menggunakan endpoint simulasi (mock) untuk demonstrasi.",
      {
        x: MARGIN,
        y: 26,
        size: 7.2,
        font: fontRegular,
        color: muted,
      }
    );
    p.drawText(`Halaman ${idx + 1} dari ${pages.length}`, {
      x: PAGE_W - MARGIN - 72,
      y: 26,
      size: 7.2,
      font: fontBold,
      color: slate,
    });
  });

  return pdfDoc.save();
}
