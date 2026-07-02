import { useState } from "react";
import { BillingInvoice } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { RowCard } from "../RowCard";
import { Badge } from "../Badge";
import { money } from "../../../../../../utils/ai-back-office-admin/helpers";
import { inputClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";
import { LoadingButton } from "../LoadingButton";

export function BillingContent({
  billing,
  onUpdateInvoice,
  busyAction,
}: {
  billing: BillingInvoice[];
  onUpdateInvoice?: (id: string, updates: any) => void;
  busyAction: string;
}) {
  const [sortBy, setSortBy] = useState("due_date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Sorting
  const sortedInvoices = [...billing].sort((a, b) => {
    let valA = "";
    let valB = "";
    if (sortBy === "due_date") {
      valA = a.due_date || "";
      valB = b.due_date || "";
    } else if (sortBy === "denial_risk") {
      const riskA = a.denial_risk || 0;
      const riskB = b.denial_risk || 0;
      return sortOrder === "asc" ? riskA - riskB : riskB - riskA;
    } else if (sortBy === "amount") {
      const amtA = Number(a.amount || 0);
      const amtB = Number(b.amount || 0);
      return sortOrder === "asc" ? amtA - amtB : amtB - amtA;
    }
    return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  const totalPages = Math.max(1, Math.ceil(sortedInvoices.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedInvoices = sortedInvoices.slice(startIndex, startIndex + pageSize);

  return (
    <Panel title="Sales & Billing">
      <div className="space-y-4">
        {/* Controls */}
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
              <option value="due_date">Due Date</option>
              <option value="denial_risk">Denial Risk</option>
              <option value="amount">Amount</option>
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
          {paginatedInvoices.map((invoice) => (
            <RowCard
              key={invoice.id}
              title={`${invoice.id} / ${invoice.patient_mrn}`}
              meta={`${invoice.payer} / ${money(invoice.amount)} / due ${invoice.due_date}`}
              detail={`Status: ${invoice.status}`}
              action={
                <div className="flex flex-col gap-2 items-end">
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        invoice.denial_risk >= 60
                          ? "red"
                          : invoice.denial_risk >= 35
                          ? "amber"
                          : "green"
                      }
                    >
                      {invoice.denial_risk}% denial risk
                    </Badge>
                     {invoice.status !== "paid" && (
                      <LoadingButton
                        loading={busyAction === `update-invoice-${invoice.id}`}
                        onClick={() => onUpdateInvoice?.(invoice.id, { status: "paid" })}
                        className={secondaryButton}
                      >
                        Mark Paid
                      </LoadingButton>
                    )}
                  </div>
                  {/* Slider to adjust denial risk threshold */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 font-semibold">Adjust Risk:</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      disabled={busyAction === `update-invoice-${invoice.id}`}
                      value={invoice.denial_risk}
                      onChange={(e) => onUpdateInvoice?.(invoice.id, { denial_risk: parseInt(e.target.value) })}
                      className="w-24 accent-slate-700 disabled:opacity-50"
                    />
                  </div>
                </div>
              }
            />
          ))}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              Page {currentPage} of {totalPages} ({billing.length} total)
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
    </Panel>
  );
}