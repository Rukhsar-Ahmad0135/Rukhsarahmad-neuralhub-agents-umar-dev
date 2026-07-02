"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";


import { Document, Message } from "./_ReuseableComponents/types";
import { DocumentSidebar } from "./_ReuseableComponents/DocumentSidebar";
import { ChatHeader } from "./_ReuseableComponents/ChatHeader";
import { ChatMessages } from "../../../components/agent-chat/ChatMessages";
import { ChatInput } from "../../../components/agent-chat/ChatInput";
import { Bot } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

const EXAMPLE_QUERIES = [
  "Summarize lab results",
  "List medications",
];

function NotebookContent() {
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
    <main className="flex flex-1 overflow-hidden relative">
      <DocumentSidebar
        documents={documents}
        isUploading={isUploading}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobileView={isMobileView}
        handleFileUpload={handleFileUpload}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-[var(--neutral)]/30">
        <ChatHeader
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        <ChatMessages
          messages={messages}
          setInputMessage={setInputMessage}
          messagesEndRef={messagesEndRef}
          agentIcon={<Bot className="h-4 w-4" />}
          emptyTitle="What would you like to know?"
          emptySubtitle="Ask questions about your uploaded medical documents."
          exampleQueries={EXAMPLE_QUERIES}
        />

        <ChatInput
          inputMessage={inputMessage}
          setInputMessage={setInputMessage}
          handleSendMessage={handleSendMessage}
        />
      </div>
    </main>
  );
}

export default function NotebookPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-[var(--neutral)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--primary)] border-t-transparent" />
          <p className="text-sm font-medium text-[var(--on-surface-muted)]">Loading clinical environment...</p>
        </div>
      </div>
    }>
      <NotebookContent />
    </Suspense>
  );
}
