import { Panel } from "./Panel";
import { PatientCatchUp } from "../../../../../utils/ai-back-office-admin/types";

export function PatientSummaryPanel({ summary }: { summary: PatientCatchUp }) {
  return (
    <Panel title={`Catch Me Up / ${summary.mrn}`}>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-md bg-slate-50 p-3 text-sm leading-6 text-slate-700">{summary.summary}</div>
        <div className="rounded-md bg-amber-50 p-3">
          <h4 className="text-xs font-semibold uppercase text-amber-800">Risks</h4>
          <ul className="mt-2 space-y-1 text-sm text-amber-900">
            {summary.risks.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-md bg-emerald-50 p-3">
          <h4 className="text-xs font-semibold uppercase text-emerald-800">Next Actions</h4>
          <ul className="mt-2 space-y-1 text-sm text-emerald-900">
            {summary.next_best_actions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}