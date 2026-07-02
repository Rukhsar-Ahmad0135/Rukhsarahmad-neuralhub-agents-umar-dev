"use client";

import React, { useState, useEffect, useRef } from "react";
import { UserButton } from "@clerk/nextjs";
import { ChatMessage, ChatMetrics } from "../../../components/agent-chat/types";
import { ChatMessages } from "../../../components/agent-chat/ChatMessages";
import { ChatInput } from "../../../components/agent-chat/ChatInput";
import {
  Stethoscope,
  User,
  FileText,
  Settings2,
  ShieldCheck,
  Bot,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

interface AgentInfo {
  display_name: string;
  description: string;
  risk_level: string;
  streaming: boolean;
  prompt_version: string;
}

const EXAMPLE_QUERIES = [
  "What does 'idiopathic acute urticaria' mean?",
  "Explain 'myocardial infarction' simply.",
  "What is 'hypertensive nephropathy'?",
  "Translate 'bilateral pneumonia with consolidation'.",
];

export default function MedicalJargonTranslatorPage() {
  const [role, setRole] = useState<"patient" | "doctor">("patient");
  const [agentInfo, setAgentInfo] = useState<AgentInfo | null>(null);
  const [documentContext, setDocumentContext] = useState("");

  const [conversation, setConversation] = useState<ChatMessage[]>([]);
  const [streamingResponse, setStreamingResponse] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isFlagged, setIsFlagged] = useState(false);
  const [statusText, setStatusText] = useState("Online");
  const [metrics, setMetrics] = useState<ChatMetrics | null>(null);
  const [inputMessage, setInputMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, streamingResponse]);

  // Fetch Agent Info
  useEffect(() => {
    fetch(`${API_BASE}/api/v1/agents/medical-jargon-translator/info`, {
      headers: { "X-Role": role },
    })
      .then((res) => res.json())
      .then((data) => { if (!data.error) setAgentInfo(data); })
      .catch(console.error);
  }, [role]);

  const handleSubmit = async (userText: string) => {
    const newMessage: ChatMessage = { role: "user", content: userText };
    setConversation((prev) => [...prev, newMessage]);
    setIsThinking(true);
    setIsStreaming(false);
    setIsFlagged(false);
    setStreamingResponse("");
    setStatusText("Thinking...");
    setMetrics(null);

    try {
      const response = await fetch(
        `${API_BASE}/api/v1/agents/medical-jargon-translator/translate/stream`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Role": role },
          body: JSON.stringify({
            user_message: userText,
            conversation_history: conversation,
            document_context: documentContext || undefined,
          }),
        }
      );

      if (!response.ok) throw new Error("Failed to connect");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let fullResponse = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const ev of events) {
          if (!ev.trim()) continue;
          const lines = ev.split("\n");
          let eventType = "message";
          let dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event: ")) eventType = line.slice(7).trim();
            else if (line.startsWith("data: ")) dataStr = line.slice(6).trim();
          }
          if (dataStr) {
            const data = JSON.parse(dataStr);
            if (eventType === "status") {
              setStatusText(data.message || "Generating...");
            } else if (eventType === "token") {
              setIsThinking(false);
              setIsStreaming(true);
              fullResponse += data.text;
              setStreamingResponse(fullResponse);
            } else if (eventType === "guardrail") {
              setIsFlagged(true);
              setStatusText("Safety policy triggered");
            } else if (eventType === "done") {
              setMetrics({ latency: data.latency_ms });
              setStatusText("Online");
            } else if (eventType === "error") {
              fullResponse = `Error: ${data.message}`;
              setStreamingResponse(fullResponse);
            }
          }
        }
      }

      setConversation((prev) => [...prev, { role: "assistant", content: fullResponse }]);
      setStreamingResponse("");
    } catch {
      setConversation((prev) => [
        ...prev,
        { role: "assistant", content: "Unable to connect to the translator. Please check that the backend is running." },
      ]);
      setStatusText("Online");
    } finally {
      setIsThinking(false);
      setIsStreaming(false);
    }
  };

  const handleClear = () => {
    setConversation([]);
    setMetrics(null);
    setStreamingResponse("");
  };

  const isProcessing = isThinking || isStreaming;

  return (
    <main className="flex flex-1 flex-col overflow-hidden">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-soft)] bg-white/90 px-6 py-4 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/10">
            <Bot className="h-5 w-5 text-[var(--primary)]" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[var(--primary)] md:text-xl leading-tight">
              Medical Jargon Translator
            </h1>
            <p className="hidden text-xs text-[var(--on-surface-muted)] sm:block">
              Translates complex clinical terminology into clear, accessible language.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 ml-4">
          {/* Status pill */}
          <span className="hidden sm:flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-white px-3 py-1 text-xs font-medium text-[var(--on-surface-muted)]">
            <span className={`h-1.5 w-1.5 rounded-full ${isProcessing ? "bg-amber-400 animate-pulse" : isFlagged ? "bg-red-500" : "bg-emerald-500"}`} />
            {statusText}
          </span>

          {/* Role toggle */}
          <div className="flex rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] p-0.5">
            <button onClick={() => setRole("patient")} className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${role === "patient" ? "bg-[var(--primary)] text-white shadow-sm" : "text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]"}`}>
              <User className="h-3.5 w-3.5" /> Patient
            </button>
            <button onClick={() => setRole("doctor")} className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${role === "doctor" ? "bg-[var(--primary)] text-white shadow-sm" : "text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]"}`}>
              <Stethoscope className="h-3.5 w-3.5" /> Clinician
            </button>
          </div>

          <UserButton appearance={{ elements: { avatarBox: "h-9 w-9 border border-[var(--border-soft)] shadow-sm" } }} />
        </div>
      </div>

      {/* Body: Sidebar + Chat */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left sidebar */}
        <aside className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col border-r border-[var(--border-soft)] bg-white/80 backdrop-blur-sm overflow-y-auto">
          {/* Agent config */}
          <div className="border-b border-[var(--border-soft)] p-5">
            <p className="eyebrow eyebrow-primary mb-3 flex items-center gap-2">
              <Settings2 className="h-3 w-3" /> Agent Configuration
            </p>
            {agentInfo ? (
              <div className="space-y-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--neutral)] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--on-surface-muted)]">Version</span>
                  <span className="rounded-md bg-[var(--primary)]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--primary)]">{agentInfo.prompt_version}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--on-surface-muted)]">Risk Level</span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 uppercase">{agentInfo.risk_level}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--on-surface-muted)]">Streaming</span>
                  <span className="text-xs font-medium text-[var(--on-surface)]">{agentInfo.streaming ? "Enabled" : "Disabled"}</span>
                </div>
              </div>
            ) : (
              <div className="h-20 animate-pulse rounded-2xl bg-[var(--neutral)] border border-[var(--border-soft)]" />
            )}
          </div>

          {/* Document grounding */}
          <div className="flex flex-1 flex-col p-5">
            <p className="eyebrow eyebrow-primary mb-3 flex items-center gap-2">
              <FileText className="h-3 w-3" /> Document Grounding
            </p>
            <p className="mb-3 text-xs leading-relaxed text-[var(--on-surface-muted)]">
              Paste raw clinical notes, lab results, or imaging reports here to ground the AI translation in specific patient context.
            </p>
            <textarea
              value={documentContext}
              onChange={(e) => setDocumentContext(e.target.value)}
              placeholder="e.g. Lab Report: WBC elevated at 11,000/μL. Neutrophils 85%..."
              className="flex-1 w-full resize-none rounded-2xl border border-[var(--border-soft)] bg-[var(--neutral)] p-3 text-xs text-[var(--on-surface)] placeholder-[var(--on-surface-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 transition-all"
            />
            {documentContext && (
              <button onClick={() => setDocumentContext("")} className="mt-2 cursor-pointer text-[11px] text-[var(--on-surface-muted)] hover:text-red-600 transition-colors text-right">
                Clear document
              </button>
            )}
          </div>

          {/* Disclaimer */}
          <div className="border-t border-[var(--border-soft)] p-5">
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-[11px] leading-relaxed text-amber-800">
                Educational explanations only. Not a substitute for professional medical advice. Always consult a qualified healthcare provider.
              </p>
            </div>
          </div>
        </aside>

        {/* Chat */}
        <div className="flex min-w-0 flex-1 flex-col bg-[var(--neutral)]/30">
          <ChatMessages
            messages={conversation}
            setInputMessage={setInputMessage}
            messagesEndRef={messagesEndRef}
            streamingResponse={streamingResponse}
            isThinking={isThinking}
            isStreaming={isStreaming}
            agentIcon={<Bot className="h-4 w-4" />}
            emptyTitle="What would you like explained?"
            emptySubtitle="Enter a complex medical term, clinical note, diagnosis, or lab result."
            exampleQueries={EXAMPLE_QUERIES}
          />

          <ChatInput
            inputMessage={inputMessage}
            setInputMessage={setInputMessage}
            handleSendMessage={() => handleSubmit(inputMessage)}
            placeholder={role === "patient" ? "e.g. What does 'acute bilateral pulmonary emboli' mean?" : "e.g. Summarize these labs for a patient with no medical background."}
            disabled={isProcessing}
          />
        </div>
      </div>
    </main>
  );
}
