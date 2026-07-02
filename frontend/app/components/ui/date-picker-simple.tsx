"use client"

import * as React from "react"
import { Calendar as CalendarIcon } from "lucide-react"

import { Button } from "@/app/components/ui/button"
import { Calendar } from "@/app/components/ui/calendar"
import { Field, FieldLabel } from "@/app/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/app/components/ui/popover"

export function DatePickerSimple({ value, onChange }: { value: string, onChange: (val: string) => void }) {
  const [open, setOpen] = React.useState(false)

  // Parse YYYY-MM-DD
  const date = value ? new Date(`${value}T00:00:00`) : undefined

  const handleSelect = (newDate: Date) => {
    // Format to YYYY-MM-DD
    const yyyy = newDate.getFullYear();
    const mm = String(newDate.getMonth() + 1).padStart(2, '0');
    const dd = String(newDate.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" id="date" className="w-full justify-start font-normal text-left px-3 h-10 border-[var(--border-soft)] hover:border-[var(--primary)] hover:bg-[var(--surface-low)] text-[var(--on-surface)] transition-all rounded-lg">
            <CalendarIcon className="mr-2 h-4 w-4 text-[var(--on-surface-muted)]" />
            {date ? date.toLocaleDateString() : "Select date"}
          </Button>
        }
      />
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          defaultMonth={date}
          captionLayout="dropdown"
          onSelect={handleSelect}
        />
      </PopoverContent>
    </Popover>
  )
}
