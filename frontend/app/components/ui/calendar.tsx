import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

export type CalendarProps = {
  mode?: "single" | "multiple" | "range"
  selected?: Date
  defaultMonth?: Date
  onSelect?: (date: Date) => void
  captionLayout?: string
}

export function Calendar({ mode = "single", selected, defaultMonth, onSelect }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(defaultMonth || new Date())
  const [view, setView] = React.useState<"days" | "years">("days")

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay()

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  const days = []
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="w-8 h-8"></div>)
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), d)
    const isSelected = selected && date.toDateString() === selected.toDateString()
    days.push(
      <button
        key={d}
        type="button"
        onClick={() => onSelect && onSelect(date)}
        className={`w-8 h-8 rounded-md flex items-center justify-center text-sm transition-colors ${
          isSelected ? "bg-[var(--primary)] text-white font-bold" : "hover:bg-[var(--surface-low)] text-[var(--on-surface)]"
        }`}
      >
        {d}
      </button>
    )
  }

  return (
    <div className="p-3 bg-white w-[280px]">
      <div className="flex justify-between items-center mb-4">
        <button 
          type="button" 
          onClick={handlePrevMonth} 
          disabled={view === "years"}
          className="p-1 rounded-md hover:bg-[var(--surface-low)] text-[var(--on-surface-muted)] disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-1 font-semibold text-sm text-[var(--primary)] items-center">
          <span>{currentMonth.toLocaleString('default', { month: 'long' })}</span>
          <button 
            type="button" 
            onClick={() => setView(view === "days" ? "years" : "days")}
            className="hover:bg-[var(--surface-low)] rounded px-1.5 py-0.5 transition-colors flex items-center gap-1 border border-transparent hover:border-[var(--border-soft)]"
          >
            {currentMonth.getFullYear()}
          </button>
        </div>
        <button 
          type="button" 
          onClick={handleNextMonth} 
          disabled={view === "years"}
          className="p-1 rounded-md hover:bg-[var(--surface-low)] text-[var(--on-surface-muted)] disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {view === "days" ? (
        <>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wider font-bold text-[var(--on-surface-muted)] mb-2">
            <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-3 gap-2 h-[220px] overflow-y-auto p-1 custom-scrollbar">
          {Array.from({ length: 120 }).map((_, i) => {
            const year = new Date().getFullYear() - i;
            const isSelected = currentMonth.getFullYear() === year;
            return (
              <button
                key={year}
                type="button"
                onClick={() => {
                  setCurrentMonth(new Date(year, currentMonth.getMonth(), 1));
                  setView("days");
                }}
                className={`flex items-center justify-center py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isSelected 
                    ? "bg-[var(--primary)] text-white shadow-sm" 
                    : "bg-[var(--neutral)] hover:bg-[var(--surface-low)] text-[var(--on-surface)] border border-transparent hover:border-[var(--border-soft)]"
                }`}
              >
                {year}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
