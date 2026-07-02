"use client"
import * as React from "react"

export const PopoverContext = React.createContext<{
  open: boolean
  onOpenChange: (open: boolean) => void
}>({ open: false, onOpenChange: () => {} })

export function Popover({ children, open, onOpenChange }: { children: React.ReactNode, open: boolean, onOpenChange: (o: boolean) => void }) {
  const ref = React.useRef<HTMLDivElement>(null)
  
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onOpenChange(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [onOpenChange])

  return <PopoverContext.Provider value={{ open, onOpenChange }}>
    <div className="relative w-full" ref={ref}>{children}</div>
  </PopoverContext.Provider>
}

export function PopoverTrigger({ render }: { render: React.ReactElement }) {
  const { open, onOpenChange } = React.useContext(PopoverContext)
  return React.cloneElement(render as React.ReactElement<any>, { 
    onClick: (e: any) => {
      e.preventDefault();
      onOpenChange(!open)
      if ((render as any).props.onClick) (render as any).props.onClick(e);
    } 
  })
}

export function PopoverContent({ children, className = "", align = "center" }: { children: React.ReactNode, className?: string, align?: string }) {
  const { open } = React.useContext(PopoverContext)
  if (!open) return null

  const alignment = align === "start" ? "left-0" : align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"

  return (
    <div className={`absolute z-50 mt-2 rounded-md border border-[var(--border-soft)] bg-white p-4 shadow-md outline-none animate-in fade-in zoom-in-95 ${alignment} ${className}`}>
      {children}
    </div>
  )
}
