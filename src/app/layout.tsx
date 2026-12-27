import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Golden Hour — Agen Tanggap Darurat Penipuan Digital",
  description:
    "Asisten darurat yang membaca bukti penipuan, mengecek rekening penipu, menyusun surat laporan PDF, menunggu izin kamu, lalu mengirim laporan ke bank, IASC/OJK, Komdigi, dan keluarga.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col font-sans bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              <strong className="text-slate-700">Golden Hour</strong> — Prototipe Agen Tanggap Darurat Penipuan Digital (3 Peran: AI Agent · Sistem Deterministik · Manusia).
            </p>
            <p>
              Pengiriman ke Bank / IASC / Komdigi menggunakan endpoint simulasi (mock). Untuk kasus uang nyata, lapor juga ke kanal resmi bank &amp; IASC OJK.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
