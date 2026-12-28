import type {
  ExtractedScamData,
  RecoveryChecklistItem,
  RegistryMatch,
  RiskAssessment,
  RiskFactor,
  RiskLevel,
} from "@/types/scam";

/**
 * SISTEM BIASA (KALKULATOR DETERMINISTIK - TANPA AI):
 * Menghitung skor bahaya 0-100 dan status Golden Hour berdasarkan rumus transparan
 * sehingga AI tidak pernah mengarang tingkat urgensi.
 */
export function calculateRiskAssessment(
  data: ExtractedScamData,
  matches: RegistryMatch[]
): RiskAssessment {
  const factors: RiskFactor[] = [];
  let score = 0;
  const addFactor = (factor: RiskFactor) => {
    score += factor.points;
    factors.push(factor);
  };

  // Waktu sejak transfer (Golden Hour = 60 menit pertama)
  let minutesSinceTransfer: number | null = null;
  let goldenHourRemainingMinutes: number | null = null;
  let isWithinGoldenHour = false;

  if (data.transactionDate) {
    const timePart =
      data.transactionTime && /^\d{2}:\d{2}$/.test(data.transactionTime)
        ? data.transactionTime
        : "12:00";
    const txDate = new Date(`${data.transactionDate}T${timePart}:00+07:00`);
    if (!Number.isNaN(txDate.getTime())) {
      const diffMs = Date.now() - txDate.getTime();
      minutesSinceTransfer = Math.max(0, Math.round(diffMs / 60000));
      goldenHourRemainingMinutes = Math.max(0, 60 - minutesSinceTransfer);
      isWithinGoldenHour = minutesSinceTransfer <= 60;
    }
  }

  if (minutesSinceTransfer === null) {
    addFactor({
      code: "UNKNOWN_TIME",
      label: "Waktu transfer belum pasti",
      points: 10,
      reason: "Asumsi darurat standar digunakan sampai jam transaksi dikonfirmasi.",
      severity: "medium",
    });
  } else if (minutesSinceTransfer <= 60) {
    addFactor({
      code: "GOLDEN_HOUR_ACTIVE",
      label: "Masih dalam Golden Hour (<= 60 menit)",
      points: 30,
      reason: `Transaksi terjadi sekitar ${minutesSinceTransfer} menit lalu. Peluang pemblokiran dana masih paling tinggi jika dilaporkan sekarang.`,
      severity: "critical",
    });
  } else if (minutesSinceTransfer <= 360) {
    addFactor({
      code: "RECENT_TRANSFER",
      label: "Transaksi sangat baru (1-6 jam lalu)",
      points: 20,
      reason: `Transaksi terjadi sekitar ${Math.round(minutesSinceTransfer / 60)} jam lalu. Segera laporkan sebelum dana berpindah berlapis.`,
      severity: "high",
    });
  } else if (minutesSinceTransfer <= 1440) {
    addFactor({
      code: "SAME_DAY",
      label: "Terjadi dalam 24 jam terakhir",
      points: 12,
      reason: "Masih dalam periode pelaporan cepat hari yang sama.",
      severity: "medium",
    });
  } else {
    addFactor({
      code: "OLDER_INCIDENT",
      label: "Kejadian lebih dari 24 jam",
      points: 6,
      reason: "Peluang blokir otomatis menurun, namun pelaporan tetap penting untuk penyelidikan dan pencegahan korban lain.",
      severity: "low",
    });
  }

  // Kecocokan dengan Buku Catatan Penipu
  if (matches.length > 0) {
    const totalReports = matches.reduce((sum, m) => sum + m.record.report_count, 0);
    const hasVerified = matches.some((m) => m.record.verified_level === "verified");
    addFactor({
      code: "REGISTRY_HIT",
      label: "Cocok di Buku Catatan Penipu",
      points: Math.min(35, 18 + (hasVerified ? 10 : 5) + Math.min(7, totalReports)),
      reason: `Ditemukan ${matches.length} kecocokan identitas dengan total ${totalReports} laporan terdahulu.`,
      severity: "critical",
    });
  }

  // Besaran nominal kerugian
  const amount = data.amount ?? 0;
  if (amount >= 10_000_000) {
    addFactor({
      code: "AMOUNT_VERY_HIGH",
      label: "Nominal kerugian sangat besar (>= Rp 10 juta)",
      points: 25,
      reason: "Kerugian finansial berat membutuhkan eskalasi blokir rekening segera.",
      severity: "critical",
    });
  } else if (amount >= 2_000_000) {
    addFactor({
      code: "AMOUNT_HIGH",
      label: "Nominal kerugian tinggi (Rp 2 - 10 juta)",
      points: 18,
      reason: "Nilai transaksi signifikan dan rawan segera dipecah atau ditarik tunai.",
      severity: "high",
    });
  } else if (amount >= 500_000) {
    addFactor({
      code: "AMOUNT_MEDIUM",
      label: "Nominal kerugian menengah (Rp 500 rb - 2 jt)",
      points: 10,
      reason: "Tetap wajib segera dibekukan dan didokumentasikan.",
      severity: "medium",
    });
  } else if (amount > 0) {
    addFactor({
      code: "AMOUNT_LOW",
      label: "Nominal kerugian kecil (< Rp 500 rb)",
      points: 5,
      reason: "Sering kali menjadi uji coba penipu sebelum meminta transfer lebih besar.",
      severity: "low",
    });
  }

  // Link Phishing / Situs Palsu
  if (data.phishingUrl && data.phishingUrl.trim().length > 4) {
    addFactor({
      code: "PHISHING_URL",
      label: "Terdapat link / situs phishing aktif",
      points: 12,
      reason: "Risiko kebocoran password/OTP dan potensi korban baru. Wajib dilaporkan ke Komdigi.",
      severity: "high",
    });
  }

  // Kualitas bukti (hanya catatan, tidak menurunkan urgensi drastis)
  if (data.clarityScore < 0.7) {
    addFactor({
      code: "CLARITY_CHECK",
      label: "Bukti perlu konfirmasi manual",
      points: 0,
      reason: "Foto/teks dinilai belum 100% jelas. Pastikan seluruh angka dikoreksi sebelum menekan Setuju.",
      severity: "medium",
    });
  }

  const finalScore = Math.min(100, Math.max(5, score));

  let level: RiskLevel = "RENDAH";
  let headline = "Tetap Waspada — Dokumentasikan & Pantau";
  let recommendation =
    "Lengkapi bukti, periksa kembali data pelaku, dan kirim laporan agar akun penipu tercatat.";

  if (finalScore >= 75) {
    level = "KRITIS";
    headline = "Ini gawat banget, harus segera lapor sekarang!";
    recommendation =
      "Jangan tunda! Verifikasi nomor rekening & nominal di bawah, lalu tekan SETUJU agar laporan terkirim ke Bank, IASC/OJK, Komdigi, dan keluarga sekarang juga.";
  } else if (finalScore >= 50) {
    level = "TINGGI";
    headline = "Tingkat Bahaya Tinggi — Eskalasi Cepat Disarankan";
    recommendation =
      "Segera periksa data dan kirim laporan resmi ke bank tujuan dan IASC/OJK untuk meningkatkan peluang penahanan dana.";
  } else if (finalScore >= 30) {
    level = "SEDANG";
    headline = "Tingkat Bahaya Sedang — Lapor & Amankan Akun";
    recommendation =
      "Periksa detail bukti dan kirim laporan pencegahan. Jangan lupa ganti kata sandi akun terkait.";
  }

  return {
    score: finalScore,
    level,
    headline,
    recommendation,
    minutesSinceTransfer,
    goldenHourRemainingMinutes,
    isWithinGoldenHour,
    factors,
  };
}

export function buildDefaultRecoveryChecklist(
  data: ExtractedScamData
): RecoveryChecklistItem[] {
  const item = (
    id: string,
    title: string,
    description: string,
    priority: RecoveryChecklistItem["priority"]
  ): RecoveryChecklistItem => ({ id, title, description, priority, completed: false });

  const items = [
    item(
      "call_official_bank",
      `Telepon call center RESMI ${data.bankName || "bank Anda"}`,
      "Sampaikan Nomor Tiket & Surat PDF yang baru diunduh. Jangan pernah mencari nomor CS di komentar media sosial atau iklan mesin pencari.",
      "DARURAT"
    ),
    item(
      "change_passwords",
      "Ganti password & aktifkan 2FA (autentikasi dua langkah)",
      "Ubah PIN/password mobile banking, email utama, WhatsApp, dan e-wallet yang mungkin terhubung atau pernah diketik di link pelaku.",
      "DARURAT"
    ),
    item(
      "beware_recovery_scam",
      'Abaikan tawaran jasa "uang bisa balik asal bayar dulu"',
      "Penipuan lanjutan (recovery scam) sering menargetkan korban baru dengan mengaku pengacara/hacker/polisi siber dan meminta biaya di muka.",
      "DARURAT"
    ),
    item(
      "block_and_archive",
      "Blokir nomor pelaku, tapi JANGAN hapus chat asli",
      "Simpan tangkapan layar utuh, riwayat panggilan, bukti mutasi, dan PDF laporan ini untuk keperluan polisi / bank jika diminta bukti tambahan.",
      "TINGGI"
    ),
  ];

  if (data.phishingUrl) {
    items.push(
      item(
        "device_security_scan",
        "Cek aplikasi asing & cabut sesi login perangkat",
        "Karena terdapat link mencurigakan, periksa menu Perangkat Tertaut di WhatsApp dan daftar aplikasi terinstal (hapus file .APK asing).",
        "DARURAT"
      )
    );
  }

  items.push(
    item(
      "follow_up_official",
      "Catat & pantau tindak lanjut resmi IASC / OJK (Indonesia Anti-Scam Centre)",
      "Aplikasi ini mengirim ke endpoint simulasi untuk demo. Untuk kasus uang nyata di Indonesia, segera buat laporan asli di portal resmi IASC (iasc.ojk.go.id) dan cekrekening.id / aduankonten.id.",
      "PENTING"
    )
  );

  return items;
}
