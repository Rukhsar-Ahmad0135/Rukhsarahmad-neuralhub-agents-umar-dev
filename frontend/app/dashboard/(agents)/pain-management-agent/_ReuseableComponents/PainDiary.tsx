"use client";

import React, { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

interface PainEntry {
  id: string;
  painScore: number;
  location: string;
  sleepImpact: string;
  mobilityImpact: string;
  activityImpact: string;
  notes: string;
  createdAt: string;
}

export function PainDiary() {
  const { user } = useUser();
  const [entries, setEntries] = useState<PainEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    painScore: 5,
    location: "",
    sleepImpact: "good",
    mobilityImpact: "normal",
    activityImpact: "normal",
    notes: "",
  });

  useEffect(() => {
    if (user) fetchHistory();
  }, [user]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/agents/pain-management/diary/history?userId=${user?.id}`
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
    if (!form.location.trim()) return;
    setSaving(true);
    try {
      await fetch(`${API_BASE}/api/agents/pain-management/diary/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, userId: user?.id }),
      });
      setSaved(true);
      setShowForm(false);
      setForm({
        painScore: 5,
        location: "",
        sleepImpact: "good",
        mobilityImpact: "normal",
        activityImpact: "normal",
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

  const getScoreColor = (score: number) => {
    if (score <= 3) return "bg-green-100 text-green-700";
    if (score <= 6) return "bg-amber-100 text-amber-700";
    return "bg-red-100 text-red-700";
  };

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    // ✅ FIX: Fills parent height, scrolls inside, no overflow on any screen
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
      <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">

        {/* Header row */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--on-surface)]">
              Pain Diary
            </h2>
            <p className="text-xs sm:text-sm text-[var(--on-surface-muted)]">
              Track your daily pain levels and patterns
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="shrink-0 bg-[var(--primary)] text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium hover:opacity-90 transition"
          >
            {showForm ? "Cancel" : "+ Log Pain"}
          </button>
        </div>

        {/* Success banner */}
        {saved && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
            ✓ Pain log saved successfully!
          </div>
        )}

        {/* Form */}
        {showForm && (
          <div className="bg-white border border-[var(--border-soft)] rounded-2xl p-4 sm:p-6 space-y-5 shadow-sm">
            <h3 className="font-medium text-[var(--on-surface)]">
              How are you feeling today?
            </h3>

            {/* Pain score */}
            <div>
              <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                Pain Score:{" "}
                <span className="text-[var(--primary)] font-bold">
                  {form.painScore}/10
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={10}
                value={form.painScore}
                onChange={(e) =>
                  setForm({ ...form, painScore: Number(e.target.value) })
                }
                className="w-full accent-[var(--primary)]"
              />
              <div className="flex justify-between text-xs text-[var(--on-surface-muted)] mt-1">
                <span>0 - No pain</span>
                <span>10 - Worst pain</span>
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                Pain Location
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) =>
                  setForm({ ...form, location: e.target.value })
                }
                placeholder="e.g. lower back, left knee, head..."
                className="w-full border border-[var(--border-soft)] rounded-xl px-4 py-2 text-sm text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
              />
            </div>

            {/* Impact selects — stacked on mobile, 3 columns on sm+ */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div>
                <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                  Sleep Impact
                </label>
                <select
                  value={form.sleepImpact}
                  onChange={(e) =>
                    setForm({ ...form, sleepImpact: e.target.value })
                  }
                  className="w-full border border-[var(--border-soft)] rounded-xl px-3 py-2 text-sm text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
                >
                  <option value="good">Good</option>
                  <option value="bad">Bad</option>
                  <option value="terrible">Terrible</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                  Mobility
                </label>
                <select
                  value={form.mobilityImpact}
                  onChange={(e) =>
                    setForm({ ...form, mobilityImpact: e.target.value })
                  }
                  className="w-full border border-[var(--border-soft)] rounded-xl px-3 py-2 text-sm text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
                >
                  <option value="normal">Normal</option>
                  <option value="limited">Limited</option>
                  <option value="severe">Severe</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-[var(--on-surface)] block mb-2">
                  Daily Activities
                </label>
                <select
                  value={form.activityImpact}
                  onChange={(e) =>
                    setForm({ ...form, activityImpact: e.target.value })
                  }
                  className="w-full border border-[var(--border-soft)] rounded-xl px-3 py-2 text-sm text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]"
                >
                  <option value="normal">Normal</option>
                  <option value="affected">Affected</option>
                  <option value="unable">Unable</option>
                </select>
              </div>
            </div>

            {/* Notes */}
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
                placeholder="Any additional details about your pain..."
                rows={3}
                className="w-full border border-[var(--border-soft)] rounded-xl px-4 py-2 text-sm text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)] resize-none"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={saving || !form.location.trim()}
              className="w-full bg-[var(--primary)] text-white py-3 rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-50 transition"
            >
              {saving ? "Saving..." : "Save Pain Log"}
            </button>
          </div>
        )}

        {/* History */}
        <div>
          <h3 className="font-medium text-[var(--on-surface)] mb-3 text-sm sm:text-base">
            Pain History{" "}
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
              <p className="text-3xl mb-3">📋</p>
              <p className="text-sm font-medium text-[var(--on-surface)]">
                No pain logs yet
              </p>
              <p className="text-xs text-[var(--on-surface-muted)] mt-1">
                Click "+ Log Pain" to record your first entry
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
                      <p className="text-sm font-medium text-[var(--on-surface)] capitalize truncate">
                        {entry.location}
                      </p>
                      <p className="text-xs text-[var(--on-surface-muted)]">
                        {formatDate(entry.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-3 py-1 rounded-full text-sm font-bold ${getScoreColor(entry.painScore)}`}
                    >
                      {entry.painScore}/10
                    </span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <span className="px-2 py-1 bg-[var(--neutral)] rounded-lg text-xs text-[var(--on-surface-muted)]">
                      Sleep: {entry.sleepImpact}
                    </span>
                    <span className="px-2 py-1 bg-[var(--neutral)] rounded-lg text-xs text-[var(--on-surface-muted)]">
                      Mobility: {entry.mobilityImpact}
                    </span>
                    <span className="px-2 py-1 bg-[var(--neutral)] rounded-lg text-xs text-[var(--on-surface-muted)]">
                      Activities: {entry.activityImpact}
                    </span>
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