"use client";

interface QuickActionsProps {
  onSelect: (message: string) => void;
  disabled?: boolean;
}

const QUICK_ACTIONS = [
  { label: "📋 Today's Schedule", message: "What is my medication schedule for today?" },
  { label: "💊 My Medications", message: "Show me all my active medications." },
  { label: "📊 Weekly Report", message: "Give me my weekly adherence report." },
  { label: "⏰ Pending Reminders", message: "Do I have any pending medication reminders?" },
  { label: "🔥 My Streak", message: "What is my current medication adherence streak?" },
];

export default function QuickActions({ onSelect, disabled }: QuickActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {QUICK_ACTIONS.map((action) => (
        <button
          key={action.label}
          onClick={() => onSelect(action.message)}
          disabled={disabled}
          className="px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-gray-200 text-gray-600 hover:border-emerald-400 hover:text-emerald-700 hover:bg-emerald-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}