import { Dashboard } from "../../../../../../utils/ai-back-office-admin/types";

// We'll use the existing dashboard data, but could also fetch a more detailed endpoint.
// For demonstration, we show the same numbers. If you have a more detailed endpoint, call it here.
export function BedAvailabilityDetails({ dashboard }: { dashboard: Dashboard }) {
  const beds = dashboard.kpis.bed_availability || {};
  const entries = Object.entries(beds);

  if (entries.length === 0) {
    return (
      <div className="text-center py-6 text-sm text-slate-500">
        No bed capacity categories configured.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
      {entries.map(([dept, count]) => (
        <div key={dept} className="rounded-md border border-slate-200 p-4 text-center">
          <div className="text-3xl font-bold text-slate-900">{count}</div>
          <div className="text-sm text-slate-500 capitalize">{dept} Beds</div>
        </div>
      ))}
    </div>
  );
}