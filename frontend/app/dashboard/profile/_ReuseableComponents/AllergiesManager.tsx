"use client";

import React, { useState } from "react";
import { ShieldAlert, Trash2, Plus, Loader2, Check, AlertTriangle } from "lucide-react";
import { profile } from "../../constants/data";
import CustomDropdown from "../../../components/ui/CustomDropdown";

type Severity = "Mild" | "Moderate" | "Severe";

type Allergy = {
  name: string;
  severity: Severity;
  reaction: string;
};

const SEVERITY_CONFIG: Record<Severity, { badge: string; icon: string; bg: string; border: string }> = {
  Mild: { badge: "bg-amber-50 text-amber-700 border-amber-200", icon: "text-amber-500", bg: "bg-amber-50", border: "border-amber-100" },
  Moderate: { badge: "bg-orange-50 text-orange-700 border-orange-200", icon: "text-orange-500", bg: "bg-orange-50", border: "border-orange-100" },
  Severe: { badge: "bg-red-50 text-red-700 border-red-200", icon: "text-red-500", bg: "bg-red-50", border: "border-red-100" },
};

const FIELD_CLASS =
  "h-10 w-full px-3 rounded-lg border border-[var(--border-soft)] bg-white text-sm font-medium outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-all text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)]/50";

const SELECT_CLASS =
  "h-10 w-full pl-3 pr-9 rounded-lg border border-[var(--border-soft)] bg-white text-sm font-medium outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-all text-[var(--on-surface)] cursor-pointer appearance-none hover:border-[var(--primary)] hover:bg-[var(--surface-low)]";

export default function AllergiesManager() {
  const [allergies, setAllergies] = useState<Allergy[]>(
    profile.allergies.map(a => ({ name: a, severity: "Moderate" as Severity, reaction: "" }))
  );
  const [newAllergy, setNewAllergy] = useState({ name: "", severity: "Moderate" as Severity, reaction: "" });
  const [addStatus, setAddStatus] = useState<"idle" | "adding" | "added">("idle");

  const handleAdd = () => {
    if (!newAllergy.name.trim()) return;
    setAddStatus("adding");
    setTimeout(() => {
      setAllergies(prev => [{ ...newAllergy, name: newAllergy.name.trim() }, ...prev]);
      setNewAllergy({ name: "", severity: "Moderate", reaction: "" });
      setAddStatus("added");
      setTimeout(() => setAddStatus("idle"), 1500);
    }, 500);
  };

  const remove = (idx: number) => setAllergies(prev => prev.filter((_, i) => i !== idx));

  const severeCnt = allergies.filter(a => a.severity === "Severe").length;
  const moderateCnt = allergies.filter(a => a.severity === "Moderate").length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-1 duration-300">

      <div className="pb-5 border-b border-[var(--border-soft)]">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-bold text-[var(--primary)] tracking-tight">Allergies & Sensitivities</h2>
            <p className="text-sm text-[var(--on-surface-muted)] mt-1">
              Track allergens to ensure safe clinical recommendations.
            </p>
          </div>
          {allergies.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {severeCnt > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-bold text-red-700">
                  <AlertTriangle className="h-3 w-3" /> {severeCnt} Severe
                </span>
              )}
              {moderateCnt > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-bold text-orange-700">
                  {moderateCnt} Moderate
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Form */}
      <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)]">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-[var(--border-soft)] bg-white rounded-t-xl">
          <Plus className="h-3.5 w-3.5 text-[var(--primary)]" />
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">Record New Allergy</p>
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="allergen" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--on-surface-muted)] mb-1.5">
              Allergen
            </label>
            <input
              id="allergen"
              type="text"
              placeholder="e.g. Penicillin"
              value={newAllergy.name}
              onChange={e => setNewAllergy(p => ({ ...p, name: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label htmlFor="severity" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--on-surface-muted)] mb-1.5">
              Severity
            </label>
            <CustomDropdown
              options={["Mild", "Moderate", "Severe"]}
              value={newAllergy.severity}
              onChange={val => setNewAllergy(p => ({ ...p, severity: val as Severity }))}
            />
          </div>

          <div>
            <label htmlFor="reaction" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--on-surface-muted)] mb-1.5">
              Reaction <span className="normal-case font-normal">(optional)</span>
            </label>
            <input
              id="reaction"
              type="text"
              placeholder="e.g. Hives, Anaphylaxis"
              value={newAllergy.reaction}
              onChange={e => setNewAllergy(p => ({ ...p, reaction: e.target.value }))}
              className={FIELD_CLASS}
            />
          </div>
        </div>

        <div className="px-5 pb-5 flex justify-end">
          <button
            onClick={handleAdd}
            disabled={!newAllergy.name.trim() || addStatus !== "idle"}
            className="cursor-pointer h-9 px-5 flex items-center gap-2 rounded-full bg-[var(--primary)] text-xs font-bold text-white hover:bg-[var(--primary-light)] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {addStatus === "idle" && <><Plus className="h-3.5 w-3.5" /> Add Allergy</>}
            {addStatus === "adding" && <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Adding…</>}
            {addStatus === "added" && <><Check className="h-3.5 w-3.5" /> Added</>}
          </button>
        </div>
      </div>

      {/* Allergies List */}
      <div className="rounded-xl border border-[var(--border-soft)] bg-white">
        {allergies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="h-12 w-12 rounded-xl bg-[var(--surface-low)] flex items-center justify-center">
              <ShieldAlert className="h-6 w-6 text-[var(--secondary)]" />
            </div>
            <p className="text-sm font-semibold text-[var(--on-surface-muted)]">No known allergies recorded</p>
            <p className="text-xs text-[var(--on-surface-muted)]/70">Record an allergy using the form above</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center px-5 py-2.5 border-b border-[var(--border-soft)] bg-[var(--neutral)]">
              <div className="w-9" />
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">Allergen & Reaction</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)] hidden sm:block">Severity</p>
              <div className="w-9" />
            </div>
            <ul className="divide-y divide-[var(--border-soft)]">
              {allergies.map((allergy, idx) => {
                const cfg = SEVERITY_CONFIG[allergy.severity];
                return (
                  <li key={idx} className="grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center px-5 py-4 hover:bg-[var(--neutral)] transition-colors group">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg border ${cfg.bg} ${cfg.border}`}>
                      <ShieldAlert className={`h-4 w-4 ${cfg.icon}`} strokeWidth={2} />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-[var(--primary)]">{allergy.name}</p>
                      {allergy.reaction && (
                        <p className="text-xs text-[var(--on-surface-muted)] mt-0.5">{allergy.reaction}</p>
                      )}
                    </div>

                    <span className={`hidden sm:inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cfg.badge}`}>
                      {allergy.severity}
                    </span>

                    <button
                      onClick={() => remove(idx)}
                      aria-label="Remove allergy"
                      className="cursor-pointer text-[var(--on-surface-muted)] hover:text-red-600 hover:bg-red-50 transition-colors p-2 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100 outline-none focus:ring-2 focus:ring-red-200"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}