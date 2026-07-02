import React from "react";
import type { Components } from "react-markdown";
import { ContextDoc } from "./types";

export const markdownComponents: Components = {
  h1: ({ children }) => <h1 className="mb-3 mt-5 text-xl font-bold text-[var(--primary)]">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-2 mt-4 text-lg font-semibold text-[var(--primary)]">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-1 mt-3 text-base font-semibold text-[var(--on-surface)]">{children}</h3>,
  p: ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5">{children}</ol>,
  code({ className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || "");
    const isInline = !match && !String(children).includes("\n");
    if (!isInline && match) {
      return (
        <pre className="my-3 overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] px-4 py-3 text-xs text-[var(--on-surface)]">
          <code className="font-mono" {...props}>{String(children).replace(/\n$/, "")}</code>
        </pre>
      );
    }
    return (
      <code className="rounded-md bg-[var(--neutral)] px-1.5 py-0.5 text-xs font-medium text-[var(--primary)]" {...props}>
        {children}
      </code>
    );
  },
};

export function ContextItem({ doc, index }: { doc: ContextDoc; index: number }) {
  const [expanded, setExpanded] = React.useState(false);
  const filename = doc.metadata?.source?.split(/[\\/]/).pop() ?? "Unknown source";
  const page = doc.metadata?.loc?.pageNumber ?? doc.metadata?.loc?.lines?.from ?? null;
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)]/50 transition-all hover:bg-[var(--neutral)]">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--primary)] shadow-sm">
            #{index + 1}
          </span>
          <span className="truncate text-xs font-medium text-[var(--on-surface)]">{filename}</span>
          {page && <span className="shrink-0 text-[10px] text-[var(--on-surface-muted)]">· p.{page}</span>}
        </span>
        <span className="ml-2 text-[10px] text-[var(--on-surface-muted)] transition-transform duration-200" style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }}>
          ▼
        </span>
      </button>
      {expanded && (
        <div className="border-t border-[var(--border-soft)] bg-white/50 px-3 py-3">
          <p className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[var(--on-surface-muted)]">
            {doc.pageContent}
          </p>
        </div>
      )}
    </div>
  );
}
