import { useState, useEffect } from "react";
import { Patient, PatientCatchUp } from "../../../../../../utils/ai-back-office-admin/types";
import { ModuleWithForm } from "../ModuleWithForm";
import { Field } from "../Field";
import { RowCard } from "../RowCard";
import { PatientSummaryPanel } from "../PatientSummaryPanel";
import { inputClass, areaClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";

export function PatientsContent({
  patients,
  patientForm,
  setPatientForm,
  onSubmit,
  busyAction,
  summaryLoadingMrn,
  patientSummary,
  catchUpPatient,
}: {
  patients: Patient[];
  patientForm: any;
  setPatientForm: (f: any) => void;
  onSubmit: (e: any) => void;
  busyAction: string;
  summaryLoadingMrn: string;
  patientSummary: PatientCatchUp | null;
  catchUpPatient: (mrn: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const filteredPatients = patients.filter((patient) =>
    patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.mrn.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const startIndex = (currentPage - 1) * pageSize;
  const paginatedPatients = filteredPatients.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-5">
      <ModuleWithForm
        title="Register Patient"
        onSubmit={onSubmit}
        submitDisabled={busyAction === "create-patient"}
        submitLabel={busyAction === "create-patient" ? "Saving..." : "Save"}
        loading={busyAction === "create-patient"}
        form={
          <>
            <Field label="MRN">
              <input
                required
                pattern="MRN-\d+"
                minLength={7}
                placeholder="e.g. MRN-12345"
                title="MRN must start with 'MRN-' followed by at least 3 digits (e.g., MRN-123)"
                className={inputClass}
                value={patientForm.mrn}
                onChange={(e) => setPatientForm({ ...patientForm, mrn: e.target.value })}
              />
            </Field>
            <Field label="Name">
              <input required className={inputClass} value={patientForm.name} onChange={(e) => setPatientForm({ ...patientForm, name: e.target.value })} />
            </Field>
            <Field label="DOB">
              <input type="date" required className={inputClass} value={patientForm.dob} onChange={(e) => setPatientForm({ ...patientForm, dob: e.target.value })} />
            </Field>
            <Field label="Phone">
              <input className={inputClass} value={patientForm.phone} onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })} />
            </Field>
            <Field label="Missing">
              <input className={inputClass} value={patientForm.missing} onChange={(e) => setPatientForm({ ...patientForm, missing: e.target.value })} />
            </Field>
          </>
        }
      >
        <div className="space-y-4">
          {/* Search bar */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search patients by name or MRN..."
              className={`${inputClass} max-w-sm`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            {paginatedPatients.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">No patients found.</p>
            ) : (
              paginatedPatients.map((patient) => (
                <RowCard
                  key={patient.id}
                  title={`${patient.name} / ${patient.mrn}`}
                  meta={`${patient.status} / missing: ${patient.missing}`}
                  detail={`${patient.dob || "DOB not provided"} / ${patient.phone || "phone not provided"}`}
                  action={
                    <button
                      type="button"
                      onClick={() => catchUpPatient(patient.mrn)}
                      className={secondaryButton}
                      disabled={Boolean(summaryLoadingMrn)}
                    >
                      {summaryLoadingMrn === patient.mrn ? "Loading..." : "Catch Me Up"}
                    </button>
                  }
                />
              ))
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs text-slate-500">
                Page {currentPage} of {totalPages} ({filteredPatients.length} total)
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
      {patientSummary && <PatientSummaryPanel summary={patientSummary} />}
    </div>
  );
}