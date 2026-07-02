"use client";

import React, { useState } from "react";
import { FileText, AlertCircle, Bot, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useUser } from "@clerk/nextjs";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

export function ClinicalSummary() {
  const { user } = useUser();
  const [summary, setSummary] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleGenerateSummary = async () => {
    if (!user) {
      setError("User not authenticated.");
      return;
    }

    setIsGenerating(true);
    setError("");

    try {
      // ✅ FIX: correct endpoint (POST) and correct port via API_BASE
      const response = await fetch(
        `${API_BASE}/api/agents/pain-management/clinical-summary/generate-report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.id }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to generate summary from the server.");
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error("Server returned an error.");
      }

      setSummary(data.report);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
      <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--on-surface)]">
              Clinical Summary
            </h2>
            <p className="text-xs sm:text-sm text-[var(--on-surface-muted)]">
              AI-generated overview for your next doctor visit
            </p>
          </div>
          <button
            onClick={handleGenerateSummary}
            disabled={isGenerating}
            className="shrink-0 bg-[var(--primary)] text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium hover:opacity-90 transition flex items-center gap-2 disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bot className="h-4 w-4" />
            )}
            {isGenerating ? "Generating..." : "Generate Summary"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* Summary card */}
        <div className="bg-white border border-[var(--border-soft)] rounded-2xl p-5 sm:p-6 shadow-sm min-h-[300px]">
          {summary ? (
            <div className="space-y-4">
              <h3 className="font-medium text-[var(--on-surface)] flex items-center gap-2 border-b border-[var(--border-soft)] pb-3">
                <AlertCircle className="h-5 w-5 text-[var(--primary)]" />
                Doctor's Briefing
              </h3>
              <div className="prose prose-sm max-w-none text-[var(--on-surface)]">
                <ReactMarkdown>{summary}</ReactMarkdown>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-60 pt-10">
              <FileText className="h-12 w-12 text-[var(--on-surface-muted)]" />
              <p className="text-sm text-[var(--on-surface-muted)]">
                Click "Generate Summary" to create a clinical briefing based on your Pain Diary and Treatment logs.
              </p>
              <p className="text-xs text-[var(--on-surface-muted)]">
                Make sure you have at least a few Pain Diary entries logged first.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}