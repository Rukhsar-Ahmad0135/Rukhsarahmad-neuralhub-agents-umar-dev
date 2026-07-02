import { useState } from "react";
import { AuditItem } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { Badge } from "../Badge";
import { inputClass } from "../../../../../../styles/ai-back-office-admin/constants";

export function AuditContent({ auditLog }: { auditLog: AuditItem[] }) {
  const [sortBy, setSortBy] = useState("time");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Sorting logic
  const sortedLog = [...auditLog].sort((a, b) => {
    let valA = "";
    let valB = "";
    if (sortBy === "time") {
      valA = a.time || "";
      valB = b.time || "";
    } else if (sortBy === "event_type") {
      valA = a.event_type || "";
      valB = b.event_type || "";
    } else if (sortBy === "actor") {
      valA = a.actor || "";
      valB = b.actor || "";
    }
    return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  const totalPages = Math.max(1, Math.ceil(sortedLog.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedLog = sortedLog.slice(startIndex, startIndex + pageSize);

  return (
    <Panel title="Audit Log">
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
              <option value="time">Time</option>
              <option value="event_type">Event Type</option>
              <option value="actor">Actor</option>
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

        <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Entity</th>
                <th className="px-3 py-2">Event</th>
                <th className="px-3 py-2">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {paginatedLog.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-500">
                    No log entries found.
                  </td>
                </tr>
              ) : (
                paginatedLog.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs text-slate-500">{item.time}</td>
                    <td className="px-3 py-2">
                      <Badge
                        tone={
                          item.event_type === "hitl"
                            ? "amber"
                            : item.event_type === "settings"
                            ? "blue"
                            : item.event_type === "system"
                            ? "slate"
                            : "green"
                        }
                      >
                        {item.event_type}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-900">{item.actor}</td>
                    <td className="px-3 py-2 font-mono text-xs text-slate-600">{item.entity_id || "-"}</td>
                    <td className="px-3 py-2 text-slate-700">{item.event}</td>
                    <td className="px-3 py-2">
                      {item.confidence !== null && item.confidence !== undefined ? (
                        <span className="font-semibold text-slate-950">{item.confidence}%</span>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              Page {currentPage} of {totalPages} ({auditLog.length} total)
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