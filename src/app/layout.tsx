import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Golden Hour — Tanggap Darurat Penipuan Digital",
  description:
    "Asisten tanggap darurat yang membaca bukti penipuan, memeriksa rekening terduga, menyusun surat laporan PDF, menunggu persetujuan pelapor, lalu mengirim laporan ke bank, IASC/OJK, Komdigi, dan keluarga.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen flex flex-col font-sans bg-canvas text-ink">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
        <footer className="border-t border-line bg-surface mt-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-ink-muted">
            <p>
              <span className="font-medium text-ink">Golden Hour</span> — Prototipe tanggap darurat penipuan digital (AI Agent · Sistem Deterministik · Pelapor)
            </p>
            <p>
              Pengiriman ke bank, IASC, dan Komdigi memakai endpoint simulasi. Untuk kasus nyata, lapor juga ke kanal resmi terkait.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
