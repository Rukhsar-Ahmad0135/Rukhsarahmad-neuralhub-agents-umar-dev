"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useUser, UserButton } from "@clerk/nextjs";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import Sidebar from "../../../components/sidebar";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

interface Document {
  id: string;
  pdfUrl: string;
  userId: string;
  originalName: string;
}

interface ContextDoc {
  pageContent: string;
  metadata: {
    source: string;
    pdf?: unknown;
    loc?: {
      pageNumber?: number;
      lines?: { from?: number };
    };
  };
  id?: string;
}

interface Message {
  id: string;
  content: string;
  sender: "user" | "assistant";
  timestamp: Date;
  context?: ContextDoc[];
}

const markdownComponents: Components = {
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

function ContextItem({ doc, index }: { doc: ContextDoc; index: number }) {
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

function getPdfViewUrl(cloudinaryUrl: string): string {
  return cloudinaryUrl;
}

export default function NotebookPage() {
  const { user, isLoaded } = useUser();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);
  const previousIsMobileView = useRef<boolean | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const initialQueryProcessed = useRef(false);
  const acceptedFileTypes = ".pdf";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ─── Fetch existing PDFs ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoaded || !user) return;

    const url = `${API_BASE}/pdfs/${user.id}`;
    console.log("[PDFs] Fetching documents from:", url);

    fetch(url)
      .then(async (res) => {
        console.log("[PDFs] Response status:", res.status, res.statusText);
        if (!res.ok) {
          const text = await res.text();
          console.error("[PDFs] ❌ Non-OK response:", text);
          return;
        }
        const data = await res.json();
        console.log("[PDFs] ✅ Received:", data);
        setDocuments(data.pdfs ?? []);
      })
      .catch((err) => {
        console.error("[PDFs] ❌ Network error:", err.message);
      });
  }, [isLoaded, user]);

  // ─── Trigger initial query if present ────────────────────────────────────────
  useEffect(() => {
    if (!isLoaded || !user) return;
    const query = searchParams.get("query");
    if (query && !initialQueryProcessed.current) {
      initialQueryProcessed.current = true;
      handleSendMessage(query);
    }
  }, [isLoaded, user, searchParams]);

  // ─── Viewport / sidebar ──────────────────────────────────────────────────────
  useEffect(() => {
    const sync = () => {
      const mobile = window.innerWidth < 768;
      setIsMobileView(mobile);
      if (previousIsMobileView.current === null) setSidebarOpen(!mobile);
      else if (previousIsMobileView.current && !mobile) setSidebarOpen(true);
      previousIsMobileView.current = mobile;
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  // ─── Upload ──────────────────────────────────────────────────────────────────
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    console.log("[Upload] File selected:", file?.name, file?.type, file?.size, "bytes");

    if (!file) {
      console.warn("[Upload] No file selected");
      return;
    }
    if (!user) {
      console.error("[Upload] ❌ No authenticated user");
      return;
    }
    if (file.type !== "application/pdf") {
      console.error("[Upload] ❌ Wrong file type:", file.type);
      alert("Only PDF files are supported.");
      return;
    }

    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("userId", user.id);

    // Log what's actually in the FormData
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        console.log(`[Upload] FormData["${key}"] = File(${value.name}, ${value.type}, ${value.size}b)`);
      } else {
        console.log(`[Upload] FormData["${key}"] = "${value}"`);
      }
    }

    const url = `${API_BASE}/upload/`;
    console.log("[Upload] POST →", url);

    try {
      const response = await fetch(url, {
        method: "POST",
        body: formData,
        // DO NOT set Content-Type manually — the browser must set it with
        // the multipart boundary. Setting it manually breaks the upload.
      });

      console.log("[Upload] Response status:", response.status, response.statusText);
      console.log("[Upload] Response headers:", {
        "content-type": response.headers.get("content-type"),
      });

      const responseText = await response.text();
      console.log("[Upload] Raw response body:", responseText);

      if (!response.ok) {
        console.error("[Upload] ❌ Upload failed:", responseText);
        alert(`Upload failed (${response.status}): ${responseText}`);
        return;
      }

      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch {
        console.error("[Upload] ❌ Response is not valid JSON:", responseText);
        alert("Upload succeeded but server returned unexpected response.");
        return;
      }

      console.log("[Upload] ✅ Success:", data);

      const newDocument: Document = {
        id: data.id ?? Date.now().toString(),
        pdfUrl: data.pdfUrl,
        userId: user.id,
        originalName: file.name,
      };

      setDocuments((prev) => [...prev, newDocument]);
      console.log("[Upload] Document added to local state");
    } catch (err: any) {
      console.error("[Upload] ❌ Network/fetch error:", err.message);
      alert(`Network error during upload: ${err.message}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // ─── Send message ─────────────────────────────────────────────────────────────
  const handleSendMessage = async (textToSend?: string) => {
    const messageText = textToSend !== undefined ? textToSend : inputMessage;
    if (!messageText.trim()) {
      console.warn("[Chat] Empty message, ignoring");
      return;
    }
    if (!user) {
      console.error("[Chat] ❌ No authenticated user");
      return;
    }

    // FIX: use a unique ID per message, not user.id (which is always the same)
    const userMessageId = `user-${Date.now()}`;
    const userMessage: Message = {
      id: userMessageId,
      content: messageText,
      sender: "user",
      timestamp: new Date(),
    };

    console.log("[Chat] Sending message:", { id: userMessageId, content: messageText });
    setMessages((prev) => [...prev, userMessage]);
    if (textToSend === undefined) {
      setInputMessage("");
    }

    const loadingId = `assistant-${Date.now() + 1}`;
    setMessages((prev) => [
      ...prev,
      { id: loadingId, content: "Thinking...", sender: "assistant", timestamp: new Date() },
    ]);

    const url = `${API_BASE}/chat?question=${encodeURIComponent(messageText)}&userId=${encodeURIComponent(user.id)}`;
    console.log("[Chat] GET →", url);

    try {
      const response = await fetch(url);
      console.log("[Chat] Response status:", response.status, response.statusText);

      const responseText = await response.text();
      console.log("[Chat] Raw response (first 500 chars):", responseText.slice(0, 500));

      if (!response.ok) {
        console.error("[Chat] ❌ Non-OK response:", responseText);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === loadingId
              ? { ...m, content: `Error ${response.status}: ${responseText}`, timestamp: new Date() }
              : m
          )
        );
        return;
      }

      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch {
        console.error("[Chat] ❌ Response is not valid JSON:", responseText);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === loadingId
              ? { ...m, content: "Server returned an invalid response.", timestamp: new Date() }
              : m
          )
        );
        return;
      }

      console.log("[Chat] ✅ Answer received:", {
        messageLength: data.message?.length,
        contextChunks: data.context?.length,
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingId
            ? { ...m, content: data.message, timestamp: new Date(), context: data.context || [] }
            : m
        )
      );
    } catch (err: any) {
      console.error("[Chat] ❌ Network error:", err.message);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingId
            ? { ...m, content: `Network error: ${err.message}`, timestamp: new Date() }
            : m
        )
      );
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--neutral)] text-[var(--on-surface)]">
      <Sidebar />

      {/* ─── Main Content ──────────────────────────────────────────────── */}
      <main className="flex flex-1 overflow-hidden relative">
        {isMobileView && sidebarOpen && (
          <button
            type="button"
            aria-label="Close document sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-black/20 backdrop-blur-sm md:hidden"
          />
        )}

        {/* ── Document Panel ── */}
        <div
          className={`${isMobileView
            ? `fixed inset-y-0 left-0 z-30 w-72 max-w-[85vw] transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
            } transition-transform duration-300`
            : `${sidebarOpen ? "w-80" : "w-0"} shrink-0 transition-all duration-300`
            } flex flex-col overflow-hidden border-r border-[var(--border-soft)] bg-white/80 shadow-[var(--shadow-soft)] backdrop-blur-xl`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-4">
            <div className="min-w-0">
              <p className="eyebrow eyebrow-primary mb-0">Knowledge Base</p>
              <h2 className="text-lg font-semibold text-[var(--primary)] tracking-tight">Documents</h2>
            </div>
            {isMobileView && (
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1 text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--neutral)] hover:text-[var(--on-surface)]"
              >
                ✕
              </button>
            )}
          </div>

          <div className="border-b border-[var(--border-soft)] p-5">
            <label className="block group">
              <div
                className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-soft)] bg-[var(--neutral)]/50 p-6 transition-all duration-200 hover:border-[var(--primary)] hover:bg-white hover:shadow-sm ${isUploading ? "cursor-not-allowed opacity-50" : ""
                  }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileUpload}
                  accept={acceptedFileTypes}
                  className="hidden"
                  disabled={isUploading}
                />
                <div className="text-center">
                  {isUploading ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
                      <span className="text-sm font-medium text-[var(--primary)] mt-1">Uploading...</span>
                    </div>
                  ) : (
                    <>
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm mb-3 group-hover:scale-110 transition-transform duration-200">
                        <svg className="h-6 w-6 text-[var(--primary)]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0-12L8 8m4-4l4 4" />
                        </svg>
                      </div>
                      <p className="text-sm font-medium text-[var(--on-surface)]">Upload PDF</p>
                      <p className="mt-1 text-xs text-[var(--on-surface-muted)]">Click or drag & drop</p>
                    </>
                  )}
                </div>
              </div>
            </label>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-center">
                <p className="text-sm text-[var(--on-surface-muted)] bg-[var(--neutral)] px-4 py-2 rounded-xl">No documents yet</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="group flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-soft)] bg-white p-3 shadow-sm transition-all duration-200 hover:border-[var(--primary-light)] hover:shadow-md"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--neutral)] text-lg">📄</div>
                    <div className="min-w-0 flex-1 py-0.5">
                      <p className="truncate text-sm font-semibold text-[var(--on-surface)] group-hover:text-[var(--primary)] transition-colors">{doc.originalName}</p>
                      <a
                        href={getPdfViewUrl(doc.pdfUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-medium text-[var(--primary)] hover:underline opacity-80"
                        onClick={(e) => e.stopPropagation()}
                      >
                        View PDF
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ── Chat Area ── */}
        <div className="flex min-w-0 flex-1 flex-col bg-[var(--neutral)]/30">

          {/* Header */}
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

          {/* Messages */}
          <div className="flex-1 space-y-6 overflow-y-auto p-4 md:p-8">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <div className="max-w-md w-full rounded-3xl border border-[var(--border-soft)] bg-white px-8 py-12 text-center shadow-sm">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--primary)]/10 mb-6">
                    <span className="text-4xl text-[var(--primary)]">✦</span>
                  </div>
                  <h3 className="text-xl font-bold text-[var(--on-surface)] mb-2">How can I help you today?</h3>
                  <p className="text-sm text-[var(--on-surface-muted)] mb-8">Upload medical documents in the sidebar and ask me to summarize them, extract lab results, or review clinical notes.</p>

                  <div className="flex flex-wrap justify-center gap-2">
                    <button onClick={() => setInputMessage("Summarize the latest lab results.")} className="rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] px-4 py-2 text-xs font-medium text-[var(--on-surface-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all">
                      "Summarize lab results"
                    </button>
                    <button onClick={() => setInputMessage("What medications is the patient taking?")} className="rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] px-4 py-2 text-xs font-medium text-[var(--on-surface-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all">
                      "List medications"
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-8">
                {messages.map((message) => (
                  <div key={message.id} className={`flex items-end gap-3 ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
                    {message.sender === "assistant" && (
                      <div className="flex max-w-[90%] md:max-w-[80%] flex-col gap-2">
                        <div className="rounded-3xl rounded-bl-xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
                          <div className="prose prose-sm max-w-none text-[var(--on-surface)]">
                            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                              {message.content}
                            </ReactMarkdown>
                          </div>

                          {/* Context references hidden as requested */}
                        </div>
                      </div>
                    )}

                    {message.sender === "user" && (
                      <div className="flex max-w-[85%] md:max-w-[75%] items-end gap-3">
                        <div className="rounded-3xl rounded-br-xl bg-[var(--primary)] px-5 py-4 text-sm md:text-base text-white shadow-md">
                          <p className="leading-relaxed">{message.content}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="border-t border-[var(--border-soft)] bg-white/90 backdrop-blur-md p-3 md:p-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:pb-5 shadow-[0_-4px_20px_rgba(0,0,0,0.02)]">
            <div className="mx-auto max-w-4xl">
              <div className="relative flex items-end gap-2 md:gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] p-1.5 transition-all focus-within:border-[var(--primary)] focus-within:bg-white focus-within:shadow-md">
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Ask a question about the documents..."
                  className="max-h-32 min-h-[40px] w-full resize-none bg-transparent px-3 py-2.5 text-sm md:text-base text-[var(--on-surface)] placeholder-[var(--on-surface-muted)] focus:outline-none"
                  rows={1}
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputMessage.trim()}
                  className="shrink-0 mb-0.5 mr-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-white shadow-sm transition-all hover:bg-[var(--primary-dark)] hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed"
                >
                  <svg className="h-4 w-4 ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
              <p className="mt-1.5 text-center text-[11px] text-[var(--on-surface-muted)]">
                AI can make mistakes. Always verify clinical information with the original documents.
              </p>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}