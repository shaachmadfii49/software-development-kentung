# Golden Hour — Agen Tanggap Darurat Penipuan Digital

> *"Ini bukan chatbot curhat. Ini asisten darurat yang saat kamu baru ketipu langsung baca bukti, bikin laporan rapi, nunggu izin kamu, lalu otomatis ngirim laporan ke bank, instansi, dan keluarga sebelum uangmu keburu hilang."*

Dibangun sesuai arsitektur **3 Peran**:
1. **AI Agent (`@google/genai` Gemini Flash + fallback Groq)** — Membaca cerita panik & foto bukti (OCR/Vision), menyusun daftar kerja, berhenti & bertanya jika foto buram (anti-ngarang), dan merapikan isi surat laporan.
2. **Sistem Biasa / Deterministik (Non-AI)** — Menghitung skor bahaya & countdown Golden Hour (`0–100`), mencocokkan nomor rekening/HP/domain palsu di **Supabase PostgreSQL** (`scam_registry`), menyusun file **PDF A4 resmi** dengan **`pdf-lib`**, serta mengantar laporan ke endpoint mock Bank, IASC/OJK, Komdigi + **Telegram Bot API**.
3. **Kamu (Manusia / Bosnya)** — Wajib memeriksa hasil bacaan AI, boleh mengoreksi & membuat ulang surat, dan memegang kendali penuh atas tombol **SETUJU & KIRIM SEKARANG** atau **BATALKAN**.

---

## Fitur Utama

- **Lapor Cepat & Unggah Multi-Bukti**: Drag-and-drop foto bukti transfer & screenshot chat (atau coba 2 skenario demo 1 klik: *Kasus Kritis + Link Phishing* dan *Uji Anti-Ngarang: Foto Buram*).
- **Anti-Hallucination Clarification Gate**: Jika foto buram atau nomor rekening/nominal tidak terbaca yakin (`clarityScore < 0.7`), AI **tidak menebak** — AI berhenti dan mengajukan pertanyaan klarifikasi dulu.
- **Buku Catatan Penipu (`/daftar-penipu`)**: Database rekening, e-wallet, nomor HP, dan domain phishing yang bisa dicari & ditambah.
- **Kalkulator Skor Bahaya & Golden Hour**: Rumus transparan non-AI dengan rincian poin faktor risiko.
- **Surat Laporan PDF Resmi (`pdf-lib`)**: Pratinjau langsung di browser & unduh PDF lengkap dengan nomor tiket, tabel data penipu, peringatan kecocokan registry, dan tanda persetujuan manusia.
- **Hard Stop Human-in-the-Loop**: Backend (`POST /api/cases/[id]/approve`) menolak pengiriman apabila status bukan `AWAITING_APPROVAL` atau konfirmasi eksplisit belum dicentang.
- **Dispatcher Multi-Kanal**:
  - Endpoint simulasi **Unit Anti-Fraud Bank** (`/api/mock/bank`)
  - Endpoint simulasi **IASC / OJK** (`/api/mock/iasc`)
  - Endpoint simulasi **Komdigi / Aduan Phishing** (`/api/mock/komdigi`)
  - **Telegram Bot API** (pesan darurat NYATA ke keluarga / teman dekat saat env diisi!)
- **Inbox Instansi (`/mock-inbox`) & Riwayat Kasus (`/riwayat`)**: Lihat seluruh laporan yang masuk dan tanda bukti pengiriman per tiket.
- **Checklist Pemulihan Anti-Ketipu Kedua Kali**: Ganti password + 2FA, telepon call center resmi, waspada *recovery scam*, cabut sesi perangkat, dan simpan bukti asli.

---

## Teknologi

| Komponen | Teknologi |
| --- | --- |
| Framework & Bahasa | Next.js 15 (App Router) + TypeScript + Tailwind CSS |
| AI Utama (Multimodal) | Google Gemini Flash via `@google/genai` |
| AI Fallback | Groq API (`llama-4-scout` vision / `llama-3.3-70b-versatile`) |
| Database | Supabase (PostgreSQL) — otomatis fallback ke `.data/store.json` lokal jika env kosong |
| Pembuat PDF | `pdf-lib` (server-side binary PDF, tanpa headless browser) |
| Notifikasi Keluarga | Telegram Bot API |
| Validasi Data | `zod` |

---

## Cara Menjalankan di Komputer Lokal

### 1. Pastikan Node.js LTS Terpasang
Jika belum terpasang di Windows, instal Node.js LTS terlebih dahulu dari [https://nodejs.org](https://nodejs.org) atau lewat PowerShell:
```powershell
winget install OpenJS.NodeJS.LTS
```
Tutup lalu buka ulang terminal, kemudian cek:
```powershell
node -v
npm -v
```

### 2. Instal Dependensi
```powershell
npm install
```

### 3. Variabel Lingkungan (`.env.local`, Opsional untuk Mode Demo!)
Salin `.env.example` menjadi `.env.local`:
```powershell
Copy-Item .env.example .env.local
```
- **Mode Demo Langsung Jalan**: Bahkan tanpa mengisi satu pun API key, seluruh alur (ekstraksi heuristik anti-ngarang, Buku Catatan Penipu lokal, kalkulator bahaya, PDF `pdf-lib`, persetujuan manusia, mock Bank/IASC/Komdigi, dan simulasi Telegram) **sudah bekerja penuh**.
- **Aktifkan AI Nyata (Gemini Flash + Groq Fallback)**:
  - `GEMINI_API_KEY`: ambil di [Google AI Studio](https://aistudio.google.com/apikey)
  - `GROQ_API_KEY`: ambil di [Groq Console](https://console.groq.com/keys)
- **Aktifkan Database Supabase**:
  1. Buat proyek baru di [Supabase](https://supabase.com)
  2. Buka **SQL Editor** lalu jalankan seluruh isi file [`supabase/schema.sql`](supabase/schema.sql)
  3. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`
- **Aktifkan Telegram Bot Nyata**:
  1. Chat `@BotFather` di Telegram → `/newbot` → salin `TELEGRAM_BOT_TOKEN`
  2. Kirim pesan `/start` ke bot buatanmu
  3. Cari chat ID penerima lewat `@userinfobot` → isi `TELEGRAM_CHAT_ID`

### 4. Jalankan Server Pengembangan
```powershell
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser.

### 5. Build Produksi & Cek TypeScript
```powershell
npm run typecheck
npm run build
npm start
```

---

## Contoh Penggunaan (Usage Example)

1. Buka halaman utama **Darurat** (`/`).
2. Di langkah **Cerita**, klik **Coba skenario demo** atau tulis kronologi sendiri, lalu lanjut ke langkah **Bukti** dan unggah maksimal 4 gambar bukti transfer/chat.
3. Klik **Analisis bukti & susun rencana**.
   - Jika bukti kurang jelas, agen akan berhenti di tahap **Perlu klarifikasi** dan meminta pelapor melengkapi data terlebih dahulu.
   - Jika bukti jelas, sistem menghitung **skor risiko & Golden Hour**, mencocokkan **Buku Catatan Penipu**, dan menyiapkan **draf surat laporan PDF**.
4. Di langkah **Periksa**, cek data hasil AI dan draf surat. Koreksi bila ada angka yang keliru lalu klik **Simpan & buat ulang surat**.
5. Di langkah **Setujui**, pilih kanal tujuan (**Unit anti-fraud bank**, **IASC / OJK**, **Komdigi**, dan/atau **Telegram keluarga**), centang pernyataan verifikasi, lalu klik **Setuju & kirim laporan**.
6. Simpan **Nomor tiket**, unduh PDF resmi, cek tanda terima di `/mock-inbox` atau `/riwayat`, dan selesaikan **Checklist pemulihan**.

---

## Akses & Kredensial Demo (Demo Credentials)

- **Tanpa Login**: Seluruh halaman (`/`, `/riwayat`, `/daftar-penipu`, dan `/mock-inbox`) dapat diakses langsung **tanpa akun atau proses login**.
- **Skenario Demo Siap Pakai**: Tersedia skenario fiktif 1 klik lewat tombol **Coba skenario demo** di langkah Cerita untuk menguji alur lengkap dalam hitungan detik.
- **Mode Fallback Lokal**: Jika API key eksternal tidak diisi, aplikasi tetap berjalan menggunakan mode demo lokal (penyimpanan `.data/store.json`).

---

## Catatan Keamanan & Kepatuhan
- Seluruh data awal di `supabase/schema.sql` dan `src/lib/db/seed-data.ts` adalah **data fiktif untuk demonstrasi** (domain menggunakan `.example.com` / `.example.net`).
- Pengiriman ke Bank, IASC/OJK, dan Komdigi dilakukan ke endpoint tiruan (`mock`). Jika terjadi penipuan uang asli di Indonesia, segera lapor langsung ke call center resmi bank Anda dan portal resmi Indonesia Anti-Scam Centre (IASC / OJK).

---

## Lisensi & Atribusi (License & Acknowledgments)

- **Lisensi Proyek**: MIT License (hak cipta sepenuhnya milik tim pengembang).
- **Library & Layanan Pihak Ketiga**:
  - [Next.js](https://nextjs.org/) (MIT) & [React](https://react.dev/) (MIT)
  - [Tailwind CSS](https://tailwindcss.com/) (MIT) & [Lucide Icons](https://lucide.dev/) (ISC)
  - [`@google/genai`](https://www.npmjs.com/package/@google/genai) (Apache-2.0) untuk integrasi Gemini Flash
  - [`@supabase/supabase-js`](https://supabase.com/) (MIT) untuk integrasi PostgreSQL
  - [`pdf-lib`](https://pdf-lib.js.org/) (MIT) untuk pembuatan surat laporan PDF
  - [`zod`](https://zod.dev/) (MIT) untuk validasi skema data
  - Font [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk) dan [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) (SIL Open Font License 1.1)
- **Pengembangan Antarmuka**: Penyempurnaan UI mengacu pada prinsip desain dari skill `unslop` oleh Damir Sokolovsky (`@heydamir`, CC BY 4.0).
