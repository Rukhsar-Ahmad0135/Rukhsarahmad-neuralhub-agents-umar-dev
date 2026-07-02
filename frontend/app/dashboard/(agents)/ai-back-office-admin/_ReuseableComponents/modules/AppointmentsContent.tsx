import { useState } from "react";
import { Appointment, Patient, StaffMember } from "../../../../../../utils/ai-back-office-admin/types";
import { ModuleWithForm } from "../ModuleWithForm";
import { Field } from "../Field";
import { DataTable } from "../DataTable";
import { Badge } from "../Badge";
import { inputClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";

export function AppointmentsContent({
  appointments,
  appointmentForm,
  setAppointmentForm,
  onSubmit,
  busyAction,
  updateAppointmentStatus,
  patients = [],
  staff = [],
}: {
  appointments: Appointment[];
  appointmentForm: any;
  setAppointmentForm: (f: any) => void;
  onSubmit: (e: any) => void;
  busyAction: string;
  updateAppointmentStatus: (id: string, status: string) => void;
  patients?: Patient[];
  staff?: StaffMember[];
}) {
  const [sortBy, setSortBy] = useState("slot_time");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Filter available doctors in the roster
  const doctors = staff.filter(
    (s) =>
      (s.role || "").toLowerCase().includes("doc") ||
      (s.role || "").toLowerCase().includes("physician") ||
      (s.name || "").startsWith("Dr.")
  );

  // Sorting logic
  const sortedAppointments = [...appointments].sort((a, b) => {
    let valA = "";
    let valB = "";
    if (sortBy === "slot_time") {
      valA = a.slot_time || "";
      valB = b.slot_time || "";
    } else if (sortBy === "doctor") {
      valA = a.doctor || "";
      valB = b.doctor || "";
    } else if (sortBy === "status") {
      valA = a.status || "";
      valB = b.status || "";
    } else if (sortBy === "patient") {
      valA = patients.find((p) => p.mrn === a.patient_mrn)?.name || a.patient_mrn || "";
      valB = patients.find((p) => p.mrn === b.patient_mrn)?.name || b.patient_mrn || "";
    }
    return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  const totalPages = Math.max(1, Math.ceil(sortedAppointments.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedAppointments = sortedAppointments.slice(startIndex, startIndex + pageSize);

  const getPatientDisplay = (mrn: string) => {
    const patient = patients.find((p) => p.mrn === mrn);
    return patient ? `${patient.name} (${mrn})` : mrn;
  };

  return (
    <ModuleWithForm
      title="Book Appointment"
      onSubmit={onSubmit}
      submitDisabled={busyAction === "create-appointment"}
      submitLabel={busyAction === "create-appointment" ? "Saving..." : "Save"}
      loading={busyAction === "create-appointment"}
      form={
        <>
          <Field label="Patient MRN">
            <select
              required
              className={inputClass}
              value={appointmentForm.patient_mrn}
              onChange={(e) => setAppointmentForm({ ...appointmentForm, patient_mrn: e.target.value })}
            >
              <option value="">Select Patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.mrn}>
                  {p.name} ({p.mrn})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Doctor">
            <select
              required
              className={inputClass}
              value={appointmentForm.doctor}
              onChange={(e) => setAppointmentForm({ ...appointmentForm, doctor: e.target.value })}
            >
              <option value="">Select Doctor...</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.name || ""}>
                  {d.name} ({d.department || "No Dept"})
                </option>
              ))}
              {doctors.length === 0 &&
                staff.map((s) => (
                  <option key={s.id} value={s.name || ""}>
                    {s.name} ({s.role})
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Department">
            <input className={inputClass} value={appointmentForm.department} onChange={(e) => setAppointmentForm({ ...appointmentForm, department: e.target.value })} />
          </Field>
          <Field label="Slot">
            <input type="datetime-local" required className={inputClass} value={appointmentForm.slot_time} onChange={(e) => setAppointmentForm({ ...appointmentForm, slot_time: e.target.value })} />
          </Field>
        </>
      }
    >
      <div className="space-y-4">
        {/* Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Sort By:</label>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
              className={`${inputClass} w-36 h-8 text-xs py-1`}
            >
              <option value="slot_time">Slot Time</option>
              <option value="doctor">Doctor</option>
              <option value="patient">Patient Name</option>
              <option value="status">Status</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value as any);
                setCurrentPage(1);
              }}
              className={`${inputClass} w-24 h-8 text-xs py-1`}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>

        <DataTable
          headers={["Patient", "Doctor", "Department", "Slot", "Status", "Actions"]}
          rows={paginatedAppointments.map((a) => [
            getPatientDisplay(a.patient_mrn),
            a.doctor,
            a.department,
            a.slot_time,
            <Badge
              tone={
                a.status === "completed"
                  ? "green"
                  : a.status === "confirmed"
                  ? "blue"
                  : a.status === "canceled"
                  ? "red"
                  : "amber"
              }
            >
              {a.status}
            </Badge>,
            <div className="flex items-center gap-2">
              {a.status === "scheduled" && (
                <button
                  type="button"
                  onClick={() => updateAppointmentStatus(a.id, "confirmed")}
                  className={secondaryButton}
                  disabled={busyAction.startsWith(`appointment-${a.id}-`)}
                >
                  Confirm
                </button>
              )}
              {a.status === "confirmed" && (
                <button
                  type="button"
                  onClick={() => updateAppointmentStatus(a.id, "completed")}
                  className={secondaryButton}
                  disabled={busyAction.startsWith(`appointment-${a.id}-`)}
                >
                  Complete
                </button>
              )}
              {a.status !== "completed" && a.status !== "canceled" && (
                <button
                  type="button"
                  onClick={() => updateAppointmentStatus(a.id, "canceled")}
                  className="text-xs text-red-600 hover:text-red-800 disabled:opacity-50"
                  disabled={busyAction.startsWith(`appointment-${a.id}-`)}
                >
                  Cancel
                </button>
              )}
              {(a.status === "completed" || a.status === "canceled") && (
                <span className="text-xs text-slate-400 font-medium">None</span>
              )}
            </div>,
          ])}
        />

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              Page {currentPage} of {totalPages} ({appointments.length} total)
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </ModuleWithForm>
  );
}