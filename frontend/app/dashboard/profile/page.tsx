"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { User, Pill, ShieldAlert, FileText, Lock, Settings, ChevronRight } from "lucide-react";
import { useUser } from "@clerk/nextjs";

import PersonalInfoForm from "./_ReuseableComponents/PersonalInfoForm";
import MedicationsManager from "./_ReuseableComponents/MedicationsManager";
import AllergiesManager from "./_ReuseableComponents/AllergiesManager";
import DocumentsManager from "./_ReuseableComponents/DocumentsManager";
import PrivacySettings from "./_ReuseableComponents/PrivacySettings";
import AccountSettings from "./_ReuseableComponents/AccountSettings";

const TABS = [
  { id: "personal", label: "Personal Info", icon: User, description: "Demographics & biometrics" },
  { id: "medications", label: "Medications", icon: Pill, description: "Active prescriptions" },
  { id: "allergies", label: "Allergies", icon: ShieldAlert, description: "Known sensitivities" },
  { id: "documents", label: "Health Documents", icon: FileText, description: "Records & reports" },
  { id: "privacy", label: "Privacy Settings", icon: Lock, description: "Data & access control" },
  { id: "account", label: "Account Settings", icon: Settings, description: "Email, password & security" },
];

function ProfileContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sectionQuery = searchParams.get("section");
  const initialSection = sectionQuery && TABS.some(t => t.id === sectionQuery) ? sectionQuery : "personal";

  const [activeTab, setActiveTab] = useState(initialSection);

  useEffect(() => {
    if (sectionQuery && TABS.some(t => t.id === sectionQuery)) {
      setActiveTab(sectionQuery);
    }
  }, [sectionQuery]);

  const setTab = (tab: string) => {
    setActiveTab(tab);
    router.push(`/dashboard/profile?section=${tab}`);
  };

  const activeTabData = TABS.find(t => t.id === activeTab);

  return (
    <main className="flex flex-1 flex-col overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-white/95 backdrop-blur-md">
        <div className="flex items-center gap-4 border-t border-[var(--border-soft)] bg-white px-6 py-4 md:px-10">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] shadow-sm">
            <Settings className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[var(--primary)] leading-tight">
              Profile Management
            </h1>
            <p className="text-xs text-[var(--on-surface-muted)] font-medium mt-0.5">
              {activeTabData?.description}
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 py-8 md:px-10 lg:px-12 max-w-[1400px] mx-auto w-full">
        <div className="flex flex-col md:flex-row gap-6">

          {/* Sidebar Nav — clinical tab rail */}
          <aside className="w-full md:w-60 shrink-0">
            <div className="rounded-xl border border-[var(--border-soft)] bg-white overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-[var(--border-soft)] bg-[var(--neutral)]">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--on-surface-muted)]">Record Sections</p>
              </div>
              <nav className="flex flex-col">
                {TABS.map((tab, idx) => {
                  const isActive = activeTab === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setTab(tab.id)}
                      className={`
                          cursor-pointer relative flex items-center gap-3 px-4 py-3.5 text-left transition-all duration-150
                          ${idx !== 0 ? "border-t border-[var(--border-soft)]" : ""}
                          ${isActive
                          ? "bg-[var(--surface-low)] text-[var(--primary)]"
                          : "text-[var(--on-surface-muted)] hover:bg-[var(--neutral)] hover:text-[var(--primary)]"
                        }
                        `}
                    >
                      {/* Active left bar */}
                      <span className={`absolute left-0 top-0 h-full w-[3px] rounded-r-full transition-all duration-200 ${isActive ? "bg-[var(--primary)]" : "bg-transparent"}`} />

                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${isActive ? "bg-[var(--primary)] text-white" : "bg-[var(--neutral)] text-[var(--on-surface-muted)]"}`}>
                        <Icon className="h-4 w-4" strokeWidth={2} />
                      </div>
                      <div>
                        <p className={`text-sm font-semibold leading-tight ${isActive ? "text-[var(--primary)]" : ""}`}>{tab.label}</p>
                      </div>

                      {isActive && <ChevronRight className="ml-auto h-3.5 w-3.5 text-[var(--primary)] shrink-0" />}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Record ID badge */}
            <div className="mt-4 rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--on-surface-muted)] mb-2">Patient Record</p>
              <p className="font-mono text-xs font-semibold text-[var(--primary)] tracking-wide">MRN-20830412-A</p>
              <div className="mt-2 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-[var(--on-surface-muted)] font-medium">Record active</span>
              </div>
            </div>
          </aside>

          {/* Content Area */}
          <div className="flex-1 rounded-xl border border-[var(--border-soft)] bg-white shadow-sm min-h-[600px] overflow-hidden">
            <div className="p-6 md:p-8">
              {activeTab === "personal" && <PersonalInfoForm />}
              {activeTab === "medications" && <MedicationsManager />}
              {activeTab === "allergies" && <AllergiesManager />}
              {activeTab === "documents" && <DocumentsManager />}
              {activeTab === "privacy" && <PrivacySettings />}
              {activeTab === "account" && <AccountSettings />}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-[var(--neutral)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[var(--primary)] border-t-transparent" />
          <p className="text-xs font-mono font-semibold text-[var(--on-surface-muted)] tracking-wide uppercase">Loading record…</p>
        </div>
      </div>
    }>
      <ProfileContent />
    </Suspense>
  );
}