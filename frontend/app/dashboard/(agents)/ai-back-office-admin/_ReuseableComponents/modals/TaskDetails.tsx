import { Task } from "../../../../../../utils/ai-back-office-admin/types";
import { Badge } from "../Badge";

export function TaskDetails({ tasks }: { tasks: Task[] }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600">Open tasks:</p>
      {tasks.length === 0 ? (
        <p className="text-sm text-slate-500">No open tasks.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {tasks.map((t) => (
            <li key={t.id} className="py-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{t.title}</span>
                <Badge tone={t.priority === "urgent" ? "red" : t.priority === "high" ? "amber" : "slate"}>
                  {t.priority}
                </Badge>
              </div>
              <p className="text-sm text-slate-600">
                Dept: {t.department} · Owner: {t.owner}
              </p>
              {t.due && <p className="text-xs text-slate-500">Due: {t.due}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}