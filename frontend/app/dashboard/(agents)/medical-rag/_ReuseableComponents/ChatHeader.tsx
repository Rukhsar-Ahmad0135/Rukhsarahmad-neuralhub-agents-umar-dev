import React from "react";
import { UserButton } from "@clerk/nextjs";

interface ChatHeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export function ChatHeader({ sidebarOpen, setSidebarOpen }: ChatHeaderProps) {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-4 border-b border-[var(--border-soft)] bg-white/90 px-6 py-4 backdrop-blur-md">
      <button
        type="button"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label={sidebarOpen ? "Hide documents" : "Show documents"}
        className="shrink-0 rounded-xl border border-[var(--border-soft)] bg-white p-2 text-[var(--on-surface-muted)] shadow-sm transition-all hover:bg-[var(--neutral)] hover:text-[var(--primary)]"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
        </svg>
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-bold tracking-tight text-[var(--primary)] md:text-xl">
          Medical RAG Agent
        </h1>
        <p className="hidden text-xs text-[var(--on-surface-muted)] sm:block">Ask questions about your uploaded patient records</p>
      </div>
      <div className="shrink-0"><UserButton appearance={{ elements: { avatarBox: "h-9 w-9 border border-[var(--border-soft)] shadow-sm" } }} /></div>
    </div>
  );
}
