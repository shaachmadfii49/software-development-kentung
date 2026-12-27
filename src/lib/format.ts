import type { CaseStatus, RiskLevel } from "@/types/scam";

export function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Belum diketahui";
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTimeID(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return "-";
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date) + " WIB";
}

export function formatDateID(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function normalizeAccountNumber(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export function normalizeDomain(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return "";
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return trimmed
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .split("?")[0];
  }
}

export function generateTicketNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `GH-${y}${m}${d}-${rand}`;
}

export function generateReferenceCode(prefix: string): string {
  const now = new Date();
  const stamp = `${String(now.getHours()).padStart(2, "0")}${String(
    now.getMinutes()
  ).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${stamp}-${rand}`;
}

export function statusLabel(status: CaseStatus): string {
  switch (status) {
    case "NEEDS_CLARIFICATION":
      return "Perlu Klarifikasi";
    case "AWAITING_APPROVAL":
      return "Menunggu Izin Anda";
    case "DISPATCHED":
      return "Terkirim";
    case "CANCELLED":
      return "Dibatalkan";
  }
}

export function statusTone(status: CaseStatus): string {
  switch (status) {
    case "NEEDS_CLARIFICATION":
      return "bg-caution-soft text-caution border-caution-border";
    case "AWAITING_APPROVAL":
      return "bg-raised text-ink border-line-strong";
    case "DISPATCHED":
      return "bg-positive-soft text-positive border-positive-border";
    case "CANCELLED":
      return "bg-raised text-ink-muted border-line";
  }
}

export function riskTone(level: RiskLevel): {
  badge: string;
  bar: string;
  text: string;
  bg: string;
  border: string;
  dot: string;
} {
  switch (level) {
    case "KRITIS":
      return {
        badge: "bg-signal-soft text-signal border border-signal-border",
        bar: "bg-signal",
        text: "text-signal",
        bg: "bg-surface",
        border: "border-signal-border",
        dot: "bg-signal",
      };
    case "TINGGI":
      return {
        badge: "bg-caution-soft text-caution border border-caution-border",
        bar: "bg-[#c2410c]",
        text: "text-[#c2410c]",
        bg: "bg-surface",
        border: "border-caution-border",
        dot: "bg-[#c2410c]",
      };
    case "SEDANG":
      return {
        badge: "bg-caution-soft text-caution border border-caution-border",
        bar: "bg-caution",
        text: "text-caution",
        bg: "bg-surface",
        border: "border-line",
        dot: "bg-caution",
      };
    case "RENDAH":
      return {
        badge: "bg-positive-soft text-positive border border-positive-border",
        bar: "bg-positive",
        text: "text-positive",
        bg: "bg-surface",
        border: "border-line",
        dot: "bg-positive",
      };
  }
}

export function fieldLabelID(field: string): string {
  const map: Record<string, string> = {
    bankName: "Nama Bank / E-Wallet",
    accountNumber: "Nomor Rekening / E-Wallet Penipu",
    accountHolder: "Nama Pemilik Rekening",
    amount: "Nominal Kerugian (Rp)",
    transactionDate: "Tanggal Transfer",
    transactionTime: "Jam Transfer",
    scammerPhone: "Nomor HP / WhatsApp Penipu",
    phishingUrl: "Link / Website Palsu",
    scamPlatform: "Platform Kejadian",
    scamCategory: "Kategori Modus",
    referenceNumber: "Nomor Referensi Transfer",
    chronology: "Kronologi Singkat",
  };
  return map[field] ?? field;
}

export function safeAscii(text: string): string {
  // Replace characters outside WinAnsi range so pdf-lib standard fonts never crash
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, " ");
}

export function todayJakarta(): { date: string; time: string } {
  const now = new Date();
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (parts: Intl.DateTimeFormatPart[], type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return {
    date: `${get(dateParts, "year")}-${get(dateParts, "month")}-${get(dateParts, "day")}`,
    time: `${get(timeParts, "hour")}:${get(timeParts, "minute")}`,
  };
}
