import { useState } from "react";
import { Task, Patient, StaffMember } from "../../../../../../utils/ai-back-office-admin/types";
import { ModuleWithForm } from "../ModuleWithForm";
import { Field } from "../Field";
import { RowCard } from "../RowCard";
import { Badge } from "../Badge";
import { inputClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";

const priorityWeights = { urgent: 4, high: 3, medium: 2, low: 1 };

export function TasksContent({
  tasks,
  taskForm,
  setTaskForm,
  onSubmit,
  busyAction,
  updateTaskStatus,
  patients = [],
  staff = [],
}: {
  tasks: Task[];
  taskForm: any;
  setTaskForm: (f: any) => void;
  onSubmit: (e: any) => void;
  busyAction: string;
  updateTaskStatus: (id: string, status: string) => void;
  patients?: Patient[];
  staff?: StaffMember[];
}) {
  const [sortBy, setSortBy] = useState("due");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Sorting logic
  const sortedTasks = [...tasks].sort((a, b) => {
    let valA: any = "";
    let valB: any = "";
    if (sortBy === "due") {
      valA = a.due || "9999-12-31";
      valB = b.due || "9999-12-31";
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    } else if (sortBy === "priority") {
      valA = priorityWeights[a.priority as keyof typeof priorityWeights] || 0;
      valB = priorityWeights[b.priority as keyof typeof priorityWeights] || 0;
      return sortOrder === "asc" ? valA - valB : valB - valA;
    } else if (sortBy === "status") {
      valA = a.status || "";
      valB = b.status || "";
      return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sortedTasks.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedTasks = sortedTasks.slice(startIndex, startIndex + pageSize);

  const getPatientNameForTask = (title: string) => {
    const match = title.match(/MRN-\d+/i);
    if (match) {
      const mrn = match[0];
      const patient = patients.find((p) => p.mrn.toLowerCase() === mrn.toLowerCase());
      return patient ? ` (Patient: ${patient.name})` : ` (${mrn})`;
    }
    return "";
  };

  return (
    <ModuleWithForm
      title="Create Internal Task"
      onSubmit={onSubmit}
      submitDisabled={busyAction === "create-task"}
      submitLabel={busyAction === "create-task" ? "Saving..." : "Save"}
      loading={busyAction === "create-task"}
      form={
        <>
          <Field label="Title">
            <input required className={inputClass} value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          </Field>
          <Field label="Department">
            <input className={inputClass} value={taskForm.department} onChange={(e) => setTaskForm({ ...taskForm, department: e.target.value })} />
          </Field>
          <Field label="Owner">
            <select
              className={inputClass}
              value={taskForm.owner}
              onChange={(e) => setTaskForm({ ...taskForm, owner: e.target.value })}
            >
              <option value="">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.name || ""}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Patient MRN (Optional)">
            <select
              className={inputClass}
              value={taskForm.patient_mrn || ""}
              onChange={(e) => setTaskForm({ ...taskForm, patient_mrn: e.target.value })}
            >
              <option value="">No Patient Linked</option>
              {patients.map((p) => (
                <option key={p.id} value={p.mrn}>
                  {p.name} ({p.mrn})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select className={inputClass} value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
              <option>low</option>
              <option>medium</option>
              <option>high</option>
              <option>urgent</option>
            </select>
          </Field>
          <Field label="Due">
            <input type="datetime-local" className={inputClass} value={taskForm.due} onChange={(e) => setTaskForm({ ...taskForm, due: e.target.value })} />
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
              <option value="due">Due Date</option>
              <option value="priority">Priority</option>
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
          {paginatedTasks.map((task) => (
            <RowCard
              key={task.id}
              title={task.title}
              meta={`${task.department} / Owner: ${task.owner}${getPatientNameForTask(task.title)}`}
              detail={`Due: ${task.due || "Not set"}`}
              action={
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      task.priority === "urgent"
                        ? "red"
                        : task.priority === "high"
                        ? "amber"
                        : "slate"
                    }
                  >
                    {task.priority}
                  </Badge>
                  <Badge
                    tone={
                      task.status === "completed"
                        ? "green"
                        : task.status === "in_progress"
                        ? "amber"
                        : "slate"
                    }
                  >
                    {task.status}
                  </Badge>
                  {task.status !== "completed" && (
                    <button
                      type="button"
                      onClick={() => updateTaskStatus(task.id, "completed")}
                      className={secondaryButton}
                      disabled={busyAction === `task-${task.id}-completed`}
                    >
                      {busyAction === `task-${task.id}-completed` ? "Completing..." : "Done"}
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
              Page {currentPage} of {totalPages} ({tasks.length} total)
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