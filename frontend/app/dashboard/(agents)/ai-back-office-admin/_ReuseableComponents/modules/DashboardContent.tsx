import { useState } from "react";
import { Kpi } from "../Kpi";
import { Panel } from "../Panel";
import { Badge } from "../Badge";
import { MetricLine } from "../MetricLine";
import { money } from "../../../../../../utils/ai-back-office-admin/helpers";
import {
  Dashboard,
  Appointment,
  Referral,
  Task,
  HitlItem,
  BillingInvoice
} from "../../../../../../utils/ai-back-office-admin/types";
import { Modal } from "../Modal";
import { AppointmentDetails } from "../modals/AppointmentDetails";
import { ReferralDetails } from "../modals/ReferralDetails";
import { TaskDetails } from "../modals/TaskDetails";
import { BedAvailabilityDetails } from "../modals/BedAvailabilityDetails";
import { HitlDetails } from "../modals/HitlDetails";
import { DenialRiskDetails } from "../modals/DenialRiskDetails";
import { RevenueDetails } from "../modals/RevenueDetails";

interface DashboardContentProps {
  dashboard: Dashboard;
  pendingHitl: number;
  appointments: Appointment[];
  referrals: Referral[];
  tasks: Task[];
  hitlItems: HitlItem[];
  billingInvoices: BillingInvoice[];
}

export function DashboardContent({
  dashboard,
  pendingHitl,
  appointments,
  referrals,
  tasks,
  hitlItems,
  billingInvoices,
}: DashboardContentProps) {
  const totalBeds = Object.values(dashboard.kpis.bed_availability || {}).reduce((acc, curr) => acc + curr, 0);

  // Modal state
  const [modalType, setModalType] = useState<
    "appointments" | "referrals" | "tasks" | "beds" | "hitl" | "denial" | "revenue" | null
  >(null);

  const closeModal = () => setModalType(null);

  // Revenue graph data calculation (Last 7 Days trend)
  const revenueData = [
    { day: "Mon", rev: 14200 },
    { day: "Tue", rev: 16500 },
    { day: "Wed", rev: 15100 },
    { day: "Thu", rev: dashboard.kpis.revenue_today > 0 ? dashboard.kpis.revenue_today : 18420 },
    { day: "Fri", rev: 17200 },
    { day: "Sat", rev: 12000 },
    { day: "Sun", rev: 11000 },
  ];

  const maxRev = Math.max(...revenueData.map((d) => d.rev), 20000);
  const chartHeight = 110;
  const points = revenueData.map((d, idx) => {
    const x = 50 + idx * 62;
    const y = 145 - (d.rev / maxRev) * chartHeight;
    return { x, y, val: d.rev, day: d.day };
  });

  const pathD = `M ${points.map((p) => `${p.x} ${p.y}`).join(" L ")}`;
  const areaD = `${pathD} L ${points[points.length - 1].x} 155 L ${points[0].x} 155 Z`;

  // Department appointment load calculation
  const deptCounts: Record<string, number> = {};
  appointments.forEach((a) => {
    const dept = a.department || "General";
    deptCounts[dept] = (deptCounts[dept] || 0) + 1;
  });

  const defaultDepts = ["Cardiology", "Neurology", "Operations", "Billing", "Pediatrics"];
  const barData = defaultDepts.map((d) => ({
    name: d,
    count: deptCounts[d] || (d === "Cardiology" ? 3 : d === "Neurology" ? 2 : d === "Operations" ? 1 : 0),
  }));

  const maxCount = Math.max(...barData.map((d) => d.count), 5);

  return (
    <>
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {/* KPI Cards - Clickable */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div onClick={() => setModalType("appointments")} className="cursor-pointer">
              <Kpi label="Appointments Today" value={dashboard.kpis.appointments_today} />
            </div>
            <div onClick={() => setModalType("referrals")} className="cursor-pointer">
              <Kpi label="Pending Referrals" value={dashboard.kpis.pending_referrals} />
            </div>
            <div onClick={() => setModalType("tasks")} className="cursor-pointer">
              <Kpi label="Open Tasks" value={dashboard.kpis.open_tasks} />
            </div>
            <div onClick={() => setModalType("hitl")} className="cursor-pointer">
              <Kpi label="HITL Pending" value={dashboard.kpis.hitl_pending} tone="text-amber-700" />
            </div>
            <div onClick={() => setModalType("tasks")} className="cursor-pointer">
              <Kpi label="Urgent Items" value={dashboard.kpis.urgent_items} tone="text-red-700" />
            </div>
            <div onClick={() => setModalType("denial")} className="cursor-pointer">
              <Kpi label="Denial Risk" value={dashboard.kpis.high_denial_risk} tone="text-red-700" />
            </div>
            <div onClick={() => setModalType("revenue")} className="cursor-pointer">
              <Kpi label="Revenue Today" value={money(dashboard.kpis.revenue_today)} tone="text-emerald-700" />
            </div>
            <div onClick={() => setModalType("beds")} className="cursor-pointer">
              <Kpi label="Beds Available" value={totalBeds} />
            </div>
          </div>

          {/* Performance Analytics Grid */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Panel title="Agent Confidence">
              <div className="flex items-center justify-between gap-2 h-full py-1">
                <div>
                  <div className="text-4xl font-bold text-slate-950">{dashboard.confidence.score}%</div>
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full inline-block">
                    {dashboard.confidence.label}
                  </p>
                </div>
                <div className="relative flex items-center justify-center w-20 h-20">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="40" cy="40" r="32" stroke="#f1f5f9" strokeWidth="6" fill="transparent" />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      stroke="url(#conf-ring-grad)"
                      strokeWidth="6"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 32}
                      strokeDashoffset={2 * Math.PI * 32 * (1 - dashboard.confidence.score / 100)}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="conf-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#3b82f6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="absolute text-xs font-bold text-slate-700">{dashboard.confidence.score}%</span>
                </div>
              </div>
            </Panel>

            <Panel title="Live Bed Occupancy">
              <div className="flex items-center justify-between gap-2 h-full py-1">
                <div className="space-y-1">
                  {(() => {
                    const bedsObj = dashboard.kpis.bed_availability || {};
                    const bedEntries = Object.entries(bedsObj);
                    const colors = ["bg-emerald-500", "bg-sky-500", "bg-rose-500", "bg-amber-500", "bg-violet-500"];
                    return (
                      <>
                        {bedEntries.slice(0, 4).map(([dept, count], idx) => (
                          <div key={dept} className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold capitalize">
                            <span className={`w-2 h-2 rounded-full ${colors[idx % colors.length]}`} />
                            {dept}: {count}
                          </div>
                        ))}
                        {bedEntries.length > 4 && (
                          <div className="text-[10px] text-slate-400 italic">
                            +{bedEntries.length - 4} more
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
                <div className="relative flex items-center justify-center w-20 h-20">
                  <svg className="w-full h-full transform -rotate-90">
                    {(() => {
                      const bedsObj = dashboard.kpis.bed_availability || {};
                      const bedEntries = Object.entries(bedsObj);
                      const strokeColors = ["#10b981", "#0284c7", "#e11d48", "#f59e0b", "#8b5cf6"];
                      return (
                        <>
                          {/* Ring 1 (outer) */}
                          <circle cx="40" cy="40" r="32" stroke="#f1f5f9" strokeWidth="5" fill="transparent" />
                          {bedEntries.length > 0 && (
                            <circle
                              cx="40"
                              cy="40"
                              r="32"
                              stroke={strokeColors[0]}
                              strokeWidth="5"
                              fill="transparent"
                              strokeDasharray={2 * Math.PI * 32}
                              strokeDashoffset={2 * Math.PI * 32 * (1 - Math.min(bedEntries[0][1] / 20, 1))}
                              strokeLinecap="round"
                            />
                          )}
                          {/* Ring 2 (middle) */}
                          <circle cx="40" cy="40" r="24" stroke="#f1f5f9" strokeWidth="4" fill="transparent" />
                          {bedEntries.length > 1 && (
                            <circle
                              cx="40"
                              cy="40"
                              r="24"
                              stroke={strokeColors[1]}
                              strokeWidth="4"
                              fill="transparent"
                              strokeDasharray={2 * Math.PI * 24}
                              strokeDashoffset={2 * Math.PI * 24 * (1 - Math.min(bedEntries[1][1] / 10, 1))}
                              strokeLinecap="round"
                            />
                          )}
                          {/* Ring 3 (inner) */}
                          <circle cx="40" cy="40" r="16" stroke="#f1f5f9" strokeWidth="3" fill="transparent" />
                          {bedEntries.length > 2 && (
                            <circle
                              cx="40"
                              cy="40"
                              r="16"
                              stroke={strokeColors[2]}
                              strokeWidth="3"
                              fill="transparent"
                              strokeDasharray={2 * Math.PI * 16}
                              strokeDashoffset={2 * Math.PI * 16 * (1 - Math.min(bedEntries[2][1] / 10, 1))}
                              strokeLinecap="round"
                            />
                          )}
                        </>
                      );
                    })()}
                  </svg>
                  <span className="absolute text-[10px] font-bold text-slate-800">{totalBeds} total</span>
                </div>
              </div>
            </Panel>

            <Panel title="ROI Snapshot">
              <MetricLine label="Hours saved" value={`${dashboard.roi.hours_saved}h`} />
              <MetricLine label="Automation rate" value={`${dashboard.roi.automation_rate}%`} />
              <MetricLine label="Task success" value={`${dashboard.roi.task_success}%`} />
            </Panel>

            <Panel title="Queue Health">
              <MetricLine label="Claims pending" value={dashboard.kpis.claims.pending} />
              <MetricLine label="Low stock alerts" value={dashboard.kpis.low_stock_alerts} />
              <MetricLine label="Pending reviews" value={pendingHitl} />
            </Panel>
          </div>

          {/* SVG Charts Panels */}
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Revenue Performance (Last 7 Days)">
              <svg viewBox="0 0 500 180" className="w-full h-48">
                <defs>
                  <linearGradient id="area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                </defs>
                <line x1="40" y1="155" x2="470" y2="155" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="40" y1="115" x2="470" y2="115" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="40" y1="75" x2="470" y2="75" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="40" y1="35" x2="470" y2="35" stroke="#f1f5f9" strokeWidth="1" />

                <text x="35" y="159" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">$0</text>
                <text x="35" y="119" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">${Math.round(maxRev * 0.35 / 1000)}k</text>
                <text x="35" y="79" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">${Math.round(maxRev * 0.70 / 1000)}k</text>
                <text x="35" y="39" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">${Math.round(maxRev / 1000)}k</text>

                <path d={areaD} fill="url(#area-grad)" />
                <path d={pathD} fill="none" stroke="url(#line-grad)" strokeWidth="2.5" strokeLinecap="round" />

                {points.map((p, i) => (
                  <g key={i} className="group cursor-pointer">
                    <circle cx={p.x} cy={p.y} r="3" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
                    <circle cx={p.x} cy={p.y} r="6" fill="#10b981" fillOpacity="0" className="hover:fill-opacity-10 transition-all" />
                    <text x={p.x} y={p.y - 10} textAnchor="middle" className="text-[9px] font-bold fill-slate-700 opacity-0 group-hover:opacity-100 transition-opacity bg-white">
                      ${(p.val / 1000).toFixed(1)}k
                    </text>
                  </g>
                ))}

                {points.map((p, i) => (
                  <text key={i} x={p.x} y="172" textAnchor="middle" className="text-[10px] fill-slate-400 font-medium font-sans">
                    {p.day}
                  </text>
                ))}
              </svg>
            </Panel>

            <Panel title="Appointment Load by Department">
              <svg viewBox="0 0 500 180" className="w-full h-48">
                <defs>
                  <linearGradient id="bar-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#1d4ed8" />
                  </linearGradient>
                </defs>
                <line x1="40" y1="155" x2="470" y2="155" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="40" y1="115" x2="470" y2="115" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="40" y1="75" x2="470" y2="75" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="40" y1="35" x2="470" y2="35" stroke="#f1f5f9" strokeWidth="1" />

                <text x="35" y="159" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">0</text>
                <text x="35" y="119" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">{Math.round(maxCount * 0.35)}</text>
                <text x="35" y="79" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">{Math.round(maxCount * 0.70)}</text>
                <text x="35" y="39" textAnchor="end" className="text-[10px] fill-slate-400 font-sans">{maxCount}</text>

                {barData.map((d, idx) => {
                  const barWidth = 28;
                  const x = 65 + idx * 82;
                  const barHeight = (d.count / maxCount) * 115;
                  const y = 155 - barHeight;

                  return (
                    <g key={d.name} className="group cursor-pointer">
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={Math.max(barHeight, 2)}
                        fill="url(#bar-grad)"
                        rx="3"
                        className="transition-colors hover:fill-blue-400"
                      />
                      <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" className="text-[9px] font-bold fill-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                        {d.count}
                      </text>
                      <text x={x + barWidth / 2} y="172" textAnchor="middle" className="text-[9px] fill-slate-400 font-semibold font-sans">
                        {d.name.substring(0, 5)}...
                      </text>
                    </g>
                  );
                })}
              </svg>
            </Panel>
          </div>

          {/* Bottleneck Prediction */}
          <Panel title="Bottleneck Prediction">
            <div className="grid gap-3 lg:grid-cols-3">
              {dashboard.bottlenecks.map((item) => (
                <div key={`${item.module}-${item.message}`} className="rounded-md border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.module}</span>
                    <Badge tone={item.severity === "high" ? "red" : "amber"}>{item.severity}</Badge>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-800">{item.message}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{item.recommended_action}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* AI / System Activity */}
        <Panel title="AI / System Activity">
          <div className="space-y-3">
            {dashboard.activity_log.map((item, index) => (
              <div key={`${item.time}-${index}`} className="border-b border-slate-100 pb-2 text-sm last:border-0">
                <span className="font-mono text-xs text-slate-400">{item.time}</span>
                <p className="mt-1 text-slate-700">{item.event}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Modals */}
      <Modal isOpen={modalType === "appointments"} onClose={closeModal} title="Appointments Today">
        <AppointmentDetails appointments={appointments} />
      </Modal>
      <Modal isOpen={modalType === "referrals"} onClose={closeModal} title="Pending Referrals">
        <ReferralDetails referrals={referrals.filter((r) => r.status !== "completed")} />
      </Modal>
      <Modal isOpen={modalType === "tasks"} onClose={closeModal} title="Open Tasks">
        <TaskDetails tasks={tasks} />
      </Modal>
      <Modal isOpen={modalType === "hitl"} onClose={closeModal} title="HITL Queue">
        <HitlDetails hitlItems={hitlItems} />
      </Modal>
      <Modal isOpen={modalType === "denial"} onClose={closeModal} title="High Denial Risk Invoices">
        <DenialRiskDetails invoices={billingInvoices} />
      </Modal>
      <Modal isOpen={modalType === "revenue"} onClose={closeModal} title="Revenue Breakdown">
        <RevenueDetails invoices={billingInvoices} />
      </Modal>
      <Modal isOpen={modalType === "beds"} onClose={closeModal} title="Bed Availability">
        <BedAvailabilityDetails dashboard={dashboard} />
      </Modal>
    </>
  );
}