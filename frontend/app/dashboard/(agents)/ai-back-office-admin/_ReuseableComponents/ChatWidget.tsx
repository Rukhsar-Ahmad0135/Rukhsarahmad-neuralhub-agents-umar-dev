// components/ChatWidget.tsx
"use client";

import { FormEvent, useState, useRef, useEffect } from "react";
import { api } from "../../../../../lib/ai-back-office-admin/api";
import { AgentExecution } from "../../../../../utils/ai-back-office-admin/types";
import { workflowTypes } from "../../../../../constants/ai-back-office-admin/workflowTypes";
import { inputClass, primaryButton } from "../../../../../styles/ai-back-office-admin/constants";
import { Badge } from "./Badge";
import { RenderValue } from "./RenderValue";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";


type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  execution?: AgentExecution;
  error?: string;
};

export function ChatWidget({ onCommandExecuted }: { onCommandExecuted?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [workflow, setWorkflow] = useState("referral_management");
  const [patientRef, setPatientRef] = useState("");
  const [caseId, setCaseId] = useState("");
  const [targetDept, setTargetDept] = useState("Referrals");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Retry tracking
  const retryCountRef = useRef<Record<string, number>>({});
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Cleanup pending timeouts on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // Core send function with retry logic
  const sendMessageInternal = async (
    messageText: string,
    retryKey?: string
  ) => {
    // Generate a key for this message chain (first attempt or retry)
    const key = retryKey || Date.now().toString();

    // Initialize or increment retry counter
    if (!retryKey) {
      retryCountRef.current[key] = 0;
    } else {
      retryCountRef.current[key] = (retryCountRef.current[key] || 0) + 1;
      // Stop after 3 retries
      if (retryCountRef.current[key] > 3) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "assistant",
            content: "❌ Still experiencing rate limits after multiple retries. Please try again later.",
            timestamp: new Date(),
            error: "Max retries exceeded",
          },
        ]);
        setLoading(false);
        return;
      }
    }

    setLoading(true);

    try {
      const workflowLabel =
        workflowTypes.find((w) => w.value === workflow)?.label || workflow;

      const commandContext = [
        `Workflow: ${workflowLabel}`,
        messageText,
        patientRef ? `Patient/MRN: ${patientRef}` : "",
        caseId ? `Case ID: ${caseId}` : "",
        targetDept ? `Target department: ${targetDept}` : "",
        `Priority: ${priority}`,
      ]
        .filter(Boolean)
        .join("\n");

      const history = messages.slice(-5).map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      const result = await api<AgentExecution>("/agent/execute", {
        method: "POST",
        body: JSON.stringify({
          command: commandContext,
          confirm: true,
          history: history,
        }),
      });

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: result.summary,
        timestamp: new Date(),
        execution: result,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setLoading(false);
      if (result.executed) {
        onCommandExecuted?.();
      }
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Agent request failed";

      // Check for rate limit (429) or quota errors
      if (
        errorMsg.includes("429") ||
        errorMsg.includes("quota") ||
        errorMsg.includes("rate limit")
      ) {
        // Try to extract suggested retry delay from error message
        let delay = 30000; // default 30s
        const match = errorMsg.match(/retry in (\d+\.?\d*)\s*s/i);
        if (match) {
          delay = Math.ceil(parseFloat(match[1]) * 1000);
        }

        // Limit delay to reasonable range (min 5s, max 60s)
        delay = Math.min(Math.max(delay, 5000), 60000);

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "assistant",
            content: `⏳ Rate limit exceeded. Retrying in ${Math.round(
              delay / 1000
            )}s... (Attempt ${retryCountRef.current[key] + 1}/3)`,
            timestamp: new Date(),
          },
        ]);

        // Keep loading true during retry
        timeoutRef.current = setTimeout(() => {
          sendMessageInternal(messageText, key);
        }, delay);
        return; // don't set loading false yet
      }

      // Non‑rate‑limit error – show it and stop
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `❌ ${errorMsg}`,
        timestamp: new Date(),
        error: errorMsg,
      };
      setMessages((prev) => [...prev, errorMessage]);
      setLoading(false);
    }
  };

  // Send message handler (called from form submit)
  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;

    const text = inputText.trim();

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputText("");

    // Start the agent call with a unique chain key
    const chainKey = Date.now().toString();
    await sendMessageInternal(text, chainKey);
  };

  const toggleChat = () => setIsOpen(!isOpen);

  // Render a single message bubble (unchanged – no fixes needed here)
  const renderMessage = (msg: Message) => {
    const isUser = msg.role === "user";
    return (
      <div
        key={msg.id}
        className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}
      >
        <div
          className={`max-w-[85%] rounded-lg px-4 py-3 ${isUser
            ? "bg-slate-950 text-white"
            : "bg-white border border-slate-200 text-slate-800"
            }`}
        >
          <div className="text-sm whitespace-pre-wrap break-words">
            {isUser ? (
              msg.content
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  table: ({ node, ...props }) => (
                    <div className="overflow-x-auto my-2">
                      <table className="min-w-full border-collapse border border-slate-300 text-xs" {...props} />
                    </div>
                  ),
                  thead: ({ node, ...props }) => <thead className="bg-slate-100 font-semibold" {...props} />,
                  tbody: ({ node, ...props }) => <tbody className="divide-y divide-slate-200" {...props} />,
                  tr: ({ node, ...props }) => <tr className="hover:bg-slate-50" {...props} />,
                  th: ({ node, ...props }) => <th className="border border-slate-300 px-2 py-1 text-left text-slate-700" {...props} />,
                  td: ({ node, ...props }) => <td className="border border-slate-300 px-2 py-1 text-slate-600" {...props} />,
                  p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc list-inside mb-2 pl-4" {...props} />,
                  ol: ({ node, ...props }) => <ol className="list-decimal list-inside mb-2 pl-4" {...props} />,
                  li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                  strong: ({ node, ...props }) => <strong className="font-semibold text-slate-900" {...props} />,
                  em: ({ node, ...props }) => <em className="italic text-slate-800" {...props} />,
                }}
              >
                {msg.content}
              </ReactMarkdown>
            )}
          </div>
          {msg.execution && (
            <div className="mt-3 border-t border-slate-200 pt-2 text-xs">
              <div className="flex items-center gap-2 mb-2">
                <Badge tone={msg.execution.executed ? "green" : "amber"}>
                  {msg.execution.executed ? "Executed" : "Not Executed"}
                </Badge>
                {msg.execution.needs_confirmation && (
                  <span className="text-amber-600 font-medium">
                    Needs confirmation
                  </span>
                )}
              </div>
              {msg.execution.actions.length > 0 && (
                <div className="mb-1">
                  <span className="font-semibold text-slate-500">Actions:</span>
                  <ul className="list-disc list-inside text-slate-600">
                    {msg.execution.actions.map((a, i) => (
                      <li key={i}>
                        {a.tool} <RenderValue value={a.args} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {msg.execution.results.length > 0 && (
                <div>
                  <span className="font-semibold text-slate-500">Results:</span>
                  <ul className="list-disc list-inside text-slate-600">
                    {msg.execution.results.map((r, i) => (
                      <li key={i}>
                        {r.tool}: {r.status} <RenderValue value={r.result} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          {msg.error && (
            <div className="mt-2 text-red-600 text-xs">{msg.error}</div>
          )}
          <div className="mt-1 text-[10px] text-slate-400 text-right">
            {msg.timestamp.toLocaleTimeString()}
          </div>
        </div>
      </div>
    );
  };

  // JSX for the widget – unchanged from your original (only logic improved)
  return (
    <>
      {/* Floating Button */}
      <button
        onClick={toggleChat}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-white shadow-lg hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
        aria-label="Open AI Assistant"
      >
        {isOpen ? (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        )}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[500px] w-[420px] flex-col rounded-lg border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-slate-50 rounded-t-lg">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">AI Assistant</h3>
              <p className="text-xs text-slate-500">Ask me anything about operations</p>
            </div>
            <button onClick={toggleChat} className="text-slate-400 hover:text-slate-600">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Start a conversation with the AI agent.
              </div>
            ) : (
              messages.map(renderMessage)
            )}
            {loading && (
              <div className="flex justify-start mb-3">
                <div className="max-w-[85%] rounded-lg px-4 py-3 bg-white border border-slate-200 text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="animate-pulse">●</span>
                    <span className="animate-pulse delay-75">●</span>
                    <span className="animate-pulse delay-150">●</span>
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-slate-200 p-3 bg-white rounded-b-lg">
            <form onSubmit={sendMessage} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  className={`${inputClass} flex-1`}
                  placeholder="Type your command..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="submit"
                  className={primaryButton}
                  disabled={loading || !inputText.trim()}
                >
                  {loading ? "..." : "Send"}
                </button>
              </div>
              {/* Advanced options (collapsible) */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  {showAdvanced ? "Hide options" : "Show options"}
                </button>
                {showAdvanced && (
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block text-slate-600">Workflow</label>
                      <select
                        className={`${inputClass} h-8 text-xs`}
                        value={workflow}
                        onChange={(e) => setWorkflow(e.target.value)}
                      >
                        {workflowTypes.map((w) => (
                          <option key={w.value} value={w.value}>{w.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600">Priority</label>
                      <select
                        className={`${inputClass} h-8 text-xs`}
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as any)}
                      >
                        <option>low</option><option>medium</option>
                        <option>high</option><option>urgent</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600">Patient/MRN</label>
                      <input
                        className={`${inputClass} h-8 text-xs`}
                        value={patientRef}
                        onChange={(e) => setPatientRef(e.target.value)}
                        placeholder="e.g. MRN-123"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600">Case ID</label>
                      <input
                        className={`${inputClass} h-8 text-xs`}
                        value={caseId}
                        onChange={(e) => setCaseId(e.target.value)}
                        placeholder="e.g. CASE-001"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-slate-600">Target Dept</label>
                      <input
                        className={`${inputClass} h-8 text-xs`}
                        value={targetDept}
                        onChange={(e) => setTargetDept(e.target.value)}
                        placeholder="e.g. Referrals"
                      />
                    </div>
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}