"use client";

import { Download, ExternalLink, X } from "lucide-react";

interface PdfPreviewModalProps {
  open: boolean;
  onClose: () => void;
  pdfUrl: string;
  ticketNumber: string;
}

export function PdfPreviewModal({
  open,
  onClose,
  pdfUrl,
  ticketNumber,
}: PdfPreviewModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[85vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div>
            <h3 className="font-semibold text-slate-900 text-sm">
              Pratinjau Surat Laporan PDF — {ticketNumber}
            </h3>
            <p className="text-xs text-slate-500">
              Dibuat secara deterministik oleh Sistem Biasa menggunakan pdf-lib
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Tab Baru
            </a>
            <a
              href={pdfUrl}
              download={`Laporan-GoldenHour-${ticketNumber}.pdf`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh PDF
            </a>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <iframe
          src={pdfUrl}
          title={`Surat Laporan ${ticketNumber}`}
          className="w-full flex-1 bg-slate-200"
        />
      </div>
    </div>
  );
}
