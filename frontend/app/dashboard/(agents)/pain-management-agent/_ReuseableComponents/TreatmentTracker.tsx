"use client";

import React, { useState, useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

interface TreatmentEntry {
  id: string;
  interventionType: string;
  medicineName: string;
  frequency: string;
  painBefore: number;
  painAfter: number;
  wentAwayOnOwn: boolean;
  painRecurred: boolean;
  doctorConsulted: boolean;
  efficacyScore: number;
  notes: string;
  createdAt: string;
}

interface DropdownProps {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}

function Dropdown({ value, onChange, options, placeholder }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between border border-[var(--border-soft)] rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-[var(--primary)] text-left"
      >
        <span
          className={
            selected
              ? "text-[var(--on-surface)]"
              : "text-[var(--on-surface-muted)]"
          }
        >
          {selected ? selected.label : placeholder}
        </span>
        <span className="text-[var(--on-surface-muted)] ml-2">▾</span>
      </button>
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-[var(--border-soft)] rounded-xl shadow-lg overflow-hidden">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 text-sm hover:bg-[var(--neutral)] transition ${
                value === option.value
                  ? "bg-[var(--primary)]/10 text-[var(--primary)] font-medium"
                  : "text-[var(--on-surface)]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const INTERVENTION_OPTIONS = [
  { value: "oral_medicine", label: "💊 Oral Medicine" },
  { value: "injection", label: "💉 Injection" },
  { value: "iv_drip", label: "🏥 IV Drip" },
  { value: "physiotherapy", label: "🦾 Physiotherapy" },
  { value: "self_medication", label: "🌿 Self Medication / Home Remedy" },
  { value: "none", label: "⏳ No Treatment — Pain went away on its own" },
];

const FREQUENCY_OPTIONS = [
  { value: "one_time", label: "One time only" },
  { value: "multiple", label: "Multiple times" },
  { value: "continuous", label: "Continuously as advised" },
];

export function TreatmentTracker() {
  const { user } = useUser();
  const [entries, setEntries] = useState<TreatmentEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    interventionType: "",
    medicineName: "",
    frequency: "",
    painBefore: 5,
    painAfter: 5,
    wentAwayOnOwn: false,
    painRecurred: false,
    doctorConsulted: false,
    efficacyScore: 5,
    notes: "",
  });

  useEffect(() => {
    if (user) fetchHistory();
  }, [user]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/agents/pain-management/treatment/history?userId=${user?.id}`
      );
      const data = await res.json();
      setEntries(data.entries || []);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.interventionType) return;
    setSaving(true);
    try {
      await fetch(`${API_BASE}/api/agents/pain-management/treatment/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, userId: user?.id }),
      });
      setSaved(true);
      setShowForm(false);
      setForm({
        interventionType: "",
        medicineName: "",
        frequency: "",
        painBefore: 5,
        painAfter: 5,
        wentAwayOnOwn: false,
        painRecurred: false,
        doctorConsulted: false,
        efficacyScore: 5,
        notes: "",
      });
      await fetchHistory();
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error("Failed to save:", err);
    } finally {
      setSaving(false);
    }
  };

  const getInterventionLabel = (type: string) => {
    const labels: Record<string, string> = {
      oral_medicine: "💊 Oral Medicine",
      injection: "💉 Injection",
      iv_drip: "🏥 IV Drip",
      physiotherapy: "🦾 Physiotherapy",
      self_medication: "🌿 Self Medication",
      none: "⏳ No Treatment",
    };
    return labels[type] || type;
  };

  const getEfficacyColor = (score: number) => {
    if (score >= 7) return "bg-green-100 text-green-700";
    if (score >= 4) return "bg-amber-100 text-amber-700";
    return "bg-red-100 text-red-700";
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const isNoTreatment = form.interventionType === "none";
  const showMedicineName = ["oral_medicine", "injection", "iv_drip", "self_medication"].includes(form.interventionType);
  const showTreatmentDetails = form.interventionType !== "" && !isNoTreatment;
  const showAfterPain = showTreatmentDetails && !form.wentAwayOnOwn;

  return (
    // ✅ FIX: Fills parent height, scrolls inside, no overflow on any screen
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
      <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">

        {/* Header row */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--on-surface)]">
              Treatment Tracker
            </h2>
            <p className="text-xs sm:text-sm text-[var(--on-surface-muted)]">
              Track what helps and what doesn't
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="shrink-0 bg-[var(--primary)] text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium hover:opacity-90 transition"
          >
            {showForm ? "Cancel" : "+ Log Treatment"}
          </button>
        </div>

        {/* Success banner */}
        {saved && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
            ✓ Treatment log saved successfully!
          </div>
        )}

        {/* Form */}
        {showForm && (
          <div className="bg-white border border-[var(--border-soft)] rounded-2xl p-4 sm:p-6 space-y-5 shadow-sm">
            <h3 className="font-medium text-[var(--on-surface)]">
              Log a Treatment
            </h3>

            <div>
              <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                What intervention was used?
              </label>
              <Dropdown
                value={form.interventionType}
                onChange={(val) =>
                  setForm({
                    ...form,
                    interventionType: val,
                    frequency: "",
                    wentAwayOnOwn:
                      val === "none" ? true : form.wentAwayOnOwn,
                  })
                }
                options={INTERVENTION_OPTIONS}
                placeholder="Select intervention type..."
              />
            </div>

            {showMedicineName && (
              <div>
                <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                  Medicine / Remedy Name
                </label>
                <input
                  type="text"
                  value={form.medicineName}
                  onChange={(e) =>
                    setForm({ ...form, medicineName: e.target.value })
                  }
                  placeholder="e.g. Ibuprofen, Paracetamol, Ice pack..."
                  className="w-full border border-[var(--border-soft)] rounded-xl px-4 py-2 text-sm text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
            )}

            {showTreatmentDetails && (
              <div>
                <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                  How often was it taken?
                </label>
                <Dropdown
                  value={form.frequency}
                  onChange={(val) => setForm({ ...form, frequency: val })}
                  options={FREQUENCY_OPTIONS}
                  placeholder="Select frequency..."
                />
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                Pain Before:{" "}
                <span className="text-red-500 font-bold">
                  {form.painBefore}/10
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={10}
                value={form.painBefore}
                onChange={(e) =>
                  setForm({ ...form, painBefore: Number(e.target.value) })
                }
                className="w-full accent-red-500"
              />
            </div>

            {showAfterPain && (
              <div>
                <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                  Pain After:{" "}
                  <span className="text-green-500 font-bold">
                    {form.painAfter}/10
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={form.painAfter}
                  onChange={(e) =>
                    setForm({ ...form, painAfter: Number(e.target.value) })
                  }
                  className="w-full accent-green-500"
                />
              </div>
            )}

            {showTreatmentDetails && (
              <div>
                <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                  How effective was it?{" "}
                  <span className="text-[var(--primary)] font-bold">
                    {form.efficacyScore}/10
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={form.efficacyScore}
                  onChange={(e) =>
                    setForm({ ...form, efficacyScore: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--primary)]"
                />
              </div>
            )}

            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.doctorConsulted}
                  onChange={(e) =>
                    setForm({ ...form, doctorConsulted: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--primary)]"
                />
                <span className="text-sm text-[var(--on-surface)]">
                  I consulted a doctor
                </span>
              </label>
              {!isNoTreatment && (
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.wentAwayOnOwn}
                    onChange={(e) =>
                      setForm({ ...form, wentAwayOnOwn: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--primary)]"
                  />
                  <span className="text-sm text-[var(--on-surface)]">
                    Pain went away on its own
                  </span>
                </label>
              )}
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.painRecurred}
                  onChange={(e) =>
                    setForm({ ...form, painRecurred: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--primary)]"
                />
                <span className="text-sm text-[var(--on-surface)]">
                  Pain came back after treatment
                </span>
              </label>
            </div>

            <div>
              <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                Notes{" "}
                <span className="text-[var(--on-surface-muted)] font-normal">
                  (optional)
                </span>
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any additional details..."
                rows={3}
                className="w-full border border-[var(--border-soft)] rounded-xl px-4 py-2 text-sm text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)] resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || !form.interventionType}
              className="w-full bg-[var(--primary)] text-white py-3 rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-50 transition"
            >
              {saving ? "Saving..." : "Save Treatment Log"}
            </button>
          </div>
        )}

        {/* History */}
        <div>
          <h3 className="font-medium text-[var(--on-surface)] mb-3 text-sm sm:text-base">
            Treatment History{" "}
            {entries.length > 0 && (
              <span className="text-[var(--on-surface-muted)] font-normal">
                ({entries.length} entries)
              </span>
            )}
          </h3>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--primary)] border-t-transparent" />
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-10 bg-white border border-[var(--border-soft)] rounded-2xl">
              <p className="text-3xl mb-3">💊</p>
              <p className="text-sm font-medium text-[var(--on-surface)]">
                No treatment logs yet
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="bg-white border border-[var(--border-soft)] rounded-2xl p-4 sm:p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between mb-3 gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--on-surface)]">
                        {getInterventionLabel(entry.interventionType)}
                        {entry.medicineName && (
                          <span className="text-[var(--on-surface-muted)] font-normal">
                            {" "}— {entry.medicineName}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[var(--on-surface-muted)]">
                        {formatDate(entry.createdAt)}
                      </p>
                    </div>
                    {entry.efficacyScore > 0 &&
                      entry.interventionType !== "none" && (
                        <span
                          className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${getEfficacyColor(entry.efficacyScore)}`}
                        >
                          {entry.efficacyScore}/10 effective
                        </span>
                      )}
                  </div>

                  <div className="flex items-center gap-3 mb-3 flex-wrap">
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-[var(--on-surface-muted)]">
                        Before:
                      </span>
                      <span className="text-sm font-bold text-red-500">
                        {entry.painBefore}/10
                      </span>
                    </div>
                    {entry.interventionType !== "none" &&
                      !entry.wentAwayOnOwn && (
                        <>
                          <span className="text-[var(--on-surface-muted)]">
                            →
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-[var(--on-surface-muted)]">
                              After:
                            </span>
                            <span className="text-sm font-bold text-green-500">
                              {entry.painAfter}/10
                            </span>
                          </div>
                        </>
                      )}
                    {entry.frequency && (
                      <span className="text-xs text-[var(--on-surface-muted)] ml-auto">
                        {entry.frequency.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    {entry.doctorConsulted && (
                      <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs">
                        Doctor consulted
                      </span>
                    )}
                    {entry.wentAwayOnOwn && (
                      <span className="px-2 py-1 bg-green-50 text-green-600 rounded-lg text-xs">
                        Went away on own
                      </span>
                    )}
                    {entry.painRecurred && (
                      <span className="px-2 py-1 bg-red-50 text-red-600 rounded-lg text-xs">
                        Pain recurred
                      </span>
                    )}
                  </div>

                  {entry.notes && (
                    <p className="text-xs text-[var(--on-surface-muted)] mt-3 border-t border-[var(--border-soft)] pt-3">
                      {entry.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}