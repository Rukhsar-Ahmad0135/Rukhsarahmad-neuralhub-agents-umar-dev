import { AgentConfig } from "../../utils/ai-back-office-admin/types";

export const defaultConfig: AgentConfig = {
  id: "default",
  enabled: true,
  require_hitl: true,
  allow_auto_write: true,
  max_actions_per_run: 4,
  confidence_threshold: 82,
  brand_voice: "concise, professional, clinically cautious",
  guardrails: {
    no_clinical_advice: true,
    do_not_invent_identifiers: true,
    minimize_phi: true,
    human_review_for_low_confidence: true,
  },
};