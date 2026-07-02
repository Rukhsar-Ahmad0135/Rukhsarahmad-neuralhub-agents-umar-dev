import * as React from "react"

export const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }>(
  ({ className, variant, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 ${
          variant === 'outline' ? 'border border-[var(--border-soft)] bg-white hover:bg-[var(--surface-low)]' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-light)]'
        } ${className || ''}`}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"
