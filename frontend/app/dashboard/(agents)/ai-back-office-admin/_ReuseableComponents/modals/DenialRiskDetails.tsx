import { BillingInvoice } from "../../../../../../utils/ai-back-office-admin/types";
import { Badge } from "../Badge";
import { money } from "../../../../../../utils/ai-back-office-admin/helpers";

export function DenialRiskDetails({ invoices }: { invoices: BillingInvoice[] }) {
  const highRisk = invoices.filter((inv) => inv.denial_risk >= 60);
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600">Invoices with denial risk ≥ 60%:</p>
      {highRisk.length === 0 ? (
        <p className="text-sm text-slate-500">No high-risk invoices.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {highRisk.map((inv) => (
            <li key={inv.id} className="py-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{inv.id}</span>
                <Badge tone="red">{inv.denial_risk}% risk</Badge>
              </div>
              <p className="text-sm text-slate-600">
                {inv.patient_mrn} · {inv.payer} · {money(inv.amount)}
              </p>
              <p className="text-xs text-slate-500">Status: {inv.status}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}