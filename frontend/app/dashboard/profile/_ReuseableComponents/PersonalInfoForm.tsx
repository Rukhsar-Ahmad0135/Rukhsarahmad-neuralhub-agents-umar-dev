"use client";

import React, { useState } from "react";
import { Loader2, CheckCircle2, User, Ruler, Weight, Phone, Droplets, LucideIcon } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { profile } from "../../constants/data";
import CustomDropdown from "../../../components/ui/CustomDropdown";
import { DatePickerSimple } from "../../../components/ui/date-picker-simple";

const FIELD_CLASS =
  "h-10 w-full px-3 rounded-lg border border-[var(--border-soft)] bg-[var(--neutral)] text-sm font-medium outline-none focus:border-[var(--primary)] focus:bg-white focus:ring-2 focus:ring-[var(--primary)]/15 transition-all text-[var(--on-surface)] placeholder:text-[var(--on-surface-muted)]/50";

const SELECT_CLASS =
  "h-10 w-full pl-3 pr-9 rounded-lg border border-[var(--border-soft)] bg-[var(--neutral)] text-sm font-medium outline-none focus:border-[var(--primary)] focus:bg-white focus:ring-2 focus:ring-[var(--primary)]/15 transition-all text-[var(--on-surface)] cursor-pointer appearance-none hover:border-[var(--primary)] hover:bg-white";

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

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-xs font-semibold text-[var(--on-surface-muted)] uppercase tracking-[0.1em] mb-1.5 block">
      {children}
    </label>
  );
}

function InputWithUnit({ unit, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { unit?: string }) {
  return (
    <div className="relative">
      <input {...props} className={`${FIELD_CLASS} ${unit ? "pr-12" : ""}`} />
      {unit && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-[var(--on-surface-muted)] pointer-events-none">
          {unit}
        </span>
      )}
    </div>
  );
}

const BLOOD_TYPES = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Unknown"];

export default function PersonalInfoForm() {
  const { user } = useUser();
  const [personalInfo, setPersonalInfo] = useState({
    name: user?.fullName || profile.name,
    dob: "1983-04-12",
    gender: profile.gender,
    bloodType: profile.bloodGroup,
    height: profile.height,
    weight: profile.weight,
    emergencyContact: profile.emergencyContact,
    emergencyPhone: profile.emergencyPhone,
  });

  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // Update state when Clerk user loads
  React.useEffect(() => {
    if (user && user.fullName) {
      setPersonalInfo(prev => ({ ...prev, name: user.fullName || "" }));
    }
  }, [user?.fullName]);

  const handleSave = async () => {
    setSaveStatus("saving");
    try {
      if (user) {
        const parts = personalInfo.name.trim().split(" ");
        const firstName = parts[0] || "";
        const lastName = parts.slice(1).join(" ") || "";
        await user.update({ firstName, lastName });
      }
      setSaveStatus("saved");
      setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch (error) {
      console.error("Error updating profile:", error);
      setSaveStatus("idle");
    }
  };

  const set = (key: string, val: string) => setPersonalInfo(prev => ({ ...prev, [key]: val }));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-1 duration-300">

      {/* Page Header */}
      <div className="pb-5 border-b border-[var(--border-soft)]">
        <h2 className="text-xl font-bold text-[var(--primary)] tracking-tight">Personal Information</h2>
        <p className="text-sm text-[var(--on-surface-muted)] mt-1">
          Update demographics, biometrics, and emergency contact details.
        </p>
      </div>

      {/* Basic Details */}
      <div>
        <SectionHeader label="Basic Details" icon={User} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <div>
            <FieldLabel htmlFor="fullName">Full Name</FieldLabel>
            <input
              id="fullName"
              type="text"
              value={personalInfo.name}
              onChange={e => set("name", e.target.value)}
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <FieldLabel htmlFor="dob">Date of Birth</FieldLabel>
            <DatePickerSimple
              value={personalInfo.dob}
              onChange={(val) => set("dob", val)}
            />
            <p className="text-xs text-[var(--on-surface-muted)] mt-1.5 font-mono">
              Age: {new Date().getFullYear() - new Date(personalInfo.dob).getFullYear()} yrs
            </p>
          </div>

          <div className="md:col-span-2">
            <FieldLabel htmlFor="gender">Biological Sex / Gender</FieldLabel>
            <div className="w-full md:w-1/2">
              <CustomDropdown
                options={["Male", "Female", "Other", "Prefer not to say"]}
                value={personalInfo.gender}
                onChange={val => set("gender", val)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Biometrics */}
      <div>
        <SectionHeader label="Biometrics" icon={Ruler} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">

          <div>
            <FieldLabel htmlFor="bloodType">Blood Group</FieldLabel>
            <CustomDropdown
              options={BLOOD_TYPES}
              value={personalInfo.bloodType}
              onChange={val => set("bloodType", val)}
              icon={Droplets}
            />
          </div>

          <div>
            <FieldLabel htmlFor="height">Height</FieldLabel>
            <InputWithUnit
              id="height"
              type="text"
              value={personalInfo.height}
              onChange={e => set("height", e.target.value)}
              placeholder="e.g. 175"
              unit="cm"
            />
          </div>

          <div>
            <FieldLabel htmlFor="weight">Weight</FieldLabel>
            <InputWithUnit
              id="weight"
              type="text"
              value={personalInfo.weight}
              onChange={e => set("weight", e.target.value)}
              placeholder="e.g. 70"
              unit="kg"
            />
          </div>
        </div>

        {/* BMI quick-calc display */}
        {personalInfo.height && personalInfo.weight && (() => {
          const h = parseFloat(personalInfo.height) / 100;
          const w = parseFloat(personalInfo.weight);
          if (!h || !w) return null;
          const bmi = (w / (h * h)).toFixed(1);
          const cat = +bmi < 18.5 ? "Underweight" : +bmi < 25 ? "Normal" : +bmi < 30 ? "Overweight" : "Obese";
          const color = +bmi < 18.5 ? "text-blue-600 bg-blue-50 border-blue-200" : +bmi < 25 ? "text-emerald-700 bg-emerald-50 border-emerald-200" : +bmi < 30 ? "text-amber-700 bg-amber-50 border-amber-200" : "text-red-700 bg-red-50 border-red-200";
          return (
            <div className={`mt-4 inline-flex items-center gap-2.5 rounded-lg border px-4 py-2 ${color}`}>
              <span className="text-xs font-bold uppercase tracking-wider">BMI</span>
              <span className="font-mono text-sm font-bold">{bmi}</span>
              <span className="text-xs font-medium opacity-80">— {cat}</span>
            </div>
          );
        })()}
      </div>

      {/* Emergency Contact */}
      <div>
        <SectionHeader label="Emergency Contact" icon={Phone} />
        <div className="rounded-xl border border-red-200 bg-red-50/40 p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
            <div>
              <FieldLabel htmlFor="emName">Name & Relationship</FieldLabel>
              <input
                id="emName"
                type="text"
                value={personalInfo.emergencyContact}
                onChange={e => set("emergencyContact", e.target.value)}
                placeholder="e.g. Sarah Johnson (Spouse)"
                className="h-10 w-full px-3 rounded-lg border border-red-200 bg-white text-sm font-medium outline-none focus:border-red-400 focus:ring-2 focus:ring-red-400/15 transition-all text-[var(--on-surface)] placeholder:text-red-300"
              />
            </div>
            <div>
              <FieldLabel htmlFor="emPhone">Phone Number</FieldLabel>
              <input
                id="emPhone"
                type="tel"
                value={personalInfo.emergencyPhone}
                onChange={e => set("emergencyPhone", e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="h-10 w-full px-3 rounded-lg border border-red-200 bg-white text-sm font-medium font-mono outline-none focus:border-red-400 focus:ring-2 focus:ring-red-400/15 transition-all text-[var(--on-surface)] placeholder:text-red-300"
              />
              <p className="text-xs text-red-600/60 mt-1.5">Include country code if international</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Save */}
      <div className="flex items-center justify-between border-t border-[var(--border-soft)] pt-5">
        {saveStatus === "saved" && savedAt ? (
          <p className="text-xs font-mono text-emerald-600 font-semibold">
            ✓ Saved at {savedAt}
          </p>
        ) : (
          <p className="text-xs text-[var(--on-surface-muted)]">Unsaved changes will be lost on navigation.</p>
        )}
        <button
          onClick={handleSave}
          disabled={saveStatus === "saving"}
          className="cursor-pointer btn btn-primary flex items-center justify-center min-w-[140px] text-sm py-2.5 px-6 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {saveStatus === "idle" && "Save Changes"}
          {saveStatus === "saving" && <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving…</>}
          {saveStatus === "saved" && <><CheckCircle2 className="h-4 w-4 mr-2" /> Saved</>}
        </button>
      </div>
    </div>
  );
}