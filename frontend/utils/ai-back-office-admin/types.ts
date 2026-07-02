export type ModuleId =
  | "dashboard"
  | "ai"
  | "hitl"
  | "patients"
  | "appointments"
  | "referrals"
  | "tasks"
  | "staff"
  | "billing"
  | "refunds"
  | "operations"
  | "audit"
  | "settings"
  | "sop";

export type Priority = "low" | "medium" | "high" | "urgent";

export type Patient = {
  id: string;
  mrn: string;
  name: string;
  dob: string;
  phone: string;
  status: string;
  missing: string;
};

export type Appointment = {
  id: string;
  patient_mrn: string;
  doctor: string;
  department: string;
  slot_time: string;
  status: string;
};

export type Referral = {
  id: string;
  patient_mrn: string;
  specialty: string;
  reason: string;
  status: string;
  missing: string;
};

export type Task = {
  id: string;
  title: string;
  department: string;
  owner: string;
  priority: Priority;
  due?: string;
  status: string;
};

export type HitlItem = {
  id: string;
  title: string;
  module: string;
  recommendation: string;
  risk: string;
  confidence: number;
  priority: Priority;
  patient_mrn: string;
  status: string;
  created_by: string;
  created_at: string;
};

export type StaffMember = {
  id: string;
  name: string;
  role: string;
  department: string;
  status: string;
  shift: string;
};

export type BillingInvoice = {
  id: string;
  patient_mrn: string;
  payer: string;
  amount: number | string;
  status: string;
  denial_risk: number;
  due_date: string;
};

export type RefundRequest = {
  id: string;
  patient_mrn: string;
  amount: number | string;
  reason: string;
  status: string;
  owner: string;
};

export type OperationalAlert = {
  id: string;
  title: string;
  module: string;
  severity: string;
  status: string;
  detail: string;
};

export type AuditItem = {
  id: number;
  time: string;
  event: string;
  event_type: string;
  actor: string;
  entity_id: string;
  confidence?: number | null;
};

export type SopDoc = {
  id: string;
  title: string;
  category: string;
  summary: string;
  owner: string;
  status: string;
  updated_at: string;
};

export type PatientCatchUp = {
  mrn: string;
  patient: Patient;
  summary: string;
  risks: string[];
  next_best_actions: string[];
  open_items: {
    appointments: Appointment[];
    referrals: Referral[];
    tasks: Task[];
  };
};

export type AgentAction = {
  tool: string;
  args: Record<string, unknown>;
};

export type AgentToolResult = {
  tool: string;
  status: string;
  args?: Record<string, unknown>;
  result?: Record<string, unknown> | unknown;
};

export type AgentExecution = {
  summary: string;
  needs_confirmation: boolean;
  executed: boolean;
  actions: AgentAction[];
  results: AgentToolResult[];
};

export type AgentConfig = {
  id: string;
  enabled: boolean;
  require_hitl: boolean;
  allow_auto_write: boolean;
  max_actions_per_run: number;
  confidence_threshold: number;
  brand_voice: string;
  guardrails: Record<string, boolean>;
  updated_at?: string;
};

export type Dashboard = {
  kpis: {
    appointments_today: number;
    pending_referrals: number;
    open_tasks: number;
    urgent_items: number;
    hitl_pending: number;
    high_denial_risk: number;
    bed_availability: Record<string, number>;
    claims: { approved: number; pending: number; rejected: number };
    low_stock_alerts: number;
    revenue_today: number;
  };
  confidence: { score: number; label: string };
  roi: { hours_saved: number; automation_rate: number; task_success: number };
  bottlenecks: { module: string; severity: string; message: string; recommended_action: string }[];
  activity_log: { time: string; event: string }[];
};