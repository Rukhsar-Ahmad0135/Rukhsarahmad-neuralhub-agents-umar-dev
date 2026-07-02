import { BillingInvoice } from "../../../../../../utils/ai-back-office-admin/types";
import { money } from "../../../../../../utils/ai-back-office-admin/helpers";

export function RevenueDetails({ invoices }: { invoices: BillingInvoice[] }) {
  const total = invoices.reduce((sum, inv) => sum + Number(inv.amount), 0);
  const paid = invoices.filter((inv) => inv.status === "paid" || inv.status === "approved");
  const paidTotal = paid.reduce((sum, inv) => sum + Number(inv.amount), 0);
  const pending = invoices.filter((inv) => inv.status === "pending_docs" || inv.status === "ready_submit");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-center">
          <div className="text-2xl font-bold text-emerald-700">{money(paidTotal)}</div>
          <div className="text-xs text-emerald-600">Collected</div>
        </div>
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-center">
          <div className="text-2xl font-bold text-amber-700">{money(total - paidTotal)}</div>
          <div className="text-xs text-amber-600">Pending</div>
        </div>
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-center">
          <div className="text-2xl font-bold text-slate-900">{invoices.length}</div>
          <div className="text-xs text-slate-500">Total Invoices</div>
        </div>
      </div>
      {pending.length > 0 && (
        <div>
          <p className="text-sm font-medium text-slate-700">Pending invoices:</p>
          <ul className="mt-1 text-sm text-slate-600">
            {pending.map((inv) => (
              <li key={inv.id}>• {inv.id} – {inv.patient_mrn} ({money(inv.amount)})</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}