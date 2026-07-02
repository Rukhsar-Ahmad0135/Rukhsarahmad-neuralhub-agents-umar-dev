import { FormEvent } from "react";
import { AgentConfig } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { Field } from "../Field";
import { Toggle } from "../Toggle";
import { inputClass, areaClass, primaryButton } from "../../../../../../styles/ai-back-office-admin/constants";
import { LoadingButton } from "../LoadingButton";

export function SettingsContent({
  agentConfig,
  setAgentConfig,
  updateGuardrail,
  onSubmit,
  savingConfig,
}: {
  agentConfig: AgentConfig;
  setAgentConfig: (config: AgentConfig) => void;
  updateGuardrail: (key: string, value: boolean) => void;
  onSubmit: (e: FormEvent) => void;
  savingConfig: boolean;
}) {
  return (
    <Panel title="Agent Settings">
      <form onSubmit={onSubmit} className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Toggle
              label="Agent enabled"
              checked={agentConfig.enabled}
              onChange={(value) => setAgentConfig({ ...agentConfig, enabled: value })}
            />
            <Toggle
              label="Require HITL"
              checked={agentConfig.require_hitl}
              onChange={(value) => setAgentConfig({ ...agentConfig, require_hitl: value })}
            />
            <Toggle
              label="Allow auto-write"
              checked={agentConfig.allow_auto_write}
              onChange={(value) => setAgentConfig({ ...agentConfig, allow_auto_write: value })}
            />
            <Toggle
              label="Review low confidence"
              checked={agentConfig.guardrails.human_review_for_low_confidence}
              onChange={(value) => updateGuardrail("human_review_for_low_confidence", value)}
            />
            <Toggle
              label="No clinical advice"
              checked={agentConfig.guardrails.no_clinical_advice}
              onChange={(value) => updateGuardrail("no_clinical_advice", value)}
            />
            <Toggle
              label="Minimize PHI"
              checked={agentConfig.guardrails.minimize_phi}
              onChange={(value) => updateGuardrail("minimize_phi", value)}
            />
          </div>
          <Field label="Brand Voice">
            <textarea
              className={areaClass}
              value={agentConfig.brand_voice || ""}
              onChange={(e) => setAgentConfig({ ...agentConfig, brand_voice: e.target.value })}
            />
          </Field>
        </div>
        <div className="space-y-3">
          <Field label="Confidence Threshold">
            <input
              type="number"
              min={0}
              max={100}
              className={inputClass}
              value={agentConfig.confidence_threshold ?? ""}
              onChange={(e) =>
                setAgentConfig({ ...agentConfig, confidence_threshold: Number(e.target.value) })
              }
            />
          </Field>
          <Field label="Max Actions Per Run">
            <input
              type="number"
              min={1}
              max={12}
              className={inputClass}
              value={agentConfig.max_actions_per_run ?? ""}
              onChange={(e) =>
                setAgentConfig({ ...agentConfig, max_actions_per_run: Number(e.target.value) })
              }
            />
          </Field>
          <LoadingButton
            type="submit"
            loading={savingConfig}
            className={primaryButton}
            disabled={savingConfig}
          >
            Save Settings
          </LoadingButton>
        </div>
      </form>
    </Panel>
  );
}