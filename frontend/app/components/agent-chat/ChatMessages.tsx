import React, { RefObject } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { AiBubbleWrapper } from "./AiBubbleWrapper";
import { ThinkingDots } from "./ThinkingDots";
import { Bot } from "lucide-react";
import { markdownComponents } from "../../dashboard/(agents)/medical-rag/_ReuseableComponents/markdownConfig";

// Accept both medical-rag (sender) and medical-jargon (role) message formats
export interface UnifiedMessage {
  id?: string;
  role?: "user" | "assistant";
  sender?: "user" | "assistant";
  content: string;
}

interface ChatMessagesProps {
  messages: UnifiedMessage[];
  setInputMessage: (msg: string) => void;
  messagesEndRef: RefObject<HTMLDivElement | null>;
  streamingResponse?: string;
  isThinking?: boolean;
  isStreaming?: boolean;
  agentIcon?: React.ReactNode;
  emptyTitle?: string;
  emptySubtitle?: string;
  exampleQueries?: string[];
}

export function ChatMessages({
  messages,
  setInputMessage,
  messagesEndRef,
  streamingResponse = "",
  isThinking = false,
  isStreaming = false,
  agentIcon = <Bot className="h-4 w-4" />,
  emptyTitle = "How can I help you today?",
  emptySubtitle = "Ask me a medical question.",
  exampleQueries = []
}: ChatMessagesProps) {
  return (
    <div className="flex-1 space-y-6 overflow-y-auto p-4 md:p-8">
      {messages.length === 0 ? (
        <div className="flex h-full items-center justify-center">
          <div className="max-w-md w-full rounded-3xl border border-[var(--border-soft)] bg-white px-8 py-12 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--primary)]/10 mb-6">
              <span className="text-4xl text-[var(--primary)]">✦</span>
            </div>
            <h3 className="text-xl font-bold text-[var(--on-surface)] mb-2">{emptyTitle}</h3>
            <p className="text-sm text-[var(--on-surface-muted)] mb-8">{emptySubtitle}</p>

            {exampleQueries.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {exampleQueries.map((query, i) => (
                  <button
                    key={i}
                    onClick={() => setInputMessage(query)}
                    className="rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] px-4 py-2 text-xs font-medium text-[var(--on-surface-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all text-left"
                  >
                    "{query}"
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-8">
          {messages.map((message, i) => {
            const isUser = message.sender === "user" || message.role === "user";
            return (
              <div key={message.id || i} className={`flex items-end gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
                {!isUser && (
                  <AiBubbleWrapper agentIcon={agentIcon}>
                    {message.content === "Thinking..." ? (
                      <ThinkingDots />
                    ) : (
                      <div className="prose prose-sm max-w-none text-[var(--on-surface)]">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </AiBubbleWrapper>
                )}

                {isUser && (
                  <div className="flex max-w-[85%] md:max-w-[75%] items-end gap-3">
                    <div className="rounded-3xl rounded-br-xl bg-[var(--primary)] px-5 py-4 text-sm md:text-base text-white shadow-md">
                      <p className="leading-relaxed">{message.content}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Handle Jargon Translator Streaming State */}
          {(isThinking || isStreaming) && (
            <div className="flex items-end gap-3 justify-start">
              <AiBubbleWrapper agentIcon={agentIcon}>
                {isThinking ? (
                  <ThinkingDots />
                ) : (
                  <div className="prose prose-sm max-w-none text-[var(--on-surface)]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {streamingResponse}
                    </ReactMarkdown>
                  </div>
                )}
              </AiBubbleWrapper>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  );
}
