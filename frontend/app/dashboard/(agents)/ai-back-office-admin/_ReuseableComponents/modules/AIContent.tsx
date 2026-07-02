import { FormEvent } from "react";
import { Panel } from "../Panel";
import { Field } from "../Field";
import { AgentOutput } from "../AgentOutput";
import { AgentExecution } from "../../../../../../utils/ai-back-office-admin/types";
import { inputClass, areaClass, primaryButton } from "../../../../../../styles/ai-back-office-admin/constants";
import { workflowTypes } from "../../../../../../constants/ai-back-office-admin/workflowTypes"; // we need to move workflowTypes to a constants file or export from page

// We'll move workflowTypes to a separate file as well.

export function AIContent({
  aiForm,
  setAiForm,
  onSubmit,
  loadingAi,
  aiResult,
  aiError,
}: {
  aiForm: { type: string; text: string; patient_reference: string; case_id: string; target_department: string; priority: string };
  setAiForm: (form: any) => void;
  onSubmit: (e: FormEvent) => void;
  loadingAi: boolean;
  aiResult: AgentExecution | null;
  aiError: string;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[430px_1fr]">
      <Panel title="AI Agent Command">
        <form onSubmit={onSubmit} className="space-y-3">
          <Field label="Workflow">
            <select
              className={inputClass}
              value={aiForm.type}
              onChange={(e) => setAiForm({ ...aiForm, type: e.target.value })}
            >
              {workflowTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Patient / MRN">
            <input
              className={inputClass}
              value={aiForm.patient_reference}
              onChange={(e) => setAiForm({ ...aiForm, patient_reference: e.target.value })}
            />
          </Field>
          <Field label="Case ID">
            <input
              className={inputClass}
              value={aiForm.case_id}
              onChange={(e) => setAiForm({ ...aiForm, case_id: e.target.value })}
            />
          </Field>
          <Field label="Target Department">
            <input
              className={inputClass}
              value={aiForm.target_department}
              onChange={(e) => setAiForm({ ...aiForm, target_department: e.target.value })}
            />
          </Field>
          <Field label="Priority">
            <select
              className={inputClass}
              value={aiForm.priority}
              onChange={(e) => setAiForm({ ...aiForm, priority: e.target.value })}
            >
              <option>low</option>
              <option>medium</option>
              <option>high</option>
              <option>urgent</option>
            </select>
          </Field>
          <Field label="Command / Notes">
            <textarea
              className={areaClass}
              value={aiForm.text}
              onChange={(e) => setAiForm({ ...aiForm, text: e.target.value })}
              placeholder="Create a task, register a patient, add HITL review, catch me up on MRN-88421..."
            />
          </Field>
          <button className={primaryButton} disabled={loadingAi || !aiForm.text.trim()}>
            {loadingAi ? "Running..." : "Run Agent Tools"}
          </button>
        </form>
      </Panel>
      <Panel title="Agent Output">
        <AgentOutput result={aiResult} error={aiError} />
      </Panel>
    </div>
  );
}