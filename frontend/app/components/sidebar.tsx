"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LayoutGrid, MessageSquare, User } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

export default function Sidebar() {
  const pathname = usePathname();

  const isDashboard = pathname === "/dashboard";
  const isChat = pathname === "/dashboard/medical-rag";

  return (
    <aside className="relative flex h-[100dvh] w-[4.5rem] shrink-0 flex-col items-center justify-between border-r border-[var(--border-soft)] bg-white px-3 py-6 z-40 shadow-sm">
      <div className="flex flex-col items-center gap-5">
        {/* Brand */}
        <Link
          href="/dashboard"
          aria-label="Dashboard"
          className="group relative flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)] shadow-sm transition-all duration-200 hover:bg-white hover:border-[var(--primary)] hover:scale-105"
        >
          <div className="relative h-7 w-7">
            <Image src="/logo.png" alt="Neural Hub" fill className="object-contain p-0.5" />
          </div>
          <span className="pointer-events-none absolute left-14 z-50 rounded-lg bg-[var(--primary-dark)] px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap shadow-md">
            Neural Hub
          </span>
        </Link>

        {/* Online indicator */}
        <div className="group relative flex items-center justify-center cursor-default">
          <div className="h-3 w-3 rounded-full bg-emerald-500 shadow-sm animate-pulse" />
          <span className="pointer-events-none absolute left-7 z-50 rounded-lg bg-[var(--primary-dark)] px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap shadow-md">
            Workspace Online
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-3">
        <Link
          href="/dashboard"
          aria-label="Dashboard"
          className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200 cursor-pointer ${isDashboard
            ? "bg-[var(--primary)] text-white shadow-[0_4px_14px_rgba(45,75,65,0.3)]"
            : "text-[var(--on-surface-muted)] hover:bg-[var(--neutral)] hover:text-[var(--primary)]"
            }`}
        >
          <LayoutGrid className="h-5 w-5" />
          <span className="pointer-events-none absolute left-14 z-50 rounded-lg bg-[var(--primary-dark)] px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap shadow-md">
            Dashboard
          </span>
        </Link>

        <Link
          href="/dashboard/medical-rag"
          aria-label="AI Chat"
          className={`group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200 cursor-pointer ${isChat
            ? "bg-[var(--primary)] text-white shadow-[0_4px_14px_rgba(45,75,65,0.3)]"
            : "text-[var(--on-surface-muted)] hover:bg-[var(--neutral)] hover:text-[var(--primary)]"
            }`}
        >
          <MessageSquare className="h-5 w-5" />
          <span className="pointer-events-none absolute left-14 z-50 rounded-lg bg-[var(--primary-dark)] px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap shadow-md">
            AI Chat Agent
          </span>
        </Link>

        <Link
          href="/dashboard"
          aria-label="Profile"
          className="group relative flex h-11 w-11 items-center justify-center rounded-xl text-[var(--on-surface-muted)] hover:bg-[var(--neutral)] hover:text-[var(--primary)] transition-all duration-200 cursor-pointer"
        >
          <User className="h-5 w-5" />
          <span className="pointer-events-none absolute left-14 z-50 rounded-lg bg-[var(--primary-dark)] px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap shadow-md">
            My Profile
          </span>
        </Link>
      </nav>

      {/* Clerk User Button */}
      <div className="group relative flex items-center justify-center rounded-xl p-1 hover:bg-[var(--neutral)] transition-colors">
        <UserButton appearance={{ elements: { avatarBox: "h-9 w-9 border border-[var(--border-soft)] shadow-sm" } }} />
        <span className="pointer-events-none absolute left-14 z-50 rounded-lg bg-[var(--primary-dark)] px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap shadow-md">
          User Settings
        </span>
      </div>
    </aside>
  );
}
