import { Badge } from "../Badge";
import { OutputSection } from "./OutputSection";
import { OutputBlock } from "./OutputBlock";
import { EmptyLine } from "./EmptyLine";
import { AgentExecution } from "../../../../../../utils/ai-back-office-admin/types";

export function AgentOutput({ result, error }: { result: AgentExecution | null; error: string }) {
  if (error) return <div className="min-h-96 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!result)
    return (
      <div className="min-h-96 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-500">
        Agent tool execution output appears here. Try creating a task, adding a HITL review, approving a HITL item, booking an appointment, or asking for a patient catch-up.
      </div>
    );
  return (
    <div className="min-h-96 space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="rounded-md border border-emerald-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-950">{result.executed ? "Agent Executed Successfully" : "Agent Plan Ready"}</h3>
          <Badge tone={result.executed ? "green" : "amber"}>{result.executed ? "Executed" : "Not Executed"}</Badge>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-700">{result.summary}</p>
        {result.needs_confirmation && (
          <p className="mt-2 text-xs font-medium text-amber-700">
            {result.executed ? "Write action was confirmed by current settings." : "This write action is waiting for confirmation or settings approval."}
          </p>
        )}
      </div>
      <OutputSection title="Actions">
        {result.actions.length === 0 ? <EmptyLine /> : result.actions.map((action, index) => <OutputBlock key={`${action.tool}-${index}`} title={action.tool} record={action.args} />)}
      </OutputSection>
      <OutputSection title="Results">
        {result.results.length === 0 ? <EmptyLine /> : result.results.map((item, index) => <OutputBlock key={`${item.tool}-result-${index}`} title={item.tool} status={item.status} record={item.result} />)}
      </OutputSection>
    </div>
  );
}