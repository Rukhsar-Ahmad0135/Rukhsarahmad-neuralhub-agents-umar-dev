import { formatValue, prettifyKey } from "../../../../../utils/ai-back-office-admin/helpers";

export function RenderValue({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-slate-800">None</span>;
    return (
      <div className={`${depth === 0 ? "mt-1" : "mt-1 ml-3"} space-y-1`}>
        {value.map((item, index) => (
          <div key={index} className="rounded border border-slate-200 bg-white px-2 py-1 text-xs leading-5">
            {item && typeof item === "object" ? (
              <RenderValue value={item} depth={depth + 1} />
            ) : (
              <span className="text-slate-800">{formatValue(item)}</span>
            )}
          </div>
        ))}
      </div>
    );
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return <span className="text-slate-800">None</span>;
    return (
      <div className={`${depth === 0 ? "mt-1" : "mt-1 ml-3"} rounded border border-slate-200 bg-slate-50 p-2`}>
        {entries.map(([nestedKey, nestedValue]) => (
          <div key={nestedKey} className="py-0.5 text-xs leading-5">
            <span className="font-semibold text-slate-500">{prettifyKey(nestedKey)}: </span>
            {nestedValue && typeof nestedValue === "object" ? (
              <RenderValue value={nestedValue} depth={depth + 1} />
            ) : (
              <span className="text-slate-800">{formatValue(nestedValue)}</span>
            )}
          </div>
        ))}
      </div>
    );
  }
  return <span className="text-slate-800">{formatValue(value)}</span>;
}