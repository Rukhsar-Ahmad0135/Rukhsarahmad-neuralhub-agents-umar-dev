"use client";

import React, { useState } from "react";
import { FileText, Upload, Loader2, Check, FlaskConical, Activity, Image, FileCheck, LucideIcon } from "lucide-react";

type DocType = "Lab Report" | "Wellness" | "Imaging" | "Other";

type Doc = {
  name: string;
  date: string;
  size: string;
  type: DocType;
};

const TYPE_CONFIG: Record<DocType, { icon: LucideIcon; badge: string; iconBg: string }> = {
  "Lab Report": { icon: FlaskConical, badge: "bg-violet-50 text-violet-700 border-violet-200", iconBg: "bg-violet-50 text-violet-600 border-violet-100" },
  "Wellness": { icon: Activity, badge: "bg-sky-50 text-sky-700 border-sky-200", iconBg: "bg-sky-50 text-sky-600 border-sky-100" },
  "Imaging": { icon: Image, badge: "bg-teal-50 text-teal-700 border-teal-200", iconBg: "bg-teal-50 text-teal-600 border-teal-100" },
  "Other": { icon: FileCheck, badge: "bg-gray-50 text-gray-600 border-gray-200", iconBg: "bg-gray-50 text-gray-500 border-gray-100" },
};

export default function DocumentsManager() {
  const [docs, setDocs] = useState<Doc[]>([
    { name: "Annual Wellness Report 2025", date: "May 28, 2025", size: "2.4 MB", type: "Wellness" },
    { name: "Lab Results — Lipid Panel", date: "Jan 15, 2025", size: "1.1 MB", type: "Lab Report" },
  ]);

  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "uploaded">("idle");
  const [previewDoc, setPreviewDoc] = useState<Doc | null>(null);

  const handleUpload = () => {
    setUploadStatus("uploading");
    setTimeout(() => {
      setDocs(prev => [
        { name: "Clinical Record Jun 2025", date: "Jun 12, 2025", size: "1.8 MB", type: "Other" },
        ...prev,
      ]);
      setUploadStatus("uploaded");
      setTimeout(() => setUploadStatus("idle"), 2000);
    }, 1200);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-1 duration-300">

      <div className="pb-5 border-b border-[var(--border-soft)]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--primary)] tracking-tight">Health Documents</h2>
            <p className="text-sm text-[var(--on-surface-muted)] mt-1">
              Clinical records, lab results, and imaging reports.
            </p>
          </div>
          <button
            onClick={handleUpload}
            disabled={uploadStatus !== "idle"}
            className="cursor-pointer shrink-0 flex items-center gap-2 rounded-full border border-[var(--primary)] bg-white px-5 py-2.5 text-sm font-bold text-[var(--primary)] hover:bg-[var(--surface-low)] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploadStatus === "idle" && <><Upload className="h-4 w-4" /> Upload Document</>}
            {uploadStatus === "uploading" && <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</>}
            {uploadStatus === "uploaded" && <><Check className="h-4 w-4" /> Uploaded</>}
          </button>
        </div>
      </div>

      {/* Upload Drop Area */}
      <div className="rounded-xl border-2 border-dashed border-[var(--border-mid)] p-6 text-center hover:border-[var(--primary)] hover:bg-[var(--surface-low)] transition-all cursor-pointer group" onClick={handleUpload}>
        <div className="flex flex-col items-center gap-2">
          <div className="h-10 w-10 rounded-xl bg-[var(--surface-low)] border border-[var(--border-soft)] flex items-center justify-center group-hover:bg-[var(--primary)] group-hover:border-[var(--primary)] transition-colors">
            <Upload className="h-5 w-5 text-[var(--primary)] group-hover:text-white transition-colors" />
          </div>
          <p className="text-sm font-semibold text-[var(--on-surface-muted)]">
            Drop files here or <span className="text-[var(--primary)] underline underline-offset-2">browse</span>
          </p>
          <p className="text-xs text-[var(--on-surface-muted)]/60 font-mono">PDF, JPEG, PNG · Max 25 MB</p>
        </div>
      </div>

      {/* Documents List */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">
            {docs.length} Document{docs.length !== 1 ? "s" : ""}
          </p>
          <div className="flex-1 h-px bg-[var(--border-soft)]" />
        </div>

        <div className="rounded-xl border border-[var(--border-soft)] overflow-hidden bg-white">
          {/* List header */}
          <div className="hidden sm:grid grid-cols-[auto_1fr_auto_auto_auto] gap-4 items-center px-5 py-2.5 border-b border-[var(--border-soft)] bg-[var(--neutral)]">
            <div className="w-9" />
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">Document</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">Type</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">Date</p>
            <div className="w-16" />
          </div>

          <ul className="divide-y divide-[var(--border-soft)]">
            {docs.map((doc, idx) => {
              const cfg = TYPE_CONFIG[doc.type];
              const Icon = cfg.icon;
              return (
                <li key={idx} className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto_auto_auto] gap-4 items-center px-5 py-4 hover:bg-[var(--neutral)] transition-colors">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${cfg.iconBg}`}>
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--primary)] truncate">{doc.name}</p>
                    <p className="font-mono text-xs text-[var(--on-surface-muted)] mt-0.5">{doc.size}</p>
                  </div>

                  <span className={`hidden sm:inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cfg.badge}`}>
                    {doc.type}
                  </span>

                  <span className="hidden sm:block font-mono text-xs text-[var(--on-surface-muted)] whitespace-nowrap">
                    {doc.date}
                  </span>

                  <button
                    onClick={() => setPreviewDoc(doc)}
                    className="cursor-pointer text-sm font-bold text-[var(--primary)] hover:text-white hover:bg-[var(--primary)] px-4 py-1.5 rounded-full border border-[var(--primary)] transition-all text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 self-start sm:self-auto whitespace-nowrap"
                  >
                    View
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[var(--border-soft)] shadow-2xl p-8 max-w-sm w-full text-center animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border ${TYPE_CONFIG[previewDoc.type].iconBg}`}>
              {React.createElement(TYPE_CONFIG[previewDoc.type].icon, { className: "h-7 w-7", strokeWidth: 2 })}
            </div>
            <h3 className="font-bold text-[var(--primary)] text-base mb-1">{previewDoc.name}</h3>
            <p className="font-mono text-xs text-[var(--on-surface-muted)]">{previewDoc.date} · {previewDoc.size}</p>
            <p className="mt-4 text-xs text-[var(--on-surface-muted)] leading-relaxed">Document preview is not available in this environment. In production, this would open the full document viewer.</p>
            <button
              onClick={() => setPreviewDoc(null)}
              className="cursor-pointer mt-6 w-full rounded-full bg-[var(--primary)] py-2.5 text-sm font-bold text-white hover:bg-[var(--primary-light)] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}