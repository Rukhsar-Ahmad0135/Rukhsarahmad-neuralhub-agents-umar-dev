import { HitlItem } from "../../../../../../utils/ai-back-office-admin/types";
import { Badge } from "../Badge";

export function HitlDetails({ hitlItems }: { hitlItems: HitlItem[] }) {
  const pending = hitlItems.filter((h) => h.status === "pending");
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600">Pending HITL items:</p>
      {pending.length === 0 ? (
        <p className="text-sm text-slate-500">No pending HITL items.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {pending.map((h) => (
            <li key={h.id} className="py-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{h.title}</span>
                <Badge tone={h.priority === "urgent" ? "red" : "amber"}>{h.priority}</Badge>
              </div>
              <p className="text-sm text-slate-600">Module: {h.module}</p>
              <p className="text-sm text-slate-600">Risk: {h.risk}</p>
              <p className="text-xs text-slate-500">Confidence: {h.confidence}%</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}