import { useState } from "react";
import { Referral, Patient } from "../../../../../../utils/ai-back-office-admin/types";
import { ModuleWithForm } from "../ModuleWithForm";
import { Field } from "../Field";
import { RowCard } from "../RowCard";
import { Badge } from "../Badge";
import { inputClass, areaClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";

export function ReferralsContent({
  referrals,
  referralForm,
  setReferralForm,
  onSubmit,
  busyAction,
  updateReferralStatus,
  patients = [],
}: {
  referrals: Referral[];
  referralForm: any;
  setReferralForm: (f: any) => void;
  onSubmit: (e: any) => void;
  busyAction: string;
  updateReferralStatus: (id: string, status: string) => void;
  patients?: Patient[];
}) {
  const [sortBy, setSortBy] = useState("specialty");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Sorting logic
  const sortedReferrals = [...referrals].sort((a, b) => {
    let valA = "";
    let valB = "";
    if (sortBy === "specialty") {
      valA = a.specialty || "";
      valB = b.specialty || "";
    } else if (sortBy === "status") {
      valA = a.status || "";
      valB = b.status || "";
    } else if (sortBy === "patient") {
      valA = patients.find((p) => p.mrn === a.patient_mrn)?.name || a.patient_mrn || "";
      valB = patients.find((p) => p.mrn === b.patient_mrn)?.name || b.patient_mrn || "";
    }
    return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  const totalPages = Math.max(1, Math.ceil(sortedReferrals.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedReferrals = sortedReferrals.slice(startIndex, startIndex + pageSize);

  const getPatientDisplay = (mrn: string) => {
    const patient = patients.find((p) => p.mrn === mrn);
    return patient ? `${patient.name} (${mrn})` : mrn;
  };

  return (
    <ModuleWithForm
      title="Create Referral"
      onSubmit={onSubmit}
      submitDisabled={busyAction === "create-referral"}
      submitLabel={busyAction === "create-referral" ? "Saving..." : "Save"}
      loading={busyAction === "create-referral"}
      form={
        <>
          <Field label="Patient MRN">
            <select
              required
              className={inputClass}
              value={referralForm.patient_mrn}
              onChange={(e) => setReferralForm({ ...referralForm, patient_mrn: e.target.value })}
            >
              <option value="">Select Patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.mrn}>
                  {p.name} ({p.mrn})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Specialty">
            <input required className={inputClass} value={referralForm.specialty} onChange={(e) => setReferralForm({ ...referralForm, specialty: e.target.value })} />
          </Field>
          <Field label="Reason">
            <textarea required className={areaClass} value={referralForm.reason} onChange={(e) => setReferralForm({ ...referralForm, reason: e.target.value })} />
          </Field>
          <Field label="Missing">
            <input className={inputClass} value={referralForm.missing} onChange={(e) => setReferralForm({ ...referralForm, missing: e.target.value })} />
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
              <option value="specialty">Specialty</option>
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
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          {paginatedReferrals.map((ref) => (
            <RowCard
              key={ref.id}
              title={`${ref.id} / ${ref.specialty}`}
              meta={getPatientDisplay(ref.patient_mrn)}
              detail={`${ref.reason} / missing: ${ref.missing}`}
              action={
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      ref.status === "completed"
                        ? "green"
                        : ref.status === "pending"
                        ? "amber"
                        : "slate"
                    }
                  >
                    {ref.status}
                  </Badge>
                  {ref.status !== "completed" && (
                    <button
                      type="button"
                      onClick={() => updateReferralStatus(ref.id, "completed")}
                      className={secondaryButton}
                      disabled={busyAction === `referral-${ref.id}-completed`}
                    >
                      {busyAction === `referral-${ref.id}-completed` ? "Completing..." : "Complete"}
                    </button>
                  )}
                </div>
              }
            />
          ))}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              Page {currentPage} of {totalPages} ({referrals.length} total)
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