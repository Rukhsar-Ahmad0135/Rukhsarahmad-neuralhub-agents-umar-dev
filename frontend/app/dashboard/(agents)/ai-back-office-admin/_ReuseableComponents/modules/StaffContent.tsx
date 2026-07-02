import { useState } from "react";
import { StaffMember } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { DataTable } from "../DataTable";
import { Badge } from "../Badge";
import { inputClass, secondaryButton } from "../../../../../../styles/ai-back-office-admin/constants";
import { Field } from "../Field";
import { LoadingButton } from "../LoadingButton";

export function StaffContent({
  staff,
  onAddStaff,
  onUpdateStaff,
  busyAction,
}: {
  staff: StaffMember[];
  onAddStaff?: (member: any) => void;
  onUpdateStaff?: (id: string, updates: any) => void;
  busyAction: string;
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    role: "Doctor",
    department: "Cardiology",
    status: "available",
    shift: "09:00-17:00",
  });

  const [deptFilter, setDeptFilter] = useState("All");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const getEmail = (name: string) => {
    return `${name.toLowerCase().replace(/\s+/g, ".").replace("dr.", "")}@medicalops.ai`;
  };

  const getPager = (id: string) => {
    const digits = id.replace(/\D/g, "");
    const ext = digits ? `40${digits}` : `40${id.charCodeAt(id.length - 1) % 9}`;
    return `Pager #${ext}`;
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAddStaff?.(addForm);
    setAddForm({
      name: "",
      role: "Doctor",
      department: "Cardiology",
      status: "available",
      shift: "09:00-17:00",
    });
    setShowAddForm(false);
  };

  // Get departments for filtering
  const departments = Array.from(new Set(staff.map((s) => s.department).filter(Boolean)));

  // Filter & Sort
  const filteredStaff = staff.filter(
    (member) =>
      deptFilter === "All" ||
      (member.department || "").toLowerCase() === deptFilter.toLowerCase()
  );

  const sortedStaff = [...filteredStaff].sort((a, b) => {
    const valA = sortBy === "name" ? a.name || "" : a.status || "";
    const valB = sortBy === "name" ? b.name || "" : b.status || "";
    return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  return (
    <Panel title="Doctors / Staff Roster">
      <div className="space-y-4">
        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs">
            {/* Filter */}
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-500 whitespace-nowrap">Department:</span>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className={`${inputClass} w-32 py-1 h-8`}
              >
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d || ""}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-500 whitespace-nowrap">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className={`${inputClass} w-28 py-1 h-8`}
              >
                <option value="name">Name</option>
                <option value="status">Status</option>
              </select>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as any)}
                className={`${inputClass} w-24 py-1 h-8`}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {showAddForm ? "Cancel" : "Add Staff Member"}
          </button>
        </div>

        {/* Add Roster Form */}
        {showAddForm && (
          <form onSubmit={handleAddSubmit} className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-800">Add Staff Member</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Name">
                <input
                  required
                  placeholder="e.g. Dr. Jane Doe"
                  className={inputClass}
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                />
              </Field>
              <Field label="Role">
                <input
                  required
                  placeholder="e.g. Cardiologist"
                  className={inputClass}
                  value={addForm.role}
                  onChange={(e) => setAddForm({ ...addForm, role: e.target.value })}
                />
              </Field>
              <Field label="Department">
                <input
                  required
                  placeholder="e.g. Cardiology"
                  className={inputClass}
                  value={addForm.department}
                  onChange={(e) => setAddForm({ ...addForm, department: e.target.value })}
                />
              </Field>
              <Field label="Shift">
                <input
                  required
                  placeholder="e.g. 09:00-17:00"
                  className={inputClass}
                  value={addForm.shift}
                  onChange={(e) => setAddForm({ ...addForm, shift: e.target.value })}
                />
              </Field>
              <Field label="Status">
                <select
                  className={inputClass}
                  value={addForm.status}
                  onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}
                >
                  <option value="available">available</option>
                  <option value="busy">busy</option>
                  <option value="offline">offline</option>
                </select>
              </Field>
            </div>
             <LoadingButton
              type="submit"
              loading={busyAction === "add-staff"}
              className="mt-3 rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Add Member
            </LoadingButton>
          </form>
        )}

        <DataTable
          headers={["Name", "Role", "Department", "Direct Email", "Pager", "Shift", "Status"]}
          rows={sortedStaff.map((member) => [
            <span className="font-semibold text-slate-900">{member.name}</span>,
            member.role,
            member.department,
            <span className="text-slate-500 font-mono text-xs">{getEmail(member.name || "")}</span>,
            <span className="text-slate-600 font-medium">{getPager(member.id)}</span>,
            <input
              type="text"
              defaultValue={member.shift || "09:00-17:00"}
              disabled={busyAction === `update-staff-${member.id}`}
              onBlur={(e) => onUpdateStaff?.(member.id, { shift: e.target.value })}
              className="w-28 rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-500 font-mono disabled:opacity-50"
            />,
            <select
              value={member.status || "available"}
              disabled={busyAction === `update-staff-${member.id}`}
              onChange={(e) => onUpdateStaff?.(member.id, { status: e.target.value })}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-slate-500 disabled:opacity-50"
            >
              <option value="available">available</option>
              <option value="busy">busy</option>
              <option value="offline">offline</option>
            </select>,
          ])}
        />
      </div>
    </Panel>
  );
}