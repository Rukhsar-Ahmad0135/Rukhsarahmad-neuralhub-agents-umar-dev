import React from "react";
import Sidebar from "../components/sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[var(--neutral)] text-[var(--on-surface)]">
      <Sidebar />
      {children}
    </div>
  );
}
