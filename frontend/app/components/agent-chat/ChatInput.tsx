import React from "react";

interface ChatInputProps {
  inputMessage: string;
  setInputMessage: (msg: string) => void;
  handleSendMessage: () => void;
  placeholder?: string;
  disabled?: boolean;
}

export function ChatInput({ 
  inputMessage, 
  setInputMessage, 
  handleSendMessage,
  placeholder = "Ask a question about the documents...",
  disabled = false
}: ChatInputProps) {
  return (
    <div className="border-t border-[var(--border-soft)] bg-white/90 backdrop-blur-md px-3 py-2 md:px-4 md:py-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] md:pb-3 shadow-[0_-4px_20px_rgba(0,0,0,0.02)]">
      <div className="mx-auto max-w-4xl">
        <div className="relative flex items-end gap-2 md:gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] p-1 transition-all focus-within:border-[var(--primary)] focus-within:bg-white focus-within:shadow-md">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={placeholder}
            className="max-h-28 min-h-[36px] w-full resize-none bg-transparent px-3 py-1.5 text-sm md:text-base text-[var(--on-surface)] placeholder-[var(--on-surface-muted)] focus:outline-none"
            rows={1}
            disabled={disabled}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim()}
            className="shrink-0 mb-0.5 mr-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)] text-white shadow-sm transition-all hover:bg-[var(--primary-dark)] hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed"
          >
            <svg className="h-3.5 w-3.5 ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="mt-1 text-center text-[10px] text-[var(--on-surface-muted)]">
          AI can make mistakes. Always verify clinical information with the original documents.
        </p>
      </div>
    </div>
  );
}
