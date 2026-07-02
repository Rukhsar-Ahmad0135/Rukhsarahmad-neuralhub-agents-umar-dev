import * as React from "react"

export function Field({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  return <div className={`flex flex-col gap-2 ${className}`}>{children}</div>
}

export function FieldLabel({ children, htmlFor, className = "" }: { children: React.ReactNode, htmlFor?: string, className?: string }) {
  return (
    <label htmlFor={htmlFor} className={`text-sm font-semibold uppercase tracking-[0.1em] text-[var(--on-surface-muted)] mb-1.5 ${className}`}>
      {children}
    </label>
  )
}
