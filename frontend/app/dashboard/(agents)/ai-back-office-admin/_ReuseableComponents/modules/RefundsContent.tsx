import { useState } from "react";
import { RefundRequest } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { RowCard } from "../RowCard";
import { money } from "../../../../../../utils/ai-back-office-admin/helpers";
import { inputClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";
import { Badge } from "../Badge";
import { LoadingButton } from "../LoadingButton";

export function RefundsContent({
  refunds,
  onUpdateRefund,
  busyAction,
}: {
  refunds: RefundRequest[];
  onUpdateRefund?: (id: string, updates: any) => void;
  busyAction: string;
}) {
  const [sortBy, setSortBy] = useState("amount");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Sorting
  const sortedRefunds = [...refunds].sort((a, b) => {
    let valA = "";
    let valB = "";
    if (sortBy === "status") {
      valA = a.status || "";
      valB = b.status || "";
    } else if (sortBy === "amount") {
      const amtA = Number(a.amount || 0);
      const amtB = Number(b.amount || 0);
      return sortOrder === "asc" ? amtA - amtB : amtB - amtA;
    }
    return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  const totalPages = Math.max(1, Math.ceil(sortedRefunds.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRefunds = sortedRefunds.slice(startIndex, startIndex + pageSize);

  return (
    <Panel title="Refund Requests">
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
              <option value="amount">Amount</option>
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

        <div className="space-y-2">
          {paginatedRefunds.map((refund) => (
            <RowCard
              key={refund.id}
              title={`${refund.id} / ${money(refund.amount)}`}
              meta={`${refund.patient_mrn} / ${refund.owner} / ${refund.status}`}
              detail={refund.reason}
              action={
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      refund.status === "approved"
                        ? "green"
                        : refund.status === "rejected"
                        ? "red"
                        : "amber"
                    }
                  >
                    {refund.status}
                  </Badge>
                  {refund.status === "review" && (
                    <>
                      <LoadingButton
                        loading={busyAction === `update-refund-${refund.id}`}
                        onClick={() => onUpdateRefund?.(refund.id, { status: "approved" })}
                        className={secondaryButton}
                      >
                        Approve
                      </LoadingButton>
                      <LoadingButton
                        loading={busyAction === `update-refund-${refund.id}`}
                        onClick={() => onUpdateRefund?.(refund.id, { status: "rejected" })}
                        className="text-xs text-red-600 hover:text-red-800 font-semibold disabled:opacity-50"
                      >
                        Reject
                      </LoadingButton>
                    </>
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
              Page {currentPage} of {totalPages} ({refunds.length} total)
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