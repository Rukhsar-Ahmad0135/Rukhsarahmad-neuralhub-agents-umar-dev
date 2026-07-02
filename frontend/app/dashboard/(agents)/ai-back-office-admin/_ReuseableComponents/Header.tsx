import { ModuleId } from "../../../../../utils/ai-back-office-admin/types";
import { modules } from "../../../../../constants/ai-back-office-admin/modules";
import { secondaryButton } from "../../../../../styles/ai-back-office-admin/constants";

export function Header({
  activeModule,
  onRefresh,
  refreshing,
  initialLoading,
  error,
}: {
  activeModule: ModuleId;
  onRefresh: () => void;
  refreshing: boolean;
  initialLoading: boolean;
  error: string;
}) {
  const meta = modules.find((m) => m.id === activeModule);
  return (
    <header className="border-b border-slate-300 bg-white px-5 py-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{meta?.label}</h2>
          <p className="mt-1 text-sm text-slate-500">{meta?.description}</p>
        </div>
        <button type="button" onClick={onRefresh} className={secondaryButton} disabled={refreshing || initialLoading}>
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>
      {initialLoading && (
        <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Loading workspace data...
        </div>
      )}
      {error && (
        <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}
    </header>
  );
}