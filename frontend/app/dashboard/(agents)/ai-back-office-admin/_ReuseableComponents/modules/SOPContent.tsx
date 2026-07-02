import { SopDoc } from "../../../../../../utils/ai-back-office-admin/types";
import { Panel } from "../Panel";
import { Badge } from "../Badge";

export function SOPContent({ sopDocs }: { sopDocs: SopDoc[] }) {
  return (
    <Panel title="SOP Handbook">
      <div className="grid gap-3 lg:grid-cols-2">
        {sopDocs.map((doc) => (
          <div key={doc.id} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-950">{doc.title}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {doc.category} / {doc.owner}
                </p>
              </div>
              <Badge tone="green">{doc.status}</Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-700">{doc.summary}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}