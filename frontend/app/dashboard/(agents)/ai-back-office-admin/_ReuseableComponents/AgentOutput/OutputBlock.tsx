import { Badge } from "../Badge";
import { RenderValue } from "../RenderValue";

export function OutputBlock({ title, status, record }: { title: string; status?: string; record?: unknown }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs font-semibold text-slate-900">{title}</span>
        {status && <Badge tone={status === "success" ? "green" : "red"}>{status}</Badge>}
      </div>
      <div className="mt-3">
        <RenderValue value={record} />
      </div>
    </div>
  );
}