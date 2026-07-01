"use client";
import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LayoutGrid, MessageSquare, User, Zap } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { profile } from "./constants/data";
import PatientOverview from "../components/PatientOverview";
import HealthAgentsHub from "../components/HealthAgentsHub";
import Sidebar from "../components/sidebar";


export default function Page() {
  const [activeSection, setActiveSection] = useState<"profile" | "agents">("profile");
  const { signOut } = useClerk();

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--neutral)] text-[var(--on-surface)]">

      {/* Reusable Sidebar Component */}
      <Sidebar />

      {/* ─── Main ────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">

        {/* Top Bar */}
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-soft)] bg-white/90 backdrop-blur-md px-6 py-3 md:px-10">
          <div>
            <p className="eyebrow eyebrow-primary mb-0">Clinical Command Center</p>
            <h1 className="text-xl font-bold text-[var(--primary)] tracking-tight">
              Welcome back,{" "}
              <span className="text-italic-secondary font-medium">{profile.name}</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => signOut({ redirectUrl: "/sign-in" })}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-white px-4 py-2 text-xs font-bold text-[var(--on-surface-muted)] hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-all duration-200 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        <div className="px-6 py-6 md:px-10 lg:px-12 space-y-6 max-w-[1600px] mx-auto">

          {/* ── Section Tabs ── */}
          <div className="flex gap-2 border-b border-[var(--border-soft)] pb-0">
            {(["profile", "agents"] as const).map((sec) => (
              <button
                key={sec}
                id={`tab-${sec}`}
                onClick={() => setActiveSection(sec)}
                className={`cursor-pointer px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all duration-200 capitalize border border-b-0 ${activeSection === sec
                  ? "bg-white border-[var(--border-soft)] text-[var(--primary)] shadow-sm"
                  : "bg-transparent border-transparent text-[var(--on-surface-muted)] hover:text-[var(--primary)]"
                  }`}
              >
                {sec === "profile" ? "Patient Overview" : "Health Agents Hub"}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeSection === "profile" && <PatientOverview />}
          {activeSection === "agents" && <HealthAgentsHub />}
        </div>
      </main>
    </div>
  );
}
