import { useState } from "react";
import { HitlItem } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { Badge } from "../Badge";
import { secondaryButton, inputClass } from "../../../../../../styles/ai-back-office-admin/constants";
import { LoadingButton } from "../LoadingButton";

const priorityWeights = { urgent: 4, high: 3, medium: 2, low: 1 };

export function HITLContent({
  hitlItems,
  actOnHitl,
  busyAction,
}: {
  hitlItems: HitlItem[];
  actOnHitl: (id: string, action: "approve" | "reject" | "escalate", note: string) => void;
  busyAction: string;
}) {
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Sorting
  const sortedItems = [...hitlItems].sort((a, b) => {
    if (sortBy === "priority") {
      const weightA = priorityWeights[(a.priority || "medium") as keyof typeof priorityWeights] || 0;
      const weightB = priorityWeights[(b.priority || "medium") as keyof typeof priorityWeights] || 0;
      if (weightA !== weightB) {
        return sortOrder === "asc" ? weightA - weightB : weightB - weightA;
      }
      // fallback to date descending (latest first)
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    } else if (sortBy === "confidence") {
      const confA = a.confidence || 0;
      const confB = b.confidence || 0;
      if (confA !== confB) {
        return sortOrder === "asc" ? confA - confB : confB - confA;
      }
      // fallback to date descending (latest first)
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    } else if (sortBy === "created_at") {
      const dateA = a.created_at || "";
      const dateB = b.created_at || "";
      return sortOrder === "asc" ? String(dateA).localeCompare(String(dateB)) : String(dateB).localeCompare(String(dateA));
    }
    return 0;
  });

  return (
    <Panel title="Human Review Queue">
      <div className="space-y-4">
        {/* Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Sort By:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={`${inputClass} w-36 h-8 text-xs py-1`}
            >
              <option value="priority">Urgency (Priority)</option>
              <option value="confidence">Confidence Score</option>
              <option value="created_at">Created Date</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              className={`${inputClass} w-24 h-8 text-xs py-1`}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {sortedItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No items in the review queue.</p>
          ) : (
            sortedItems.map((item) => (
              <div key={item.id} className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-950">{item.title}</h3>
                      <Badge
                        tone={
                          item.status === "pending"
                            ? "amber"
                            : item.status === "approved"
                              ? "green"
                              : "slate"
                        }
                      >
                        {item.status}
                      </Badge>
                      <Badge
                        tone={
                          item.priority === "urgent"
                            ? "red"
                            : item.priority === "high"
                              ? "amber"
                              : "slate"
                        }
                      >
                        {item.priority}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.module} {item.patient_mrn ? `/ ${item.patient_mrn}` : ""} / confidence {item.confidence}%
                    </p>
                  </div>
                  {item.status === "pending" && (
                    <div className="flex flex-col gap-2 items-end">
                      <div className="flex flex-wrap gap-2">
                        <LoadingButton
                          loading={busyAction === `hitl-${item.id}-approve`}
                          disabled={busyAction.startsWith(`hitl-${item.id}-`)}
                          onClick={() => actOnHitl(item.id, "approve", itemNotes[item.id] || "")}
                          className={secondaryButton}
                        >
                          Approve
                        </LoadingButton>
                        <LoadingButton
                          loading={busyAction === `hitl-${item.id}-reject`}
                          disabled={busyAction.startsWith(`hitl-${item.id}-`)}
                          onClick={() => actOnHitl(item.id, "reject", itemNotes[item.id] || "")}
                          className={secondaryButton}
                        >
                          Reject
                        </LoadingButton>
                        <LoadingButton
                          loading={busyAction === `hitl-${item.id}-escalate`}
                          disabled={busyAction.startsWith(`hitl-${item.id}-`)}
                          onClick={() => actOnHitl(item.id, "escalate", itemNotes[item.id] || "")}
                          className={secondaryButton}
                        >
                          Escalate
                        </LoadingButton>
                      </div>
                      <input
                        type="text"
                        placeholder="Action note (optional)..."
                        disabled={busyAction.startsWith(`hitl-${item.id}-`)}
                        className={`${inputClass} w-60 h-8 text-xs disabled:opacity-50`}
                        value={itemNotes[item.id] || ""}
                        onChange={(e) => setItemNotes({ ...itemNotes, [item.id]: e.target.value })}
                      />
                    </div>
                  )}
                </div>
                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  <div className="rounded-md bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                    <span className="font-semibold text-slate-900">Recommendation: </span>
                    {item.recommendation}
                  </div>
                  <div className="rounded-md bg-red-50 p-3 text-sm leading-6 text-red-800">
                    <span className="font-semibold">Risk: </span>
                    {item.risk}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Panel>
  );
}
