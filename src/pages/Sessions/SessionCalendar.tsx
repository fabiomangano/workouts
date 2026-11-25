import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { weekdays } from "../../constants/workout-plan";
import { getCalendarDays, getDateKey } from "./session-dates";

const monthFormatter = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric" });
const dayFormatter = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });

export function SessionCalendar({ completedDays, selectedDate, onSelect }: {
  completedDays: ReadonlySet<string>;
  selectedDate: Date;
  onSelect: (date: Date) => void;
}) {
  const [month, setMonth] = useState(() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  const todayKey = getDateKey(new Date());
  const selectedKey = getDateKey(selectedDate);
  const navButton = "flex size-11 items-center justify-center rounded-control hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-primary";

  function goToToday() {
    const today = new Date();
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    onSelect(today);
  }

  return (
    <section aria-label="Calendario delle sessioni" className="space-y-2 rounded-card border border-border-subtle bg-surface px-3 py-1">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold capitalize">{monthFormatter.format(month)}</h2>
        <div className="flex items-center">
          <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mese precedente" className={navButton}><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Mese successivo" className={navButton}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 items-center gap-1">
        {weekdays.map(([day, initial]) => <span key={day} aria-hidden="true" className="text-center text-xs font-semibold text-text-secondary">{initial}</span>)}
        {getCalendarDays(month).map((day, index) => {
          if (day === null) return <span key={`empty-${index}`} aria-hidden="true" />;
          const date = new Date(month.getFullYear(), month.getMonth(), day);
          const key = getDateKey(date);
          const selected = key === selectedKey;
          const today = key === todayKey;
          const completed = completedDays.has(key);
          const color = selected ? "bg-primary text-app-bg" : today
            ? "text-primary ring-1 ring-inset ring-primary hover:bg-surface-elevated"
            : "text-text-primary hover:bg-surface-elevated";
          return (
            <button key={key} type="button" onClick={() => onSelect(date)} aria-pressed={selected} aria-current={today ? "date" : undefined}
              aria-label={`${dayFormatter.format(date)}${completed ? ", sessioni completate" : ""}`}
              className="flex min-h-9 min-w-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-primary">
              <span className={`relative flex aspect-square w-full max-w-9 items-center justify-center rounded-full text-sm font-semibold ${color}`}>
                {day}
                {completed && <span aria-hidden="true" className={`absolute bottom-0.5 size-1 rounded-full ${selected ? "bg-app-bg" : "bg-primary"}`} />}
              </span>
            </button>
          );
        })}
      </div>
      <footer className="flex items-center justify-between border-t border-border-subtle">
        <span className="flex items-center gap-2 text-xs text-text-secondary"><span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />Sessione completata</span>
        <button type="button" onClick={goToToday} className="min-h-11 rounded-control px-2 text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-primary">Oggi</button>
      </footer>
    </section>
  );
}
