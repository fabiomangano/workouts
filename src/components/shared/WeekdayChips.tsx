import { Check } from "lucide-react";
import { weekdays } from "../../constants/workout-plan";

export function WeekdayChips({ days, dates, unavailableDays = [], onToggle }: {
  days: readonly number[];
  dates?: readonly number[];
  unavailableDays?: readonly number[];
  onToggle?: (day: number) => void;
}) {
  return (
    <ul role="list" className="grid grid-cols-7 items-center gap-1">
      {weekdays.map(([day, initial, label]) => {
        const active = days.includes(day);
        const unavailable = unavailableDays.includes(day);
        const chip = (
          <span aria-hidden="true"
            className={`flex aspect-square w-full max-w-9 items-center justify-center rounded-full border text-sm font-semibold ${active ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-secondary"}`}>
            {dates && active ? <Check size={16} aria-hidden="true" /> : dates?.[day - 1] ?? initial}
          </span>
        );
        return (
          <li key={day} className={dates ? "flex min-w-0 flex-col items-center gap-1" : "flex min-w-0 justify-center"}>
            {dates && <span aria-hidden="true" className="text-xs text-text-secondary">{initial}</span>}
            {onToggle ? (
              <button type="button" aria-pressed={active} disabled={unavailable}
                aria-label={unavailable ? `${label}, già assegnato` : label}
                onClick={() => onToggle(day)}
                className="flex min-h-11 w-full min-w-0 items-center justify-center rounded-full disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary">
                {chip}
              </button>
            ) : (
              <>{chip}<span className="sr-only">{label}{dates ? ` ${dates[day - 1]}, ${active ? "sessione completata" : "nessuna sessione"}` : active ? ", allenamento" : ", libero"}</span></>
            )}
          </li>
        );
      })}
    </ul>
  );
}
