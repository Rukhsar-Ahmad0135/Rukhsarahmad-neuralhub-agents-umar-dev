"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { CircleDot, ChevronRight, ArrowRight } from "lucide-react";
import { profile, vitals } from "../dashboard/constants/data";

const ICON_IMAGES: Record<string, string> = {
  editProfile: "/profile_edit-removebg-preview.png",
  bloodPressure: "/blood-pressure_17084836.png",
  heartRate: "/heart_1365806.png",
  spo2: "/oxygen_saturation_3d-removebg-preview.png",
  temperature: "/temprature-removebg-preview.png",
  height: "/height.png",
  weight: "/weight-scale_10895924.png",
  bmi: "/body-mass-index_3475286.png",
  clinicalNarrative: "/medical-note.png",
  activeConditions: "/yellow_alert-removebg-preview.png",
  currentMedications: "/medicine.png",
  quickQueries: "/3dicons-shield-dynamic-color.png",
  summary: "/medical-report.png",
  pharmacy: "/medicine.png",
  labs: "/lab-removebg-preview.png",
  respiratory: "/resperatory-removebg-preview.png",
  appointments: "/docotor_appointment-removebg-preview.png",
  lastVisit: "/done_appotiment-removebg-preview.png",
  nextAppointment: "/appoitment-removebg-preview.png",
  allergies: "/health-insurance.png",
  redAlert: "/red_alert-removebg-preview.png",
  emergencyContact: "/3dicons-call-only-dynamic-color.png",
  profileManagement: "/profilejpg-removebg-preview.png",
  editPersonalInfo: "/profile_edit-removebg-preview.png",
  updateMedications: "/medicine.png",
  manageAllergies: "/health-insurance.png",
  healthDocuments: "/file-removebg-preview.png",
  privacySettings: "/privacy-removebg-preview.png",
};

function IconImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  return (
    <Image src={src} alt={alt} width={20} height={20} className={className} />
  );
}

export default function PatientOverview() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* LEFT col */}
      <div className="lg:col-span-2 space-y-5">
        {/* Identity Card */}
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--primary)] text-white text-xl font-bold shadow-md">
                AM
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--primary)]">
                  {profile.name}
                </h2>
                <p className="text-sm text-[var(--on-surface-muted)]">
                  {profile.age} years • {profile.gender} • {profile.bloodGroup}
                </p>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                  Active Patient
                </span>
              </div>
            </div>
            <Link
              href="/profile/edit"
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] px-3 py-2 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--neutral)] transition-all duration-200"
            >
              <IconImage
                src={ICON_IMAGES.editProfile}
                alt="Edit Profile"
                className="h-3.5 w-3.5 object-contain"
              />
              Edit Profile
            </Link>
          </div>

          {/* Vitals Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {vitals.map((v) => {
              const iconSrc =
                v.label === "Blood Pressure"
                  ? ICON_IMAGES.bloodPressure
                  : v.label === "Heart Rate"
                    ? ICON_IMAGES.heartRate
                    : v.label === "SpO₂"
                      ? ICON_IMAGES.spo2
                      : ICON_IMAGES.temperature;
              return (
                <div
                  key={v.label}
                  className="rounded-xl bg-[var(--neutral)] p-3.5 text-center"
                >
                  <div className={`flex justify-center mb-1.5 ${v.color}`}>
                    <IconImage
                      src={iconSrc}
                      alt={v.label}
                      className="h-4 w-4 object-contain"
                    />
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--on-surface-muted)] font-mono">
                    {v.label}
                  </p>
                  <p className="mt-0.5 text-base font-bold text-[var(--primary)]">
                    {v.value}
                  </p>
                  <p className="text-[10px] text-[var(--on-surface-muted)]">
                    {v.unit}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Biometrics row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[var(--neutral)] p-3.5 text-center">
              <div className="flex justify-center mb-1.5 text-[var(--secondary-dark)]">
                <IconImage
                  src={ICON_IMAGES.height}
                  alt="Height"
                  className="h-4 w-4 object-contain"
                />
              </div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--on-surface-muted)] font-mono">
                Height
              </p>
              <p className="mt-0.5 text-sm font-bold text-[var(--primary)]">
                {profile.height}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--neutral)] p-3.5 text-center">
              <div className="flex justify-center mb-1.5 text-[var(--secondary-dark)]">
                <IconImage
                  src={ICON_IMAGES.weight}
                  alt="Weight"
                  className="h-4 w-4 object-contain"
                />
              </div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--on-surface-muted)] font-mono">
                Weight
              </p>
              <p className="mt-0.5 text-sm font-bold text-[var(--primary)]">
                {profile.weight}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--neutral)] p-3.5 text-center">
              <div className="flex justify-center mb-1.5 text-emerald-600">
                <IconImage
                  src={ICON_IMAGES.bmi}
                  alt="BMI"
                  className="h-4 w-4 object-contain"
                />
              </div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--on-surface-muted)] font-mono">
                BMI
              </p>
              <p className="mt-0.5 text-sm font-bold text-emerald-700">
                {profile.bmi} — Normal
              </p>
            </div>
          </div>
        </div>

        {/* Case Narrative */}
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <IconImage
              src={ICON_IMAGES.clinicalNarrative}
              alt="Clinical Narrative"
              className="h-4 w-4 object-contain"
            />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)] font-mono">
              Clinical Narrative
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-[var(--on-surface-muted)]">
            {profile.summary}
          </p>

          <div className="mt-4 grid sm:grid-cols-2 gap-4">
            {/* Active Conditions */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <IconImage
                  src={ICON_IMAGES.activeConditions}
                  alt="Active Conditions"
                  className="h-3.5 w-3.5 object-contain"
                />
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--on-surface-muted)] font-mono">
                  Active Conditions
                </p>
              </div>
              <ul className="space-y-1.5">
                {profile.conditions.map((c) => (
                  <li
                    key={c}
                    className="flex items-center gap-2 text-xs text-[var(--on-surface)]"
                  >
                    <CircleDot
                      className="h-3 w-3 text-amber-500 shrink-0"
                      strokeWidth={2}
                    />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            {/* Current Medications */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <IconImage
                  src={ICON_IMAGES.currentMedications}
                  alt="Current Medications"
                  className="h-3.5 w-3.5 object-contain"
                />
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--on-surface-muted)] font-mono">
                  Current Medications
                </p>
              </div>
              <ul className="space-y-1.5">
                {profile.medications.map((m) => (
                  <li
                    key={m}
                    className="flex items-center gap-2 text-xs text-[var(--on-surface)]"
                  >
                    <CircleDot
                      className="h-3 w-3 text-[var(--primary)] shrink-0"
                      strokeWidth={2}
                    />
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Quick Query Templates */}
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <IconImage
                  src={ICON_IMAGES.quickQueries}
                  alt="Quick Clinical Queries"
                  className="h-4 w-4 object-contain"
                />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)] font-mono">
                  Quick Clinical Queries
                </h3>
              </div>
              <p className="text-xs text-[var(--on-surface-muted)] ml-6">
                Launch pre-built queries into the RAG agent
              </p>
            </div>
            <Link
              href="/dashboard/medical-rag"
              className="cursor-pointer text-xs font-semibold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              Open Agent <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                title: "Draft Patient Summary",
                q: "Draft a comprehensive summary of the patient's medical history.",
                badge: "Summary",
                iconSrc: ICON_IMAGES.summary,
              },
              {
                title: "Review Active Medications",
                q: "List all active medications, dosages, and verify drug-drug interactions.",
                badge: "Pharmacy",
                iconSrc: ICON_IMAGES.pharmacy,
              },
              {
                title: "Analyze Latest Lab Report",
                q: "Examine the latest lab report findings and highlight abnormal values.",
                badge: "Labs",
                iconSrc: ICON_IMAGES.labs,
              },
              {
                title: "Search Asthma History",
                q: "Search patient files for historic asthma symptoms or respiratory complications.",
                badge: "Respiratory",
                iconSrc: ICON_IMAGES.respiratory,
              },
            ].map((tpl) => (
              <Link
                key={tpl.title}
                href={`/dashboard/medical-rag?query=${encodeURIComponent(tpl.q)}`}
                className="cursor-pointer group flex flex-col gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--neutral)]/40 p-4 transition-all duration-200 hover:border-[var(--primary)] hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <IconImage
                      src={tpl.iconSrc}
                      alt={tpl.badge}
                      className="h-3.5 w-3.5 object-contain"
                    />
                    <span className="inline-block rounded-lg border border-[var(--border-soft)] bg-white px-2 py-0.5 text-[10px] font-bold text-[var(--primary)] uppercase tracking-wider">
                      {tpl.badge}
                    </span>
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[var(--on-surface-muted)] group-hover:text-[var(--primary)] transition-colors duration-200"
                    strokeWidth={2}
                  />
                </div>
                <h4 className="text-sm font-semibold text-[var(--primary)]">
                  {tpl.title}
                </h4>
                <p className="text-xs text-[var(--on-surface-muted)] leading-relaxed line-clamp-2">
                  {tpl.q}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT col */}
      <div className="space-y-5">
        {/* Appointments */}
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <IconImage
              src={ICON_IMAGES.appointments}
              alt="Appointments"
              className="h-4 w-4 object-contain"
            />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary)] font-mono">
              Appointments
            </h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl bg-[var(--neutral)] p-3.5">
              <IconImage
                src={ICON_IMAGES.lastVisit}
                alt="Last Visit"
                className="h-4 w-4 mt-0.5 shrink-0 object-contain"
              />
              <div>
                <p className="text-[10px] font-bold uppercase text-[var(--on-surface-muted)] font-mono">
                  Last Visit
                </p>
                <p className="text-sm font-semibold text-[var(--primary)]">
                  {profile.lastVisit}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3.5">
              <IconImage
                src={ICON_IMAGES.nextAppointment}
                alt="Next Appointment"
                className="h-4 w-4 mt-0.5 shrink-0 object-contain"
              />
              <div>
                <p className="text-[10px] font-bold uppercase text-emerald-700 font-mono">
                  Next Appointment
                </p>
                <p className="text-sm font-semibold text-emerald-800">
                  {profile.nextAppointment}
                </p>
              </div>
            </div>
          </div>
          <Link
            href="/appointments"
            className="cursor-pointer mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-soft)] py-2.5 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--neutral)] transition-all duration-200"
          >
            <IconImage
              src={ICON_IMAGES.appointments}
              alt="Manage Appointments"
              className="h-3.5 w-3.5 object-contain"
            />
            Manage Appointments
          </Link>
        </div>

        {/* Known Allergies */}
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <IconImage
              src={ICON_IMAGES.allergies}
              alt="Known Allergies"
              className="h-4 w-4 object-contain"
            />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary)] font-mono">
              Known Allergies
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.allergies.map((a) => (
              <span
                key={a}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700"
              >
                <IconImage
                  src={ICON_IMAGES.redAlert}
                  alt={a}
                  className="h-3 w-3 object-contain"
                />
                {a}
              </span>
            ))}
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <IconImage
              src={ICON_IMAGES.emergencyContact}
              alt="Emergency Contact"
              className="h-4 w-4 object-contain"
            />
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 font-mono">
              Emergency Contact
            </h3>
          </div>
          <p className="text-sm font-semibold text-amber-900">
            {profile.emergencyContact}
          </p>
          <p className="mt-0.5 text-xs text-amber-700">
            {profile.emergencyPhone}
          </p>
        </div>

        {/* Profile Management */}
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <IconImage
              src={ICON_IMAGES.profileManagement}
              alt="Profile Management"
              className="h-4 w-4 object-contain"
            />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--primary)] font-mono">
              Profile Management
            </h3>
          </div>
          <div className="space-y-1">
            {[
              {
                label: "Edit Personal Info",
                href: "/profile/edit",
                iconSrc: ICON_IMAGES.editPersonalInfo,
              },
              {
                label: "Update Medications",
                href: "/profile/medications",
                iconSrc: ICON_IMAGES.updateMedications,
              },
              {
                label: "Manage Allergies",
                href: "/profile/allergies",
                iconSrc: ICON_IMAGES.manageAllergies,
              },
              {
                label: "Health Documents",
                href: "/profile/documents",
                iconSrc: ICON_IMAGES.healthDocuments,
              },
              {
                label: "Privacy Settings",
                href: "/profile/privacy",
                iconSrc: ICON_IMAGES.privacySettings,
              },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="cursor-pointer flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--neutral)] hover:text-[var(--primary)] transition-all duration-200 group"
              >
                <div className="flex items-center gap-2">
                  <IconImage
                    src={item.iconSrc}
                    alt={item.label}
                    className="h-3.5 w-3.5 object-contain"
                  />
                  {item.label}
                </div>
                <ChevronRight
                  className="h-3.5 w-3.5 text-[var(--on-surface-muted)]"
                  strokeWidth={2}
                />
              </Link>
            ))}
          </div>
        </div>

        {/* Notice */}
        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <IconImage
              src={ICON_IMAGES.clinicalNarrative}
              alt="Notice"
              className="h-4 w-4 object-contain"
            />
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-800 font-mono">
              Notice
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-sky-800">
            All document analysis is executed dynamically inside your local RAG
            workspace. Verify findings against source PDF documents before
            clinical administration.
          </p>
        </div>
      </div>
    </div>
  );
}
