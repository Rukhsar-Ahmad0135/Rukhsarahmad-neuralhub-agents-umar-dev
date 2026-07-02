"use client";

import React, { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { ChatMessages } from "../../../components/agent-chat/ChatMessages";
import { ChatInput } from "../../../components/agent-chat/ChatInput";
import { PainDiary } from "./_ReuseableComponents/PainDiary";
import { TreatmentTracker } from "./_ReuseableComponents/TreatmentTracker";
import { ClinicalSummary } from "./_ReuseableComponents/ClinicalSummary";
import { Heart, BookOpen, Pill, FileText } from "lucide-react";
import MedicationTracker from "./_ReuseableComponents/MedicationTracker";
import TrendsChart from "./_ReuseableComponents/TrendsChart";
import ReminderPopup from './_ReuseableComponents/ReminderPopup';


const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003"


const EXAMPLE_QUERIES = [
  "My lower back has been hurting for 3 days",
  "I have a sharp pain in my knee",
  "My head is pounding since this morning",
  "I feel chest tightness",
];

interface Message {
  id: string;
  content: string;
  sender: "user" | "assistant";
  timestamp: Date;
  isRedFlag?: boolean;
}

type Tab = "chat" | "diary" | "treatment" | "summary";

const TAB_CONFIG: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "chat",      label: "Pain Chat",  icon: <Heart className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> },
  { id: "diary",     label: "Pain Diary", icon: <BookOpen className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> },
  { id: "treatment", label: "Treatment",  icon: <Pill className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> },
  { id: "summary",   label: "Summary",    icon: <FileText className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> },
];

export default function PainManagementAgent() {
  const { user, isLoaded } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("chat");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = textToSend !== undefined ? textToSend : inputMessage;
    if (!messageText.trim()) return;
    if (!user) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      content: messageText,
      sender: "user",
      timestamp: new Date(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    if (textToSend === undefined) setInputMessage("");
    setIsLoading(true);

    const history = messages.map((m) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.content,
    }));

    try {
      const response = await fetch(
        `${API_BASE}/api/agents/pain-management/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: messageText,
            userId: user.id,
            history: history,
          }),
        }
      );
      const data = await response.json();
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        content: data.message,
        sender: "assistant",
        timestamp: new Date(),
        isRedFlag: data.isRedFlag,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      const errorMessage: Message = {
        id: `assistant-${Date.now()}`,
        content: `Network error: ${err.message}`,
        sender: "assistant",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--neutral)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--primary)] border-t-transparent" />
          <p className="text-sm font-medium text-[var(--on-surface-muted)]">
            Loading Pain Management Agent...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="flex flex-col w-full min-h-0 flex-1 overflow-hidden bg-[var(--neutral)]/30">

      {/* Header + Tabs */}
      <div className="shrink-0 border-b border-[var(--border-soft)] bg-white px-3 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10">
            <Heart className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary)]" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-semibold text-[var(--on-surface)]">
              Pain Management Assistant
            </h1>
            <p className="text-xs text-[var(--on-surface-muted)] hidden sm:block">
              Track, understand, and manage your pain
            </p>
          </div>
        </div>

        {/* Tabs — scrollable on small screens */}
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
          {TAB_CONFIG.map(({ id, label, icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex shrink-0 items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                activeTab === id
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--on-surface-muted)] hover:bg-[var(--neutral)]"
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">

        {/* Chat tab */}
        {activeTab === "chat" && (
          <>
            <ChatMessages
              messages={messages}
              setInputMessage={setInputMessage}
              messagesEndRef={messagesEndRef}
              isThinking={isLoading}
              agentIcon={<Heart className="h-4 w-4" />}
              emptyTitle="How can I help with your pain today?"
              emptySubtitle="Describe what you are feeling and I will ask the right questions."
              exampleQueries={EXAMPLE_QUERIES}
            />
            <ChatInput
              inputMessage={inputMessage}
              setInputMessage={setInputMessage}
              handleSendMessage={handleSendMessage}
              placeholder="Describe your pain in your own words..."
              disabled={isLoading}
            />
          </>
        )}

        {/* Diary tab */}
        {activeTab === "diary" && <PainDiary />}

        {/* Treatment tab */}
        {activeTab === "treatment" && (
          <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
            <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
              <TreatmentTracker />
              <MedicationTracker />
            </div>
          </div>
        )}

        {/* Summary tab */}
        {activeTab === "summary" && (
          <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
            <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
              <TrendsChart />
              <ClinicalSummary />
            </div>
          </div>
        )}

      </div>
      <ReminderPopup />
    </main>
  );
}