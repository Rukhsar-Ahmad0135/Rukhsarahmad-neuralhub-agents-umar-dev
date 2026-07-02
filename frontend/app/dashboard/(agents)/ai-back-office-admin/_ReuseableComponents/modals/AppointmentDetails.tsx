import { Appointment } from "../../../../../../utils/ai-back-office-admin/types";
import { DataTable } from "../DataTable";

export function AppointmentDetails({ appointments }: { appointments: Appointment[] }) {
  return (
    <div>
      <p className="mb-3 text-sm text-slate-600">All appointments for today:</p>
      <DataTable
        headers={["Patient MRN", "Doctor", "Department", "Slot", "Status"]}
        rows={appointments.map((a) => [a.patient_mrn, a.doctor, a.department, a.slot_time, a.status])}
      />
    </div>
  );
}