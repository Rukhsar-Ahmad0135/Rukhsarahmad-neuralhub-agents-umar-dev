"use client";

import React, { useState } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { 
  Mail, 
  Shield, 
  Link2, 
  Key, 
  LogOut, 
  Trash2, 
  AlertTriangle, 
  Loader2, 
  CheckCircle2,
  User as UserIcon,
  type LucideIcon
} from "lucide-react";
import { deleteUserAccount } from "../../../actions/user";

type ConfirmModalType = "delete" | "signout" | null;

function SectionHeader({ label, icon: Icon }: { label: string; icon: LucideIcon }) {
  return (
    <div className="flex items-center gap-2.5 mb-5">
      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--surface-low)] border border-[var(--border-soft)]">
        <Icon className="h-3.5 w-3.5 text-[var(--primary)]" strokeWidth={2.5} />
      </div>
      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--on-surface-muted)]">{label}</span>
      <div className="flex-1 h-px bg-[var(--border-soft)]" />
    </div>
  );
}

function InfoCard({ 
  icon: Icon, 
  title, 
  description, 
  children,
  variant = "default"
}: { 
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
  variant?: "default" | "danger";
}) {
  const variantStyles = variant === "danger" 
    ? "border-red-200 bg-red-50/40" 
    : "border-[var(--border-soft)] bg-white";

  const iconStyles = variant === "danger"
    ? "bg-red-100 border-red-200 text-red-600"
    : "bg-[var(--surface-low)] border-[var(--border-soft)] text-[var(--primary)]";

  return (
    <div className={`rounded-xl border ${variantStyles} p-5 shadow-sm`}>
      <div className="flex items-start gap-4">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconStyles}`}>
          <Icon className="h-4 w-4" strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[var(--primary)]">{title}</p>
          <p className="text-xs text-[var(--on-surface-muted)] mt-1 leading-relaxed">{description}</p>
          <div className="mt-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function ConfirmModal({
  type,
  onConfirm,
  onCancel,
  isLoading
}: {
  type: ConfirmModalType;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  if (!type) return null;

  const config = {
    delete: {
      icon: Trash2,
      title: "Delete Account Permanently?",
      description: "This will permanently delete your account, all health records, medications, allergies, and documents. This action cannot be undone.",
      confirmText: "Delete Account",
      confirmClass: "bg-red-600 hover:bg-red-700 text-white"
    },
    signout: {
      icon: LogOut,
      title: "Sign Out?",
      description: "You will be signed out of your account. You can sign back in anytime.",
      confirmText: "Sign Out",
      confirmClass: "bg-[var(--primary)] hover:bg-[var(--primary-light)] text-white"
    }
  }[type];

  const Icon = config.icon;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onCancel}
    >
      <div 
        className="bg-white rounded-2xl border border-[var(--border-soft)] shadow-2xl p-6 max-w-md w-full animate-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center mb-4">
          <div className={`h-14 w-14 rounded-full flex items-center justify-center ${type === 'delete' ? 'bg-red-100' : 'bg-[var(--surface-low)]'}`}>
            <Icon className={`h-7 w-7 ${type === 'delete' ? 'text-red-600' : 'text-[var(--primary)]'}`} strokeWidth={2} />
          </div>
        </div>
        
        <h3 className="text-lg font-bold text-[var(--primary)] text-center mb-2 tracking-tight">
          {config.title}
        </h3>
        <p className="text-sm text-[var(--on-surface-muted)] text-center mb-6 leading-relaxed">
          {config.description}
        </p>

        <div className="flex gap-3">
          <button 
            onClick={onCancel}
            disabled={isLoading}
            className="cursor-pointer flex-1 rounded-xl bg-[var(--neutral)] px-4 py-2.5 text-sm font-semibold text-[var(--on-surface)] hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            disabled={isLoading}
            className={`cursor-pointer flex-1 flex justify-center items-center rounded-xl px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-70 disabled:cursor-not-allowed ${config.confirmClass}`}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              config.confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AccountSettings() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [confirmModal, setConfirmModal] = useState<ConfirmModalType>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const handleDeleteAccount = async () => {
    setIsActionLoading(true);
    try {
      await deleteUserAccount();
      await signOut({ redirectUrl: "/sign-up" });
    } catch (error) {
      console.error("Error deleting account:", error);
      setIsActionLoading(false);
      setConfirmModal(null);
    }
  };

  const handleSignOut = async () => {
    setIsActionLoading(true);
    try {
      await signOut({ redirectUrl: "/sign-in" });
    } catch (error) {
      console.error("Error signing out:", error);
      setIsActionLoading(false);
      setConfirmModal(null);
    }
  };

  const handleChangePassword = async () => {
    setIsActionLoading(true);
    try {
      // Must sign out first, otherwise Clerk middleware redirects active sessions away from auth pages
      await signOut({ redirectUrl: "/change-password" });
    } catch (error) {
      console.error("Error signing out for password change:", error);
      setIsActionLoading(false);
    }
  };

  if (!isLoaded || !user) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
          <p className="text-xs font-mono font-semibold text-[var(--on-surface-muted)] tracking-wide uppercase">Loading account…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-1 duration-300">
      
      {/* Page Header */}
      <div className="pb-5 border-b border-[var(--border-soft)]">
        <h2 className="text-xl font-bold text-[var(--primary)] tracking-tight">Account Settings</h2>
        <p className="text-sm text-[var(--on-surface-muted)] mt-1">
          Manage your account credentials, connected services, and security.
        </p>
      </div>

      {/* Profile Information */}
      <div>
        <SectionHeader label="Profile Information" icon={UserIcon} />
        <div className="rounded-xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4 flex-wrap">
            <img 
              src={user.imageUrl} 
              alt={user.fullName || "Profile"} 
              className="h-16 w-16 rounded-xl object-cover border-2 border-[var(--border-soft)] shadow-sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-base font-bold text-[var(--primary)]">{user.fullName || "No name set"}</p>
              <p className="text-xs text-[var(--on-surface-muted)] mt-0.5 font-mono truncate">
                ID: {user.id}
              </p>
              <p className="text-xs text-[var(--on-surface-muted)] mt-1">
                Member since {new Date(user.createdAt!).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Email Addresses */}
      <div>
        <SectionHeader label="Email Addresses" icon={Mail} />
        <InfoCard
          icon={Mail}
          title="Primary Email"
          description="This email is used for account notifications and recovery."
        >
          <div className="space-y-2">
            {user.emailAddresses.map((email) => (
              <div 
                key={email.id} 
                className="flex items-center justify-between p-3 rounded-lg bg-[var(--neutral)] border border-[var(--border-soft)]"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--on-surface)] truncate font-mono">
                    {email.emailAddress}
                  </p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {email.id === user.primaryEmailAddressId && (
                      <span className="inline-flex items-center rounded-md bg-[var(--primary)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--primary)] uppercase tracking-wide">
                        Primary
                      </span>
                    )}
                    {email.verification?.status === "verified" && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 uppercase tracking-wide">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </InfoCard>
      </div>

      {/* Connected Accounts */}
      {user.externalAccounts && user.externalAccounts.length > 0 && (
        <div>
          <SectionHeader label="Connected Accounts" icon={Link2} />
          <InfoCard
            icon={Link2}
            title="Social & OAuth Connections"
            description="Third-party accounts linked to your profile for easy sign-in."
          >
            <div className="space-y-2">
              {user.externalAccounts.map((account) => (
                <div 
                  key={account.id} 
                  className="flex items-center gap-3 p-3 rounded-lg bg-[var(--neutral)] border border-[var(--border-soft)]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[var(--border-soft)] font-bold text-[var(--primary)] text-sm">
                    {account.provider.replace('oauth_', '').charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[var(--on-surface)] capitalize">
                      {account.provider.replace('oauth_', '')}
                    </p>
                    <p className="text-xs text-[var(--on-surface-muted)] mt-0.5 font-mono truncate">
                      {account.emailAddress || account.username || "Connected"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 uppercase tracking-wide">
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </span>
                </div>
              ))}
            </div>
          </InfoCard>
        </div>
      )}

      {/* Security Actions */}
      <div>
        <SectionHeader label="Security & Access" icon={Shield} />
        
        <div className="space-y-4">
          {/* Change Password */}
          <InfoCard
            icon={Key}
            title="Password"
            description="Update your password to keep your account secure. Use a strong, unique password."
          >
            <button
              onClick={handleChangePassword}
              className="cursor-pointer flex items-center gap-2 rounded-full border border-[var(--primary)] bg-white px-5 py-2.5 text-sm font-bold text-[var(--primary)] hover:bg-[var(--surface-low)] transition-colors shadow-sm"
            >
              <Key className="h-4 w-4" />
              Change Password
            </button>
          </InfoCard>

          {/* Sign Out */}
          <InfoCard
            icon={LogOut}
            title="Sign Out"
            description="End your current session. You can sign back in anytime with your credentials."
          >
            <button
              onClick={() => setConfirmModal("signout")}
              className="cursor-pointer flex items-center gap-2 rounded-full border border-[var(--primary)] bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--primary-light)] transition-colors shadow-sm"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </InfoCard>
        </div>
      </div>

      {/* Danger Zone */}
      <div>
        <SectionHeader label="Danger Zone" icon={AlertTriangle} />
        
        <InfoCard
          icon={Trash2}
          title="Delete Account"
          description="Permanently delete your account and all associated data. This includes all health records, medications, allergies, and documents."
          variant="danger"
        >
          <div className="flex items-start gap-2 rounded-lg bg-red-100 border border-red-200 px-3 py-2 mb-4">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 font-semibold leading-relaxed">
              Warning: This action is permanent and cannot be undone. All your data will be permanently deleted.
            </p>
          </div>
          <button
            onClick={() => setConfirmModal("delete")}
            className="cursor-pointer flex items-center gap-2 rounded-full border-2 border-red-600 bg-white px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-600 hover:text-white transition-all shadow-sm"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account Permanently
          </button>
        </InfoCard>
      </div>

      {/* Clerk Attribution */}
      <div className="pt-5 border-t border-[var(--border-soft)]">
        <div className="flex items-center justify-between text-xs text-[var(--on-surface-muted)] flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" />
            <span>Authentication secured by <span className="font-bold text-[var(--on-surface)]">Clerk</span></span>
          </div>
          <span className="font-mono">v7.0.1</span>
        </div>
      </div>

      {/* Confirmation Modals */}
      {confirmModal && (
        <ConfirmModal
          type={confirmModal}
          onConfirm={confirmModal === "delete" ? handleDeleteAccount : handleSignOut}
          onCancel={() => setConfirmModal(null)}
          isLoading={isActionLoading}
        />
      )}
    </div>
  );
}
