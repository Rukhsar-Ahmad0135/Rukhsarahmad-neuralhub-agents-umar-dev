import { ModuleId } from "../../utils/ai-back-office-admin/types";

export const modules: { id: ModuleId; label: string; description: string }[] = [
  { id: "dashboard", label: "Dashboard", description: "KPIs, confidence, bottlenecks" },
  // { id: "ai", label: "AI Agent", description: "Natural-language operations" },
  { id: "hitl", label: "HITL Queue", description: "Approve, reject, escalate" },
  { id: "patients", label: "Patients", description: "Registration and catch-up" },
  { id: "appointments", label: "Appointments", description: "Schedule operations" },
  { id: "referrals", label: "Referrals", description: "Referral tracking" },
  { id: "tasks", label: "Tasks / Comms", description: "Internal coordination" },
  { id: "staff", label: "Doctors / Staff", description: "Roster visibility" },
  { id: "billing", label: "Sales & Billing", description: "Claims and denial risk" },
  { id: "refunds", label: "Refunds", description: "Refund request review" },
  { id: "operations", label: "Operations", description: "Bottleneck alerts" },
  { id: "audit", label: "Audit Log", description: "Agent and admin trail" },
  { id: "settings", label: "Agent Settings", description: "Guardrails and controls" },
  { id: "sop", label: "SOP Handbook", description: "Indexed procedures" },
];