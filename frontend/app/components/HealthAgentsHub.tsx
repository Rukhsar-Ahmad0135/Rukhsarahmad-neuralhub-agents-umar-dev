"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  ArrowRight,
  BriefcaseMedical,
  Stethoscope,
} from "lucide-react";
import {
  AgentCategory,
  AGENTS,
  CATEGORIES,
  CAT_META,
} from "../dashboard/constants/data";

const CATEGORY_IMAGES: Record<string, string> = {
  All: "/stethoscope.png",
  Cardiology: "/heart_1365806.png",
  Pulmonology: "/resperatory-removebg-preview.png",
  Neurology: "/brain-removebg-preview.png",
  Oncology: "/conology_cancer-removebg-preview.png",
  "Mental Health": "/mental_health-removebg-preview.png",
  Nutrition: "/nutration-removebg-preview.png",
  Pharmacology: "/medicine.png",
  Diagnostics: "/diagnostics-removebg-preview.png",
  "Chronic Care": "/chronicn-removebg-preview.png",
  Emergency: "/3dicons-shield-dynamic-color.png",
};

function CategoryIcon({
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

export default function HealthAgentsHub() {
  const [activeCategory, setActiveCategory] = useState<AgentCategory>("All");
  const [search, setSearch] = useState("");

  const filteredAgents = useMemo(() => {
    return AGENTS.filter((a) => {
      const matchCat =
        activeCategory === "All" || a.category === activeCategory;
      const matchSearch =
        search.trim() === "" ||
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.description.toLowerCase().includes(search.toLowerCase()) ||
        a.category.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [activeCategory, search]);

  return (
    <div className="space-y-5">
      {/* Hub Header + Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BriefcaseMedical
              className="h-5 w-5 text-[var(--primary)]"
              strokeWidth={2}
            />
            <h2 className="text-xl font-bold text-[var(--primary)]">
              Health Agents Hub
            </h2>
          </div>
          <p className="text-sm text-[var(--on-surface-muted)] ml-7">
            {filteredAgents.length} agent
            {filteredAgents.length !== 1 ? "s" : ""} across{" "}
            {CATEGORIES.length - 1} specialties
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--on-surface-muted)]">
            <Search className="h-4 w-4" strokeWidth={2} />
          </div>
          <input
            id="agent-search"
            type="text"
            placeholder="Search agents or specialties…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-soft)] bg-white py-2.5 pl-9 pr-4 text-sm text-[var(--on-surface)] placeholder-[var(--on-surface-muted)] shadow-sm outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/10 transition-all duration-200"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const count =
            cat === "All"
              ? AGENTS.length
              : AGENTS.filter((a) => a.category === cat).length;
          const meta = CAT_META[cat];
          const iconSrc = CATEGORY_IMAGES[cat] ?? CATEGORY_IMAGES.All;
          return (
            <button
              key={cat}
              id={`cat-${cat.replace(/\s/g, "-").toLowerCase()}`}
              onClick={() => setActiveCategory(cat)}
              className={`cursor-pointer inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                activeCategory === cat
                  ? "bg-[var(--primary)] border-[var(--primary)] text-white shadow-sm"
                  : "bg-white border-[var(--border-soft)] text-[var(--on-surface-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
              }`}
            >
              <CategoryIcon
                src={iconSrc}
                alt={cat}
                className="h-3 w-3 object-contain"
              />
              {cat}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${activeCategory === cat ? "bg-white/20 text-white" : "bg-[var(--neutral)] text-[var(--on-surface-muted)]"}`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Agent Grid */}
      {filteredAgents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-soft)] bg-white py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--neutral)]">
            <Search
              className="h-5 w-5 text-[var(--on-surface-muted)]"
              strokeWidth={2}
            />
          </div>
          <p className="text-sm font-semibold text-[var(--on-surface)]">
            No agents found
          </p>
          <p className="mt-1 text-xs text-[var(--on-surface-muted)]">
            Try a different search term or category
          </p>
          <button
            onClick={() => {
              setSearch("");
              setActiveCategory("All");
            }}
            className="cursor-pointer mt-4 rounded-xl border border-[var(--border-soft)] px-4 py-2 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--neutral)] transition-all duration-200"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredAgents.map((agent) => {
            const meta = CAT_META[agent.category];
            const iconSrc =
              CATEGORY_IMAGES[agent.category] ?? CATEGORY_IMAGES.All;
            return (
              <Link
                key={agent.id}
                href={agent.href}
                id={`agent-card-${agent.id}`}
                className="cursor-pointer group relative flex flex-col gap-3 rounded-2xl border border-[var(--border-soft)] bg-white p-5 transition-all duration-200 hover:border-[var(--primary)] hover:shadow-md hover:-translate-y-0.5"
              >
                {/* Category badge + New badge */}
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${meta?.badge ?? "bg-gray-50 text-gray-600 border-gray-200"}`}
                  >
                    <CategoryIcon
                      src={iconSrc}
                      alt={agent.category}
                      className="h-2.5 w-2.5 object-contain"
                    />
                    {agent.category}
                  </span>
                  {agent.isNew && (
                    <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                      New
                    </span>
                  )}
                </div>

                {/* Name */}
                <h3 className="text-sm font-bold text-[var(--primary)] group-hover:text-[var(--primary-dark)] transition-colors duration-200 leading-snug">
                  {agent.name}
                </h3>

                {/* Description */}
                <p className="text-xs text-[var(--on-surface-muted)] leading-relaxed line-clamp-2">
                  {agent.description}
                </p>

                {/* CTA */}
                <div className="mt-auto flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--primary)] opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  Launch Agent
                  <ArrowRight className="h-3 w-3" strokeWidth={2.5} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
