"use client";

import React, { useState } from "react";
import { Pill, Trash2, Plus, Loader2, Check, Clock } from "lucide-react";
import { profile } from "../../constants/data";
import CustomDropdown from "../../../components/ui/CustomDropdown";

const FIELD_CLASS =
  "h-10 w-full px-3 rounded-lg border border-[var(--border-soft)] bg-white text-sm font-medium outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-all text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)]/50";

const SELECT_CLASS =
  "h-10 w-full pl-3 pr-9 rounded-lg border border-[var(--border-soft)] bg-white text-sm font-medium outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-all text-[var(--on-surface)] cursor-pointer appearance-none hover:border-[var(--primary)] hover:bg-[var(--surface-low)]";

type Medication = {
  name: string;
  dose: string;
  frequency: string;
};

function parseMed(raw: string): Medication {
  const match = raw.match(/^(.*?)\s*\((.*?)\)$/);
  if (match) {
    const [, name, doseFreq] = match;
    const parts = doseFreq.split(",").map(s => s.trim());
    return { name, dose: parts[0] ?? doseFreq, frequency: parts[1] ?? "" };
  }
  return { name: raw, dose: "", frequency: "" };
}

export default function MedicationsManager() {
  const [medications, setMedications] = useState<Medication[]>(
    profile.medications.map(parseMed)
  );
  const [newMed, setNewMed] = useState({ name: "", dose: "", frequency: "Once daily" });
  const [addStatus, setAddStatus] = useState<"idle" | "adding" | "added">("idle");

  const FREQUENCIES = ["Once daily", "Twice daily", "Three times daily", "Every 8 hours", "Every 12 hours", "As needed (PRN)", "Weekly"];

  const handleAdd = () => {
    if (!newMed.name.trim() || !newMed.dose.trim()) return;
    setAddStatus("adding");
    setTimeout(() => {
      setMedications(prev => [{ ...newMed, name: newMed.name.trim(), dose: newMed.dose.trim() }, ...prev]);
      setNewMed({ name: "", dose: "", frequency: "Once daily" });
      setAddStatus("added");
      setTimeout(() => setAddStatus("idle"), 1500);
    }, 500);
  };

  const remove = (idx: number) => setMedications(prev => prev.filter((_, i) => i !== idx));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-1 duration-300">

      <div className="pb-5 border-b border-[var(--border-soft)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--primary)] tracking-tight">Active Medications</h2>
            <p className="text-sm text-[var(--on-surface-muted)] mt-1">
              Manage current prescriptions and OTC medications.
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-low)] px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="font-mono text-xs font-bold text-[var(--primary)]">{medications.length} Active</span>
          </div>
        </div>
      </div>

      {/* Add Form */}
      <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)]">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-[var(--border-soft)] bg-white rounded-t-xl">
          <Plus className="h-3.5 w-3.5 text-[var(--primary)]" />
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">Add New Medication</p>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="medName" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--on-surface-muted)] mb-1.5">
                Medication Name
              </label>
              <input
                id="medName"
                type="text"
                placeholder="e.g. Lisinopril"
                value={newMed.name}
                onChange={e => setNewMed(p => ({ ...p, name: e.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <label htmlFor="medDose" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--on-surface-muted)] mb-1.5">
                Dose
              </label>
              <input
                id="medDose"
                type="text"
                placeholder="e.g. 10 mg"
                value={newMed.dose}
                onChange={e => setNewMed(p => ({ ...p, dose: e.target.value }))}
                onKeyDown={e => e.key === "Enter" && handleAdd()}
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <label htmlFor="medFreq" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--on-surface-muted)] mb-1.5">
                Frequency
              </label>
              <CustomDropdown
                options={FREQUENCIES}
                value={newMed.frequency}
                onChange={val => setNewMed(p => ({ ...p, frequency: val }))}
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              onClick={handleAdd}
              disabled={!newMed.name.trim() || !newMed.dose.trim() || addStatus !== "idle"}
              className="cursor-pointer h-9 px-5 flex items-center gap-2 rounded-full bg-[var(--primary)] text-xs font-bold text-white hover:bg-[var(--primary-light)] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {addStatus === "idle" && <><Plus className="h-3.5 w-3.5" /> Add Medication</>}
              {addStatus === "adding" && <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Adding…</>}
              {addStatus === "added" && <><Check className="h-3.5 w-3.5" /> Added</>}
            </button>
          </div>
        </div>
      </div>

      {/* Medications List */}
      <div className="rounded-xl border border-[var(--border-soft)] bg-white">
        {medications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <div className="h-12 w-12 rounded-xl bg-[var(--surface-low)] flex items-center justify-center">
              <Pill className="h-6 w-6 text-[var(--secondary)]" />
            </div>
            <p className="text-sm font-semibold text-[var(--on-surface-muted)]">No active medications recorded</p>
            <p className="text-xs text-[var(--on-surface-muted)]/70">Add a medication using the form above</p>
          </div>
        ) : (
          <>
            {/* Table Header */}
            <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center px-5 py-2.5 border-b border-[var(--border-soft)] bg-[var(--neutral)]">
              <div className="w-8" />
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)]">Medication</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--on-surface-muted)] hidden sm:block">Frequency</p>
              <div className="w-9" />
            </div>
            <ul className="divide-y divide-[var(--border-soft)]">
              {medications.map((med, idx) => (
                <li key={idx} className="grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center px-5 py-4 hover:bg-[var(--neutral)] transition-colors group">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 border border-teal-100">
                    <Pill className="h-4 w-4 text-teal-600" strokeWidth={2} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-[var(--primary)] truncate">{med.name}</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 uppercase tracking-wide">
                        Active
                      </span>
                    </div>
                    <p className="font-mono text-xs text-[var(--on-surface-muted)] mt-0.5">{med.dose}</p>
                  </div>

                  <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                    <Clock className="h-3.5 w-3.5 text-[var(--on-surface-muted)]" />
                    <span className="text-xs font-medium text-[var(--on-surface-muted)]">{med.frequency}</span>
                  </div>

                  <button
                    onClick={() => remove(idx)}
                    aria-label="Remove medication"
                    className="cursor-pointer text-[var(--on-surface-muted)] hover:text-red-600 hover:bg-red-50 transition-colors p-2 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100 outline-none focus:ring-2 focus:ring-red-200"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}