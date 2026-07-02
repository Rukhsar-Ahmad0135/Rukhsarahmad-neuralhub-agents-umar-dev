"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Sidebar } from "./_ReuseableComponents/Sidebar";
import { Header } from "./_ReuseableComponents/Header";
import { ChatWidget } from "./_ReuseableComponents/ChatWidget";
import { DashboardContent } from "./_ReuseableComponents/modules/DashboardContent";
import { HITLContent } from "./_ReuseableComponents/modules/HITLContent";
import { PatientsContent } from "./_ReuseableComponents/modules/PatientsContent";
import { AppointmentsContent } from "./_ReuseableComponents/modules/AppointmentsContent";
import { ReferralsContent } from "./_ReuseableComponents/modules/ReferralsContent";
import { TasksContent } from "./_ReuseableComponents/modules/TasksContent";
import { StaffContent } from "./_ReuseableComponents/modules/StaffContent";
import { BillingContent } from "./_ReuseableComponents/modules/BillingContent";
import { RefundsContent } from "./_ReuseableComponents/modules/RefundsContent";
import { OperationsContent } from "./_ReuseableComponents/modules/OperationsContent";
import { AuditContent } from "./_ReuseableComponents/modules/AuditContent";
import { SettingsContent } from "./_ReuseableComponents/modules/SettingsContent";
import { SOPContent } from "./_ReuseableComponents/modules/SOPContent";
import { api } from "../../../../lib/ai-back-office-admin/api";
import { modules } from "../../../../constants/ai-back-office-admin/modules";
import { defaultConfig } from "../../../../constants/ai-back-office-admin/defaultConfig";
import { emptyDashboard } from "../../../../constants/ai-back-office-admin/emptyDashboard";
import {
  Dashboard,
  Patient,
  Appointment,
  Referral,
  Task,
  HitlItem,
  StaffMember,
  BillingInvoice,
  RefundRequest,
  OperationalAlert,
  AuditItem,
  SopDoc,
  AgentConfig,
  PatientCatchUp,
  ModuleId,
  Priority,
} from "../../../../utils/ai-back-office-admin/types";

export default function Home() {
  // All state except AI
  const [activeModule, setActiveModule] = useState<ModuleId>("dashboard");
  const [dashboard, setDashboard] = useState<Dashboard>(emptyDashboard);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [hitlItems, setHitlItems] = useState<HitlItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [billing, setBilling] = useState<BillingInvoice[]>([]);
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [opsAlerts, setOpsAlerts] = useState<OperationalAlert[]>([]);
  const [auditLog, setAuditLog] = useState<AuditItem[]>([]);
  const [sopDocs, setSopDocs] = useState<SopDoc[]>([]);
  const [agentConfig, setAgentConfig] = useState<AgentConfig>(defaultConfig);
  const [error, setError] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const busyActionRef = useRef("");

  // Form states (excluding AI)
  const [patientForm, setPatientForm] = useState({ mrn: "", name: "", dob: "", phone: "", status: "outpatient", missing: "none" });
  const [appointmentForm, setAppointmentForm] = useState({ patient_mrn: "", doctor: "", department: "Cardiology", slot_time: "", status: "scheduled" });
  const [referralForm, setReferralForm] = useState({ patient_mrn: "", specialty: "Cardiology", reason: "", status: "pending", missing: "none" });
  const [taskForm, setTaskForm] = useState({ title: "", department: "Referrals", owner: "", priority: "medium" as Priority, due: "", status: "open", patient_mrn: "" });
  const [patientSummary, setPatientSummary] = useState<PatientCatchUp | null>(null);
  const [summaryLoadingMrn, setSummaryLoadingMrn] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);

  const activeModuleMeta = useMemo(() => modules.find((module) => module.id === activeModule), [activeModule]);

  // ---- loadData (unchanged, uses api from lib) ----
  const loadData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      setError("");
      const [dash, patientList, appointmentList, referralList, taskList, hitlList, config, staffList, billingList, refundList, alertList, auditItems, sopItems] = await Promise.all([
        api<Dashboard>("/ops/dashboard"),
        api<Patient[]>("/ops/patients"),
        api<Appointment[]>("/ops/appointments"),
        api<Referral[]>("/ops/referrals"),
        api<Task[]>("/ops/tasks"),
        api<HitlItem[]>("/hitl/queue?status=all"),
        api<AgentConfig>("/agent/config"),
        api<StaffMember[]>("/ops/staff"),
        api<BillingInvoice[]>("/ops/billing"),
        api<RefundRequest[]>("/ops/refunds"),
        api<OperationalAlert[]>("/ops/operational-alerts"),
        api<AuditItem[]>("/ops/audit-log"),
        api<SopDoc[]>("/ops/sop-docs"),
      ]);
      setDashboard({ ...emptyDashboard, ...dash, kpis: { ...emptyDashboard.kpis, ...dash.kpis } });
      setPatients(patientList);
      setAppointments(appointmentList);
      setReferrals(referralList);
      setTasks(taskList);
      setHitlItems(hitlList);
      setAgentConfig({ ...defaultConfig, ...config, guardrails: { ...defaultConfig.guardrails, ...(config.guardrails || {}) } });
      setStaff(staffList);
      setBilling(billingList);
      setRefunds(refundList);
      setOpsAlerts(alertList);
      setAuditLog(auditItems);
      setSopDocs(sopItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load data");
    } finally {
      if (showRefresh) setRefreshing(false);
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ---- runBusyAction (unchanged) ----
  const runBusyAction = async (key: string, action: () => Promise<void>) => {
    if (busyActionRef.current) return;
    busyActionRef.current = key;
    setBusyAction(key);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      busyActionRef.current = "";
      setBusyAction("");
    }
  };

  // ---- form submission handlers (unchanged) ----
  const submitPatient = async (event: FormEvent) => {
    event.preventDefault();
    await runBusyAction("create-patient", async () => {
      const created = await api<Patient>("/ops/patients", { method: "POST", body: JSON.stringify(patientForm) });
      setPatients((items) => [created, ...items]);
      setPatientForm({ mrn: "", name: "", dob: "", phone: "", status: "outpatient", missing: "none" });
      await loadData();
    });
  };

  const submitAppointment = async (event: FormEvent) => {
    event.preventDefault();
    await runBusyAction("create-appointment", async () => {
      const created = await api<Appointment>("/ops/appointments", { method: "POST", body: JSON.stringify(appointmentForm) });
      setAppointments((items) => [created, ...items]);
      setAppointmentForm({ patient_mrn: "", doctor: "", department: "Cardiology", slot_time: "", status: "scheduled" });
      await loadData();
    });
  };

  const submitReferral = async (event: FormEvent) => {
    event.preventDefault();
    await runBusyAction("create-referral", async () => {
      const created = await api<Referral>("/ops/referrals", { method: "POST", body: JSON.stringify(referralForm) });
      setReferrals((items) => [created, ...items]);
      setReferralForm({ patient_mrn: "", specialty: "Cardiology", reason: "", status: "pending", missing: "none" });
      await loadData();
    });
  };

  const submitTask = async (event: FormEvent) => {
    event.preventDefault();
    await runBusyAction("create-task", async () => {
      const payload = {
        ...taskForm,
        title: taskForm.patient_mrn ? `[${taskForm.patient_mrn}] ${taskForm.title}` : taskForm.title
      };
      const created = await api<Task>("/ops/tasks", { method: "POST", body: JSON.stringify(payload) });
      setTasks((items) => [created, ...items]);
      setTaskForm({ title: "", department: "Referrals", owner: "", priority: "medium", due: "", status: "open", patient_mrn: "" });
      await loadData();
    });
  };

  const updateTaskStatus = async (id: string, status: string) => {
    await runBusyAction(`task-${id}-${status}`, async () => {
      const updated = await api<Task>(`/ops/tasks/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setTasks((items) => items.map((item) => (item.id === id ? updated : item)));
      await loadData();
    });
  };

  const updateReferralStatus = async (id: string, status: string) => {
    await runBusyAction(`referral-${id}-${status}`, async () => {
      const updated = await api<Referral>(`/ops/referrals/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setReferrals((items) => items.map((item) => (item.id === id ? updated : item)));
      await loadData();
    });
  };

  const updateAppointmentStatus = async (id: string, status: string) => {
    await runBusyAction(`appointment-${id}-${status}`, async () => {
      const updated = await api<Appointment>(`/ops/appointments/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setAppointments((items) => items.map((item) => (item.id === id ? updated : item)));
      await loadData();
    });
  };

  const actOnHitl = async (id: string, action: "approve" | "reject" | "escalate", note: string) => {
    await runBusyAction(`hitl-${id}-${action}`, async () => {
      await api<HitlItem>(`/hitl/${id}/action`, { method: "POST", body: JSON.stringify({ action, note, actor: "Admin" }) });
      await loadData();
    });
  };

  const handleAddStaff = async (member: any) => {
    await runBusyAction("add-staff", async () => {
      await api("/ops/staff", { method: "POST", body: JSON.stringify(member) });
      await loadData();
    });
  };

  const handleUpdateStaff = async (id: string, updates: any) => {
    await runBusyAction(`update-staff-${id}`, async () => {
      await api(`/ops/staff/${id}`, { method: "PATCH", body: JSON.stringify(updates) });
      await loadData();
    });
  };

  const handleUpdateInvoice = async (id: string, updates: any) => {
    await runBusyAction(`update-invoice-${id}`, async () => {
      await api(`/ops/billing/${id}`, { method: "PATCH", body: JSON.stringify(updates) });
      await loadData();
    });
  };

  const handleUpdateRefund = async (id: string, updates: any) => {
    await runBusyAction(`update-refund-${id}`, async () => {
      await api(`/ops/refunds/${id}`, { method: "PATCH", body: JSON.stringify(updates) });
      await loadData();
    });
  };

  const handleUpdateBeds = async (beds: Record<string, number>) => {
    await runBusyAction("update-beds", async () => {
      await api("/ops/beds", { method: "PATCH", body: JSON.stringify(beds) });
      await loadData();
    });
  };

  const handleUpdateAlertStatus = async (id: string, status: string) => {
    await runBusyAction(`update-alert-${id}`, async () => {
      await api(`/ops/operational-alerts/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      await loadData();
    });
  };

  const catchUpPatient = async (mrn: string) => {
    if (summaryLoadingMrn) return;
    setSummaryLoadingMrn(mrn);
    setError("");
    try {
      const data = await api<PatientCatchUp>(`/ops/patients/${encodeURIComponent(mrn)}/summary`, { method: "POST" });
      setPatientSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load patient summary");
    } finally {
      setSummaryLoadingMrn("");
    }
  };

  const saveAgentConfig = async (event: FormEvent) => {
    event.preventDefault();
    if (savingConfig) return;
    setSavingConfig(true);
    setError("");
    try {
      const updated = await api<AgentConfig>("/agent/config", { method: "POST", body: JSON.stringify(agentConfig) });
      setAgentConfig({ ...defaultConfig, ...updated, guardrails: { ...defaultConfig.guardrails, ...(updated.guardrails || {}) } });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save agent settings");
    } finally {
      setSavingConfig(false);
    }
  };

  const updateGuardrail = (key: string, value: boolean) => {
    setAgentConfig((config) => ({ ...config, guardrails: { ...config.guardrails, [key]: value } }));
  };

  const pendingHitl = hitlItems.filter((item) => item.status === "pending");
  const totalBeds = dashboard.kpis.bed_availability.general + dashboard.kpis.bed_availability.icu + dashboard.kpis.bed_availability.emergency;

  // ---- render ----
  return (
    <main className="flex-grow flex-1 w-full h-screen overflow-y-auto bg-slate-100 text-slate-950">
      <div className="min-h-screen lg:grid lg:grid-cols-[270px_1fr]">
        <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} />
        <section className="min-w-0">
          <Header
            activeModule={activeModule}
            onRefresh={() => loadData(true)}
            refreshing={refreshing}
            initialLoading={initialLoading}
            error={error}
          />
          <div className="p-4 lg:p-6">
            {activeModule === "dashboard" && (
              <DashboardContent
                dashboard={dashboard}
                pendingHitl={pendingHitl.length}
                appointments={appointments}
                referrals={referrals}
                tasks={tasks}
                hitlItems={hitlItems}
                billingInvoices={billing}
              />
            )}
            {/* AI module removed */}
            {activeModule === "hitl" && (
              <HITLContent hitlItems={hitlItems} actOnHitl={actOnHitl} busyAction={busyAction} />
            )}
            {activeModule === "patients" && (
              <PatientsContent
                patients={patients}
                patientForm={patientForm}
                setPatientForm={setPatientForm}
                onSubmit={submitPatient}
                busyAction={busyAction}
                summaryLoadingMrn={summaryLoadingMrn}
                patientSummary={patientSummary}
                catchUpPatient={catchUpPatient}
              />
            )}
            {activeModule === "appointments" && (
              <AppointmentsContent
                appointments={appointments}
                appointmentForm={appointmentForm}
                setAppointmentForm={setAppointmentForm}
                onSubmit={submitAppointment}
                busyAction={busyAction}
                updateAppointmentStatus={updateAppointmentStatus}
                patients={patients}
                staff={staff}
              />
            )}
            {activeModule === "referrals" && (
              <ReferralsContent
                referrals={referrals}
                referralForm={referralForm}
                setReferralForm={setReferralForm}
                onSubmit={submitReferral}
                busyAction={busyAction}
                updateReferralStatus={updateReferralStatus}
                patients={patients}
              />
            )}
            {activeModule === "tasks" && (
              <TasksContent
                tasks={tasks}
                taskForm={taskForm}
                setTaskForm={setTaskForm}
                onSubmit={submitTask}
                busyAction={busyAction}
                updateTaskStatus={updateTaskStatus}
                patients={patients}
                staff={staff}
              />
            )}
            {activeModule === "staff" && (
              <StaffContent
                staff={staff}
                onAddStaff={handleAddStaff}
                onUpdateStaff={handleUpdateStaff}
                busyAction={busyAction}
              />
            )}
            {activeModule === "billing" && (
              <BillingContent
                billing={billing}
                onUpdateInvoice={handleUpdateInvoice}
                busyAction={busyAction}
              />
            )}
            {activeModule === "refunds" && (
              <RefundsContent
                refunds={refunds}
                onUpdateRefund={handleUpdateRefund}
                busyAction={busyAction}
              />
            )}
            {activeModule === "operations" && (
              <OperationsContent
                opsAlerts={opsAlerts}
                dashboard={dashboard}
                onUpdateBeds={handleUpdateBeds}
                onUpdateAlertStatus={handleUpdateAlertStatus}
                busyAction={busyAction}
              />
            )}
            {activeModule === "audit" && <AuditContent auditLog={auditLog} />}
            {activeModule === "settings" && (
              <SettingsContent
                agentConfig={agentConfig}
                setAgentConfig={setAgentConfig}
                updateGuardrail={updateGuardrail}
                onSubmit={saveAgentConfig}
                savingConfig={savingConfig}
              />
            )}
            {activeModule === "sop" && <SOPContent sopDocs={sopDocs} />}
          </div>
        </section>
      </div>
      {/* Floating Chat Widget */}
      <ChatWidget onCommandExecuted={() => loadData()} />
    </main>
  );
}