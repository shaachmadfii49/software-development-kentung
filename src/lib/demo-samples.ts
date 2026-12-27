export interface DemoScenario {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  userStory: string;
  victimName: string;
  victimContact: string;
  familyContactName: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "phishing_clear",
    badge: "Kasus Kritis + Link Phishing",
    title: "CS Bank Palsu & Rekening Penipu Berulang",
    subtitle: "Data lengkap, langsung cocok di Buku Catatan Penipu & aktifkan laporan Komdigi",
    userStory:
      "Tolong aku barusan ketipu! Tadi ada WA dari nomor 081299887766 ngaku CS bank bilang kartu aku mau kena biaya bulanan baru. Aku disuruh buka link https://blokir-kartu-bca-resmi.example.com/verifikasi lalu transfer Rp 4.500.000 ke rekening BCA 884012349901 a.n. BUDI SANTOSO sekitar 15 menit lalu. No referensi TRF-99881122. Setelah transfer nomorku langsung diblokir!",
    victimName: "Rina Kartika",
    victimContact: "081355443322",
    familyContactName: "Kak Andi (Keluarga)",
  },
  {
    id: "blurry_evidence",
    badge: "Uji Anti-Ngarang (Foto Buram)",
    title: "Bukti Tidak Lengkap — AI Tanya Dulu",
    subtitle: "Menunjukkan cara AI berhenti dan bertanya ke manusia sebelum membuat laporan",
    userStory:
      "Aku panik banget barusan transfer ke orang yang nawarin kerja part-time like video di Telegram. Fotonya agak buram dan kepotong, aku lupa nominal persis sama nomor rekeningnya. Kayaknya sekitar sejutaan ke Mandiri.",
    victimName: "Dimas Pratama",
    victimContact: "082199001122",
    familyContactName: "Ibu Sari",
  },
];
