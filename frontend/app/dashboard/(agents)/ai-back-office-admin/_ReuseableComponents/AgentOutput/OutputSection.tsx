import { ReactNode } from "react";

export function OutputSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="mb-2 text-xs font-semibold uppercase text-slate-500">{title}</h4>
      <div className="space-y-2">{children}</div>
    </div>
  );
}