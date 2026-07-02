"use client";

import React, { useState } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { useRouter } from "next/navigation";

export default function CustomUserMenu() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  if (!isLoaded || !user) return <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--border-soft)]" />;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-white p-1 pr-2 shadow-sm hover:border-[var(--primary)] transition-all duration-200 cursor-pointer"
      >
        <img 
          src={user.imageUrl} 
          alt={user.fullName || "User Avatar"} 
          width={32} 
          height={32} 
          className="rounded-full object-cover"
        />
        <ChevronDown className={`h-4 w-4 text-[var(--on-surface-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          {/* Backdrop for closing */}
          <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />
          
          <div className="absolute right-0 top-full mt-2 w-80 origin-top-right rounded-2xl border border-[var(--border-soft)] bg-white shadow-xl z-50 animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
            
            {/* Header: Profile */}
            <div className="p-4 border-b border-[var(--border-soft)] bg-[var(--neutral)]/50">
              <div className="flex items-center gap-3">
                <img 
                  src={user.imageUrl} 
                  alt={user.fullName || "Avatar"} 
                  width={48} 
                  height={48} 
                  className="rounded-full object-cover border border-[var(--border-soft)] shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-[var(--on-surface)] tracking-tight">
                    {user.fullName}
                  </p>
                  <p className="text-xs font-medium text-[var(--on-surface-muted)] mt-0.5">Profile Details</p>
                </div>
              </div>
            </div>

            {/* Email Addresses */}
            <div className="p-4 border-b border-[var(--border-soft)]">
              <span className="text-[10px] font-bold text-[var(--on-surface-muted)] uppercase tracking-wider mb-2.5 block">Email addresses</span>
              {user.emailAddresses.map((email) => (
                <div key={email.id} className="flex items-center justify-between py-1">
                  <p className="text-sm text-[var(--on-surface)] truncate pr-2 font-medium">
                    {email.emailAddress}
                  </p>
                  {email.id === user.primaryEmailAddressId && (
                    <span className="shrink-0 rounded-md bg-[var(--primary)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--primary)]">
                      Primary
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Connected Accounts */}
            {user.externalAccounts && user.externalAccounts.length > 0 && (
              <div className="p-4 border-b border-[var(--border-soft)]">
                <span className="text-[10px] font-bold text-[var(--on-surface-muted)] uppercase tracking-wider mb-2.5 block">Connected accounts</span>
                {user.externalAccounts.map((acc) => (
                  <div key={acc.id} className="flex items-center gap-3 py-1">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--neutral)] border border-[var(--border-soft)] font-bold text-[var(--primary)] text-xs">
                      {acc.provider.replace('oauth_', '').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--on-surface)] capitalize">{acc.provider.replace('oauth_', '')}</p>
                      <p className="text-xs text-[var(--on-surface-muted)] mt-0.5">• {acc.emailAddress}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Actions & Footer */}
            <div className="p-2 bg-[var(--neutral)]/30">
              <button
                onClick={() => { setIsOpen(false); router.push("/dashboard/profile"); }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--on-surface)] hover:bg-[var(--neutral)] hover:text-[var(--primary)] transition-colors"
              >
                <Settings className="h-4 w-4" />
                Account Settings
              </button>
              <button
                onClick={() => { setIsOpen(false); signOut({ redirectUrl: "/sign-in" }); }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors mt-1"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>

            {/* Clerk Branding */}
            <div className="px-4 py-2.5 bg-[var(--neutral)] border-t border-[var(--border-soft)] flex justify-between items-center">
              <div className="flex items-center gap-1 opacity-60">
                <span className="text-[10px] font-medium text-[var(--on-surface-muted)]">Secured by</span>
                <span className="text-[11px] font-bold text-[var(--on-surface)] tracking-tight">clerk</span>
              </div>
              <span className="text-[10px] text-[var(--on-surface-muted)] font-medium">Development mode</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
