import { Dashboard } from "../../utils/ai-back-office-admin/types";

export const emptyDashboard: Dashboard = {
  kpis: {
    appointments_today: 0,
    pending_referrals: 0,
    open_tasks: 0,
    urgent_items: 0,
    hitl_pending: 0,
    high_denial_risk: 0,
    bed_availability: { icu: 0, general: 0, emergency: 0 },
    claims: { approved: 0, pending: 0, rejected: 0 },
    low_stock_alerts: 0,
    revenue_today: 0,
  },
  confidence: { score: 0, label: "loading" },
  roi: { hours_saved: 0, automation_rate: 0, task_success: 0 },
  bottlenecks: [],
  activity_log: [],
};