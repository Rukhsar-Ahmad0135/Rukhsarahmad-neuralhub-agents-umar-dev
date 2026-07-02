import { Referral } from "../../../../../../utils/ai-back-office-admin/types";

export function ReferralDetails({ referrals }: { referrals: Referral[] }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600">Pending referrals:</p>
      {referrals.length === 0 ? (
        <p className="text-sm text-slate-500">No pending referrals.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {referrals.map((r) => (
            <li key={r.id} className="py-2">
              <div className="flex justify-between">
                <span className="font-medium">{r.specialty}</span>
                <span className="text-xs text-slate-500">MRN: {r.patient_mrn}</span>
              </div>
              <p className="text-sm text-slate-600">{r.reason}</p>
              {r.missing && r.missing !== "none" && (
                <p className="text-xs text-amber-600">Missing: {r.missing}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}