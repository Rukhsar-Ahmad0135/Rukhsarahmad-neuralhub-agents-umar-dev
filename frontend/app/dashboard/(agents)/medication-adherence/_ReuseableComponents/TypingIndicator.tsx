"use client";

export default function TypingIndicator() {
  return (
    <div className="flex gap-3 flex-row">
      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-semibold bg-emerald-600 text-white">
        Rx
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-gray-100">
        <div className="flex gap-1 items-center h-4">
          <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:0ms]" />
          <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:150ms]" />
          <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}