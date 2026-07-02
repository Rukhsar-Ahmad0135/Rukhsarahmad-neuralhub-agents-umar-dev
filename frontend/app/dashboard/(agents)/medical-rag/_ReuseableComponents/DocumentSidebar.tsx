import React, { useRef } from "react";
import { Document } from "./types";

interface DocumentSidebarProps {
  documents: Document[];
  isUploading: boolean;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  isMobileView: boolean;
  handleFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  acceptedFileTypes?: string;
}

function getPdfViewUrl(cloudinaryUrl: string): string {
  return cloudinaryUrl;
}

export function DocumentSidebar({
  documents,
  isUploading,
  sidebarOpen,
  setSidebarOpen,
  isMobileView,
  handleFileUpload,
  acceptedFileTypes = ".pdf"
}: DocumentSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      {isMobileView && sidebarOpen && (
        <button
          type="button"
          aria-label="Close document sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-black/20 backdrop-blur-sm md:hidden"
        />
      )}

      <div
        className={`${isMobileView
          ? `fixed inset-y-0 left-0 z-30 w-72 max-w-[85vw] transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } transition-transform duration-300`
          : `${sidebarOpen ? "w-80" : "w-0"} shrink-0 transition-all duration-300`
          } flex flex-col overflow-hidden border-r border-[var(--border-soft)] bg-white/80 shadow-[var(--shadow-soft)] backdrop-blur-xl`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow eyebrow-primary mb-0">Knowledge Base</p>
            <h2 className="text-lg font-semibold text-[var(--primary)] tracking-tight">Documents</h2>
          </div>
          {isMobileView && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1 text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--neutral)] hover:text-[var(--on-surface)]"
            >
              ✕
            </button>
          )}
        </div>

        <div className="border-b border-[var(--border-soft)] p-5">
          <label className="block group">
            <div
              className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-soft)] bg-[var(--neutral)]/50 p-6 transition-all duration-200 hover:border-[var(--primary)] hover:bg-white hover:shadow-sm ${isUploading ? "cursor-not-allowed opacity-50" : ""
                }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                onChange={(e) => {
                  handleFileUpload(e).finally(() => {
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  });
                }}
                accept={acceptedFileTypes}
                className="hidden"
                disabled={isUploading}
              />
              <div className="text-center">
                {isUploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
                    <span className="text-sm font-medium text-[var(--primary)] mt-1">Uploading...</span>
                  </div>
                ) : (
                  <>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm mb-3 group-hover:scale-110 transition-transform duration-200">
                      <svg className="h-6 w-6 text-[var(--primary)]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0-12L8 8m4-4l4 4" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-[var(--on-surface)]">Upload PDF</p>
                    <p className="mt-1 text-xs text-[var(--on-surface-muted)]">Click or drag & drop</p>
                  </>
                )}
              </div>
            </div>
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {documents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <p className="text-sm text-[var(--on-surface-muted)] bg-[var(--neutral)] px-4 py-2 rounded-xl">No documents yet</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="group flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-soft)] bg-white p-3 shadow-sm transition-all duration-200 hover:border-[var(--primary-light)] hover:shadow-md"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--neutral)] text-lg">📄</div>
                  <div className="min-w-0 flex-1 py-0.5">
                    <p className="truncate text-sm font-semibold text-[var(--on-surface)] group-hover:text-[var(--primary)] transition-colors">{doc.originalName}</p>
                    <a
                      href={getPdfViewUrl(doc.pdfUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-medium text-[var(--primary)] hover:underline opacity-80"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View PDF
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
