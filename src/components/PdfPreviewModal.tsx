"use client";

import { useEffect } from "react";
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
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau surat laporan PDF ${ticketNumber}`}
    >
      <div
        className="animate-enter w-full max-w-4xl h-[86vh] bg-surface rounded-2xl shadow-float border border-line flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 bg-surface">
          <div className="min-w-0">
            <h3 className="font-medium text-ink text-sm truncate">
              Surat laporan PDF · <span className="font-mono">{ticketNumber}</span>
            </h3>
            <p className="text-xs text-ink-muted">
              Dibuat secara deterministik oleh sistem menggunakan pdf-lib
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-press inline-flex items-center gap-1.5 h-8 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-raised"
            >
              <ExternalLink className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
              Tab baru
            </a>
            <a
              href={pdfUrl}
              download={`Laporan-GoldenHour-${ticketNumber}.pdf`}
              className="btn-press inline-flex items-center gap-1.5 h-8 rounded-lg bg-ink px-3 text-xs font-medium text-surface hover:bg-ink/90"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              Unduh PDF
            </a>
            <button
              onClick={onClose}
              className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink"
              aria-label="Tutup pratinjau"
              title="Tutup (Esc)"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
        <iframe
          src={pdfUrl}
          title={`Surat Laporan ${ticketNumber}`}
          className="w-full flex-1 bg-raised"
        />
      </div>
    </div>
  );
}
