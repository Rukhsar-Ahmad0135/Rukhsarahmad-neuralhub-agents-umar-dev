import React from "react";

interface AiBubbleWrapperProps {
  children: React.ReactNode;
  agentIcon: React.ReactNode;
  flagged?: boolean;
}

export function AiBubbleWrapper({ children, agentIcon, flagged = false }: AiBubbleWrapperProps) {
  return (
    <div className="flex items-end gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
        {agentIcon}
      </div>
      <div
        className={`rounded-3xl rounded-bl-sm border px-5 py-4 text-sm text-[var(--on-surface)] shadow-sm transition-colors duration-200 bg-white ${
          flagged ? "border-amber-300 bg-amber-50" : "border-[var(--border-soft)]"
        }`}
        style={{ maxWidth: "min(82%, 780px)" }}
      >
        {children}
      </div>
    </div>
  );
}
