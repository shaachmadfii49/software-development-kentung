import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Golden Hour — Tanggap Darurat Penipuan Digital",
  description:
    "Asisten tanggap darurat yang membaca bukti penipuan, memeriksa rekening terduga, menyusun surat laporan PDF, menunggu persetujuan pelapor, lalu mengirim laporan ke bank, IASC/OJK, Komdigi, dan keluarga.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Schibsted+Grotesk:wght@500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-canvas text-ink">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
        <footer className="border-t border-line bg-surface mt-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-ink-muted">
            <p>
              <span className="font-medium text-ink">Golden Hour</span> adalah prototipe tanggap darurat penipuan digital. AI membaca bukti, sistem menghitung risiko, dan kamu yang menyetujui setiap pengiriman.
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
