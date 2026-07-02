"use client";

import React, { useState } from "react";
import { Loader2, CheckCircle2, ShieldCheck, Database, Clock, AlertTriangle, LucideIcon } from "lucide-react";

type RetentionKey = "3_months" | "6_months" | "12_months" | "indefinite";

const RETENTION_LABELS: Record<RetentionKey, string> = {
  "3_months": "3 Months",
  "6_months": "6 Months",
  "12_months": "12 Months",
  "indefinite": "Indefinite",
};

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onChange}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`
        cursor-pointer relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2
        ${checked
          ? "bg-emerald-500 border-emerald-500 focus:ring-emerald-400/40"
          : "bg-gray-200 border-gray-200 focus:ring-gray-300/40"}
      `}
    >
      <span
        className={`
          inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-300
          ${checked ? "translate-x-5" : "translate-x-0.5"}
        `}
      />
    </button>
  );
}

type PrivacyCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
  warning?: string;
};

function PrivacyCard({ icon: Icon, title, description, children, warning }: PrivacyCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-low)] border border-[var(--border-soft)]">
            <Icon className="h-4 w-4 text-[var(--primary)]" strokeWidth={2} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-[var(--primary)]">{title}</p>
            <p className="text-xs text-[var(--on-surface-muted)] mt-1 leading-relaxed max-w-lg">{description}</p>
            {warning && (
              <div className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 font-medium">{warning}</p>
              </div>
            )}
          </div>
        </div>
        <div className="shrink-0 pt-0.5">{children}</div>
      </div>
    </div>
  );
}

export default function PrivacySettings() {
  const [privacy, setPrivacy] = useState({
    shareData: true,
    agentAccess: true,
    dataRetention: "12_months" as RetentionKey,
  });

  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const handleSave = () => {
    setSaveStatus("saving");
    setTimeout(() => {
      setSaveStatus("saved");
      setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      setTimeout(() => setSaveStatus("idle"), 3000);
    }, 700);
  };

  const retentionOptions: { value: RetentionKey; label: string }[] = [
    { value: "3_months", label: "3 Months" },
    { value: "6_months", label: "6 Months" },
    { value: "12_months", label: "12 Months" },
    { value: "indefinite", label: "Indefinite" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-1 duration-300">

      <div className="pb-5 border-b border-[var(--border-soft)]">
        <h2 className="text-xl font-bold text-[var(--primary)] tracking-tight">Privacy & Security</h2>
        <p className="text-sm text-[var(--on-surface-muted)] mt-1">
          Control how your clinical data is used, stored, and shared.
        </p>
      </div>

      {/* Status summary strip */}
      <div className="flex items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] px-5 py-3 flex-wrap">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        <p className="text-xs font-semibold text-[var(--on-surface-muted)]">Current settings:</p>
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${privacy.agentAccess ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-gray-50 border-gray-200 text-gray-600"}`}>
          Agent access {privacy.agentAccess ? "on" : "off"}
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${privacy.shareData ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-gray-50 border-gray-200 text-gray-600"}`}>
          Data donation {privacy.shareData ? "on" : "off"}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-700">
          Retention: {RETENTION_LABELS[privacy.dataRetention]}
        </span>
      </div>

      <div className="space-y-4">

        {/* Agent Access */}
        <PrivacyCard
          icon={Database}
          title="Share Data with AI Agents"
          description="Allow clinical AI agents to read your profile, medications, and allergies for personalised health insights. Disabling this means agents will have no access to your medical history."
          warning={!privacy.agentAccess ? "Agents will not personalise responses without this enabled." : undefined}
        >
          <Toggle
            checked={privacy.agentAccess}
            onChange={() => setPrivacy(p => ({ ...p, agentAccess: !p.agentAccess }))}
            label="Toggle agent data sharing"
          />
        </PrivacyCard>

        {/* Anonymous Data */}
        <PrivacyCard
          icon={ShieldCheck}
          title="Anonymous Data Donation"
          description="Contribute fully anonymised health data to help improve AI medical models. No personally identifiable information (PII) is ever shared — only de-identified statistical patterns."
        >
          <Toggle
            checked={privacy.shareData}
            onChange={() => setPrivacy(p => ({ ...p, shareData: !p.shareData }))}
            label="Toggle anonymous data donation"
          />
        </PrivacyCard>

        {/* Data Retention */}
        <div className="rounded-xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-low)] border border-[var(--border-soft)]">
              <Clock className="h-4 w-4 text-[var(--primary)]" strokeWidth={2} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-[var(--primary)]">Data Retention Period</p>
              <p className="text-xs text-[var(--on-surface-muted)] mt-1 leading-relaxed max-w-lg">
                How long your interaction history and uploaded documents are securely stored before permanent deletion.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {retentionOptions.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setPrivacy(p => ({ ...p, dataRetention: opt.value }))}
                    className={`
                      cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold border transition-all
                      ${privacy.dataRetention === opt.value
                        ? "bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm"
                        : "bg-white text-[var(--on-surface-muted)] border-[var(--border-soft)] hover:border-[var(--primary)] hover:text-[var(--primary)]"}
                    `}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {privacy.dataRetention === "indefinite" && (
                <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 max-w-md">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700 font-medium">Your data will be stored until you manually request deletion.</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Footer Save */}
      <div className="flex items-center justify-between border-t border-[var(--border-soft)] pt-5">
        {saveStatus === "saved" && savedAt ? (
          <p className="text-xs font-mono text-emerald-600 font-semibold">✓ Preferences saved at {savedAt}</p>
        ) : (
          <p className="text-xs text-[var(--on-surface-muted)]">Changes take effect immediately after saving.</p>
        )}
        <button
          onClick={handleSave}
          disabled={saveStatus === "saving"}
          className="cursor-pointer btn btn-primary flex items-center justify-center min-w-[140px] text-sm py-2.5 px-6 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {saveStatus === "idle" && "Save Preferences"}
          {saveStatus === "saving" && <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving…</>}
          {saveStatus === "saved" && <><CheckCircle2 className="h-4 w-4 mr-2" /> Saved</>}
        </button>
      </div>
    </div>
  );
}