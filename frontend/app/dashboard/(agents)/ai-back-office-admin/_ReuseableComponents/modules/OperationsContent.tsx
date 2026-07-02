import { useState, useEffect } from "react";
import { OperationalAlert, Dashboard } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { RowCard } from "../RowCard";
import { Badge } from "../Badge";
import { MetricLine } from "../MetricLine";
import { inputClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";
import { LoadingButton } from "../LoadingButton";

export function OperationsContent({
  opsAlerts,
  dashboard,
  onUpdateBeds,
  onUpdateAlertStatus,
  busyAction,
}: {
  opsAlerts: OperationalAlert[];
  dashboard: Dashboard;
  onUpdateBeds?: (beds: Record<string, number>) => void;
  onUpdateAlertStatus?: (id: string, status: string) => void;
  busyAction: string;
}) {
  const [editBeds, setEditBeds] = useState(false);
  const [bedsForm, setBedsForm] = useState<Record<string, number>>({});
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState(0);

  // Sync bedsForm if dashboard data loads
  useEffect(() => {
    setBedsForm(dashboard.kpis.bed_availability || {});
  }, [dashboard.kpis.bed_availability]);

  const handleBedsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateBeds?.(bedsForm);
    setEditBeds(false);
  };

  const handleAddBedKey = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!newKey.trim()) return;
    const cleanKey = newKey.trim().toLowerCase();
    setBedsForm({ ...bedsForm, [cleanKey]: newValue });
    setNewKey("");
    setNewValue(0);
  };

  const handleDeleteBedKey = (key: string) => {
    const updated = { ...bedsForm };
    delete updated[key];
    setBedsForm(updated);
  };

  // Only show active (non-dismissed) alerts in list, sorted by severity
  const activeAlerts = opsAlerts.filter((a) => a.status === "open" || a.status === "snoozed");

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <Panel title="Operational Alerts">
        <div className="space-y-2">
          {activeAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No active operational alerts.</p>
          ) : (
            activeAlerts.map((alert) => (
              <RowCard
                key={alert.id}
                title={alert.title}
                meta={`${alert.module} / ${alert.severity} / status: ${alert.status}`}
                detail={alert.detail}
                action={
                  <div className="flex flex-col gap-2 items-end">
                    <Badge tone={alert.severity === "high" ? "red" : "amber"}>{alert.severity}</Badge>
                    {alert.status === "open" && (
                      <div className="flex gap-1.5 mt-1">
                        <LoadingButton
                          loading={busyAction === `update-alert-${alert.id}`}
                          onClick={() => onUpdateAlertStatus?.(alert.id, "snoozed")}
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Snooze
                        </LoadingButton>
                        <LoadingButton
                          loading={busyAction === `update-alert-${alert.id}`}
                          onClick={() => onUpdateAlertStatus?.(alert.id, "dismissed")}
                          className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-red-600 hover:bg-slate-50"
                        >
                          Dismiss
                        </LoadingButton>
                      </div>
                    )}
                    {alert.status === "snoozed" && (
                      <LoadingButton
                        loading={busyAction === `update-alert-${alert.id}`}
                        onClick={() => onUpdateAlertStatus?.(alert.id, "open")}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Activate
                      </LoadingButton>
                    )}
                  </div>
                }
              />
            ))
          )}
        </div>
      </Panel>

      <Panel title="Live Capacity">
        {!editBeds ? (
          <div className="space-y-4">
            {Object.entries(dashboard.kpis.bed_availability || {}).map(([dept, count]) => (
              <MetricLine key={dept} label={`${dept.toUpperCase()} beds`} value={count} />
            ))}
            <MetricLine label="Urgent admin items" value={dashboard.kpis.urgent_items} />
            <button
              type="button"
              onClick={() => setEditBeds(true)}
              className="mt-2 w-full rounded bg-slate-900 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Edit Bed Availability
            </button>
          </div>
        ) : (
          <form onSubmit={handleBedsSubmit} className="space-y-4">
            {Object.entries(bedsForm).map(([dept, count]) => (
              <div key={dept} className="flex items-center gap-2 justify-between">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-600 mb-1 capitalize">{dept} beds</label>
                  <input
                    type="number"
                    min="0"
                    className={inputClass}
                    value={count}
                    onChange={(e) => setBedsForm({ ...bedsForm, [dept]: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteBedKey(dept)}
                  className="mt-5 p-1 text-red-500 hover:text-red-700 hover:bg-slate-100 rounded"
                  title="Remove department"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}

            {/* Add New Key Form Row */}
            <div className="border-t border-slate-200 pt-3 space-y-2">
              <h4 className="text-xs font-bold text-slate-700">Add Department Capacity</h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. pediatrics"
                  className={`${inputClass} flex-1 text-xs`}
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Qty"
                  className={`${inputClass} w-20 text-xs`}
                  value={newValue}
                  onChange={(e) => setNewValue(parseInt(e.target.value) || 0)}
                />
                 <button
                  type="button"
                  onClick={handleAddBedKey}
                  disabled={!newKey.trim() || busyAction === "update-beds"}
                  className="rounded bg-slate-900 px-2.5 text-xs text-white hover:bg-slate-800 disabled:opacity-50 font-bold"
                >
                  + Add
                </button>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <LoadingButton
                type="submit"
                loading={busyAction === "update-beds"}
                className="flex-1 rounded bg-emerald-600 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Save
              </LoadingButton>
              <button
                type="button"
                disabled={busyAction === "update-beds"}
                onClick={() => {
                  setBedsForm(dashboard.kpis.bed_availability || {});
                  setEditBeds(false);
                }}
                className="flex-1 rounded border border-slate-200 bg-white py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </Panel>
    </div>
  );
}
