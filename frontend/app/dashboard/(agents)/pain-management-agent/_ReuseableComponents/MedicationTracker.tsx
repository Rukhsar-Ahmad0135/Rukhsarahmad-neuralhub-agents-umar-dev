"use client";

import React, { useState, useEffect } from 'react';
import { Pill, Plus, Clock, Loader2, AlertTriangle } from 'lucide-react';
import { useUser } from '@clerk/nextjs';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

interface MedicationLog {
  id: string;
  medicationName: string;
  dosage: string;
  timeTaken: string;
  notes: string | null;
}

interface OveruseWarning {
  detected: boolean;
  message: string;
  count: number;
}

export default function MedicationTracker() {
  const { user } = useUser();
  const userId = user?.id;

  const [logs, setLogs] = useState<MedicationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [overuseWarning, setOveruseWarning] = useState<OveruseWarning | null>(null);

  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [notes, setNotes] = useState('');

  const fetchLogs = async () => {
    if (!userId) return;
    setLoading(true);
    setConnectionError(false);
    try {
      const res = await fetch(`${API_BASE}/api/medications/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      } else {
        setConnectionError(true);
      }
    } catch (error) {
      console.warn("Could not connect to backend.");
      setConnectionError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) fetchLogs();
  }, [userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !dosage || !userId) return;

    setSubmitting(true);
    setOveruseWarning(null);
    try {
      const res = await fetch(`${API_BASE}/api/medications/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userId,
          medicationName: name,
          dosage: dosage,
          notes: notes || null
        })
      });

      if (res.ok) {
        const data = await res.json();

        // ✅ Show overuse warning if the backend detected it
        if (data.overuseWarning?.detected) {
          setOveruseWarning(data.overuseWarning);
        }

        setName('');
        setDosage('');
        setNotes('');
        fetchLogs();
      }
    } catch (error) {
      console.warn("Failed to save medication. Is the backend running?");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Pill className="w-5 h-5 text-emerald-600" />
          <h2 className="text-lg font-semibold text-slate-800">Log Medication</h2>
        </div>
        {connectionError && (
          <span className="text-xs text-red-500 bg-red-50 px-2 py-1 rounded-md border border-red-100">
            Backend Offline
          </span>
        )}
      </div>

      {/* ✅ Overuse Warning Banner */}
      {overuseWarning && (
        <div className="mx-5 mt-4 bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Usage Alert</p>
            <p className="text-sm text-amber-700 mt-1">{overuseWarning.message}</p>
          </div>
          <button
            onClick={() => setOveruseWarning(null)}
            className="ml-auto text-amber-500 hover:text-amber-700 text-xs shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      <div className="p-5 flex flex-col md:flex-row gap-8">
        {/* Form Section */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Medication / Treatment Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ibuprofen, Heat Pad"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Dosage / Duration</label>
            <input
              type="text"
              required
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              placeholder="e.g. 400mg, 20 mins"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Taken after food"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !name || !dosage || loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {submitting ? "Saving..." : "Log Treatment"}
          </button>
        </form>

        {/* History Section */}
        <div className="flex-1 border-t md:border-t-0 md:border-l border-slate-200 pt-5 md:pt-0 md:pl-8">
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-4">Recent Logs</h3>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
            </div>
          ) : logs.length === 0 ? (
            <p className="text-sm text-slate-500 italic">No treatments logged yet.</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
              {logs.map((log) => (
                <div key={log.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex justify-between items-start">
                  <div>
                    <p className="font-medium text-slate-800 text-sm">{log.medicationName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{log.dosage} {log.notes && `• ${log.notes}`}</p>
                  </div>
                  <div className="flex items-center gap-1 text-slate-400 text-xs shrink-0">
                    <Clock className="w-3 h-3" />
                    <span>
                      {new Date(log.timeTaken).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}