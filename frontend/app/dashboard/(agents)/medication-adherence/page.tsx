"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useUser } from "@clerk/nextjs";
import ChatBubble from "./components/ChatBubble";
import QuickActions from "./components/QuickActions";
import TypingIndicator from "./components/TypingIndicator";
import AddMedicationModal from "./components/AddMedicationModal";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface SidebarData {
  schedule: string;
  reminders: string;
  streak: string;
}

interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}

type Tab = "dashboard" | "chat";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getTimestamp() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function getTimeOfDay() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

// ─── Welcome message is generated dynamically after schedule fetch ────────────

const BASE_WELCOME: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm your Medication Adherence Companion.\n\nI can help you check your medication schedule, log doses, review adherence stats, report side effects, and manage reminders.\n\nFetching your schedule for today...",
  timestamp: getTimestamp(),
};

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-1 shadow-sm">
      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest">
        {label}
      </p>
      <p
        className={`text-3xl font-black tracking-tight ${accent ?? "text-gray-900"}`}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Schedule Row ─────────────────────────────────────────────────────────────

function ScheduleRow({
  name,
  time,
  dosage,
}: {
  name: string;
  time: string;
  dosage: string;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
      <div>
        <p className="text-sm font-semibold text-gray-800">{name}</p>
        <p className="text-xs text-gray-400">{dosage}</p>
      </div>
      <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
        {time}
      </span>
    </div>
  );
}

function WeeklyBarChart({
  data,
}: {
  data: { day: string; taken: number; missed: number }[];
}) {
  return (
    <div className="flex h-full items-end gap-2 pb-4">
      {data.map((entry) => {
        const total = Math.max(entry.taken + entry.missed, 1);
        const takenHeight = `${(entry.taken / total) * 100}%`;
        const missedHeight = `${(entry.missed / total) * 100}%`;
        return (
          <div
            key={entry.day}
            className="flex flex-1 flex-col items-center gap-2"
          >
            <div className="flex h-full w-full items-end gap-1 rounded-xl bg-gray-50 px-2 py-2">
              <div
                className="w-full rounded-t-md bg-emerald-500 transition-all"
                style={{
                  height: takenHeight,
                  minHeight: entry.taken > 0 ? "8px" : "0px",
                }}
                title={`${entry.day}: taken`}
              />
              <div
                className="w-full rounded-t-md bg-red-300 transition-all"
                style={{
                  height: missedHeight,
                  minHeight: entry.missed > 0 ? "8px" : "0px",
                }}
                title={`${entry.day}: missed`}
              />
            </div>
            <span className="text-[10px] font-semibold text-gray-400">
              {entry.day}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function WeeklyLineChart({
  data,
}: {
  data: { day: string; cumulative: number }[];
}) {
  const width = 320;
  const height = 72;
  const paddingX = 10;
  const paddingY = 10;
  const maxValue = Math.max(...data.map((entry) => entry.cumulative), 1);
  const points = data.map((entry, index) => {
    const x =
      paddingX +
      (index / Math.max(data.length - 1, 1)) * (width - paddingX * 2);
    const y =
      height -
      paddingY -
      (entry.cumulative / maxValue) * (height - paddingY * 2);
    return `${x},${y}`;
  });

  return (
    <div className="h-full w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full w-full overflow-visible"
      >
        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points.join(" ")}
        />
        {data.map((entry, index) => {
          const x =
            paddingX +
            (index / Math.max(data.length - 1, 1)) * (width - paddingX * 2);
          const y =
            height -
            paddingY -
            (entry.cumulative / maxValue) * (height - paddingY * 2);
          return (
            <circle key={entry.day} cx={x} cy={y} r="2.5" fill="#10B981" />
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between px-2 text-[9px] font-semibold text-gray-300">
        {data.map((entry) => (
          <span key={entry.day}>{entry.day}</span>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MedicationAdherencePage() {
  const { user } = useUser();

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [messages, setMessages] = useState<Message[]>([BASE_WELCOME]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarData, setSidebarData] = useState<SidebarData | null>(null);
  const [weeklyData, setWeeklyData] = useState<
    { day: string; taken: number; missed: number }[]
  >([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [isSidebarLoading, setIsSidebarLoading] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height = `${inputRef.current.scrollHeight}px`;
    }
  }, [input]);

  // Load on mount
  const loadChatHistory = useCallback(async () => {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/history?userId=${user?.id}`,
      );
      if (res.ok) {
        const history = (await res.json()) as HistoryEntry[];
        if (history.length > 0) {
          const historyMessages = history.map((h) => ({
            id: generateId(),
            role: h.role,
            content: h.content,
            timestamp: getTimestamp(),
          }));
          setMessages([BASE_WELCOME, ...historyMessages]);
        }
      }
    } catch (err) {
      console.error("Failed to load history", err);
    }
  }, [user?.id]);

  const fetchInitialSchedule = useCallback(async () => {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: "Today's Schedule",
            userId: user?.id,
            saveToHistory: false,
          }),
        },
      );
      if (res.ok) {
        const data = await res.json();
        // Merge welcome + schedule into one clean opening message
        const merged: Message = {
          id: "welcome",
          role: "assistant",
          content: `Good ${getTimeOfDay()}. Here is your medication schedule for today.\n\n${data.response}\n\nHave you taken your dose yet? I can log it as taken or missed, and I'm here to help with any questions about your treatment.`,
          timestamp: getTimestamp(),
        };
        setMessages([merged]);
      }
    } catch (err) {
      console.error("Failed to fetch initial schedule", err);
    }
  }, [user?.id]);

  const fetchSidebarData = useCallback(async () => {
    if (!user?.id) return;
    setIsSidebarLoading(true);
    try {
      const [scheduleRes, remindersRes, streakRes] = await Promise.all([
        fetch(
          `${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/chat`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: "Today's Schedule",
              userId: user.id,
              saveToHistory: false,
            }),
          },
        ),
        fetch(
          `${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/chat`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: "Pending Reminders",
              userId: user.id,
              saveToHistory: false,
            }),
          },
        ),
        fetch(
          `${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/chat`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: "My Streak",
              userId: user.id,
              saveToHistory: false,
            }),
          },
        ),
      ]);

      const [schedule, reminders, streak] = await Promise.all([
        scheduleRes.json(),
        remindersRes.json(),
        streakRes.json(),
      ]);

      setSidebarData({
        schedule: schedule.response,
        reminders: reminders.response,
        streak: streak.response,
      });

      // Build weekly chart data from streak
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const streakNum = parseInt(streak.response?.match(/\d+/)?.[0] || "0");
      const chartData = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const isTaken = i < streakNum;
        chartData.push({
          day: days[d.getDay()],
          taken: isTaken ? 1 : 0,
          missed: isTaken ? 0 : 1,
        });
      }
      setWeeklyData(chartData);
      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    } catch (error) {
      console.error("Failed to fetch sidebar data", error);
    } finally {
      setIsSidebarLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      loadChatHistory();
      fetchInitialSchedule();
      fetchSidebarData();
    }
  }, [user?.id, loadChatHistory, fetchInitialSchedule, fetchSidebarData]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMsg: Message = {
      id: generateId(),
      role: "user",
      content: trimmed,
      timestamp: getTimestamp(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            userId: user?.id ?? "user_1",
            saveToHistory: true,
          }),
        },
      );

      if (!res.ok) throw new Error(`Server responded with ${res.status}`);

      const data = await res.json();

      const agentMsg: Message = {
        id: generateId(),
        role: "assistant",
        content:
          data.response ?? "Sorry, I didn't get a response. Please try again.",
        timestamp: getTimestamp(),
      };

      setMessages((prev) => [...prev, agentMsg]);

      const lower = trimmed.toLowerCase();
      if (
        lower.includes("schedule") ||
        lower.includes("reminder") ||
        lower.includes("streak") ||
        lower.includes("took") ||
        lower.includes("missed")
      ) {
        fetchSidebarData();
      }
    } catch (error) {
      const errorMsg: Message = {
        id: generateId(),
        role: "assistant",
        content:
          "I couldn't connect to the server right now. Please make sure the backend is running and try again.",
        timestamp: getTimestamp(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    setMessages([BASE_WELCOME]);
    fetchInitialSchedule();
  };

  // ─── Parsed data helpers ──────────────────────────────────────────────────

  const streakNum = parseInt(sidebarData?.streak?.match(/\d+/)?.[0] || "0");

  const scheduleLines =
    sidebarData?.schedule?.split("\n").filter((l) => l.startsWith("- ")) ?? [];

  const parsedSchedule = scheduleLines.map((line) => {
    const clean = line.replace("- ", "");
    const colonIdx = clean.indexOf(":");
    const name = clean.slice(0, colonIdx).trim();
    const rest = clean.slice(colonIdx + 1).trim();
    const time = rest.split(" (")[0]?.trim() ?? "";
    const dosage = rest.split(" (")[1]?.replace(")", "").trim() ?? "";
    return { name, time, dosage };
  });

  const hasReminders =
    sidebarData?.reminders &&
    !sidebarData.reminders.toLowerCase().includes("nahi hai") &&
    !sidebarData.reminders.toLowerCase().includes("no pending") &&
    !sidebarData.reminders.toLowerCase().includes("all caught");

  const reminderLines = hasReminders
    ? sidebarData!.reminders
        .split("\n")
        .filter((l) => l.includes("📅") || (l.startsWith("- ") && l.length > 2))
    : [];

  const takenCount = weeklyData.filter((d) => d.taken).length;
  const missedCount = weeklyData.filter((d) => d.missed).length;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
      {/* ── Top Bar ── */}
      <header className="flex-shrink-0 bg-white border-b border-gray-100 px-6 py-0 flex items-center justify-between">
        {/* Left: identity */}
        <div className="flex items-center gap-3 py-4">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-xs">
            Rx
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 leading-tight">
              Medication Adherence
            </p>
            <p className="text-[10px] text-emerald-600 font-medium">Active</p>
          </div>
        </div>

        {/* Center: tabs */}
        <nav className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "dashboard"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab("chat")}
            className={`px-5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "chat"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            AI Chat
          </button>
        </nav>

        {/* Right: actions */}
        <div className="flex items-center gap-2">
          {activeTab === "dashboard" && (
            <button
              onClick={fetchSidebarData}
              disabled={isSidebarLoading}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-40"
              title="Refresh"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className={`w-4 h-4 ${isSidebarLoading ? "animate-spin" : ""}`}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
            </button>
          )}
          {activeTab === "chat" && (
            <button
              onClick={clearChat}
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100"
            >
              Clear chat
            </button>
          )}
        </div>
      </header>

      {/* ── Dashboard Tab ── */}
      {activeTab === "dashboard" && (
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="max-w-5xl mx-auto flex flex-col gap-6">
            {/* Page title + last updated */}
            <div className="flex items-baseline justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Health Overview
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {lastUpdated
                    ? `Last updated at ${lastUpdated}`
                    : "Loading data..."}
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 transition-colors"
              >
                Add Medication
              </button>
            </div>

            {/* Stat cards row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                label="Streak"
                value={`${streakNum}d`}
                sub={
                  streakNum === 0
                    ? "Start today"
                    : streakNum <= 3
                      ? "Keep going"
                      : streakNum <= 6
                        ? "Great work"
                        : "Outstanding"
                }
                accent="text-emerald-600"
              />
              <StatCard
                label="Doses Taken"
                value={takenCount}
                sub="This week"
                accent="text-gray-900"
              />
              <StatCard
                label="Doses Missed"
                value={missedCount}
                sub="This week"
                accent={missedCount > 0 ? "text-red-500" : "text-gray-900"}
              />
              <StatCard
                label="Medications"
                value={parsedSchedule.length}
                sub="Active today"
                accent="text-gray-900"
              />
            </div>

            {/* Schedule + Reminders row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Today's Schedule */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-4">
                  Today&apos;s Schedule
                </p>
                {isSidebarLoading ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-gray-100 rounded w-3/4" />
                    <div className="h-4 bg-gray-100 rounded w-1/2" />
                  </div>
                ) : parsedSchedule.length > 0 ? (
                  parsedSchedule.map((med, i) => (
                    <ScheduleRow
                      key={i}
                      name={med.name}
                      time={med.time}
                      dosage={med.dosage}
                    />
                  ))
                ) : (
                  <p className="text-sm text-gray-400">
                    No medications scheduled for today.
                  </p>
                )}
              </div>

              {/* Pending Reminders */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-4">
                  Pending Reminders
                </p>
                {isSidebarLoading ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-gray-100 rounded w-2/3" />
                  </div>
                ) : reminderLines.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {reminderLines.map((l, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2"
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <p className="text-xs text-amber-900 leading-tight">
                          {l.replace("📅", "").replace(/^-\s*/, "").trim()}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="w-3 h-3 text-emerald-600"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-500">All caught up</p>
                  </div>
                )}
              </div>
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Weekly adherence bar chart */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-4">
                  Weekly Adherence
                </p>
                <div className="h-36">
                  <WeeklyBarChart data={weeklyData} />
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <p className="text-[10px] text-gray-500">Taken</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-red-300" />
                    <p className="text-[10px] text-gray-500">Missed</p>
                  </div>
                </div>
              </div>

              {/* Streak progress */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-4">
                  Streak Progress
                </p>
                <div className="flex flex-col gap-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-emerald-600 leading-none">
                      {streakNum}
                    </span>
                    <span className="text-sm font-semibold text-gray-400">
                      / 7 day goal
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                      style={{
                        width: `${Math.min((streakNum / 7) * 100, 100)}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    {streakNum === 0
                      ? "Take your first dose to begin your streak."
                      : streakNum < 7
                        ? `${7 - streakNum} more day${7 - streakNum === 1 ? "" : "s"} to reach your weekly goal.`
                        : "Weekly goal reached. Keep the momentum going."}
                  </p>
                </div>

                {/* Mini line chart of streak accumulation */}
                <div className="h-20 mt-4">
                  <WeeklyLineChart
                    data={weeklyData.map((d, i) => ({
                      day: d.day,
                      cumulative: weeklyData
                        .slice(0, i + 1)
                        .reduce((acc, x) => acc + x.taken, 0),
                    }))}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Chat Tab ── */}
      {activeTab === "chat" && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <div className="max-w-2xl mx-auto flex flex-col gap-4">
              {messages.map((msg) => (
                <ChatBubble
                  key={msg.id}
                  role={msg.role}
                  content={msg.content}
                  timestamp={msg.timestamp}
                />
              ))}
              {isLoading && <TypingIndicator />}
              <div ref={bottomRef} />
            </div>
          </div>

          {/* Input */}
          <div className="shrink-0 bg-white border-t border-gray-100 px-4 py-4">
            <div className="max-w-2xl mx-auto flex flex-col gap-3">
              {messages.length <= 1 && (
                <QuickActions onSelect={sendMessage} disabled={isLoading} />
              )}
              <div className="flex items-end gap-2 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100 transition-all">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about your medications, doses, or adherence..."
                  disabled={isLoading}
                  className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 resize-none outline-none leading-relaxed max-h-36 disabled:opacity-50"
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || isLoading}
                  className="shrink-0 w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="Send message"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="w-4 h-4"
                  >
                    <path d="M3.105 2.289a.75.75 0 00-.826.95l1.903 6.557H13.5a.75.75 0 010 1.5H4.182l-1.903 6.557a.75.75 0 00.826.95 28.896 28.896 0 0015.293-7.154.75.75 0 000-1.115A28.897 28.897 0 003.105 2.289z" />
                  </svg>
                </button>
              </div>
              <p className="text-center text-[11px] text-gray-400">
                This companion supports medication tracking only — always follow
                your doctor&apos;s advice.
              </p>
            </div>
          </div>
        </div>
      )}

      <AddMedicationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          fetchSidebarData();
        }}
        userId={user?.id ?? ""}
      />
    </div>
  );
}
