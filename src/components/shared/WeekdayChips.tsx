import { weekdays } from "../../constants/workout-plan";

export function WeekdayChips({ days, unavailableDays = [], onToggle }: {
  days: readonly number[];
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
            {initial}
          </span>
        );
        return (
          <li key={day} className="flex min-w-0 justify-center">
            {onToggle ? (
              <button type="button" aria-pressed={active} disabled={unavailable}
                aria-label={unavailable ? `${label}, già assegnato` : label}
                onClick={() => onToggle(day)}
                className="flex min-h-11 w-full min-w-0 items-center justify-center rounded-full disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary">
                {chip}
              </button>
            ) : (
              <>{chip}<span className="sr-only">{label}, {active ? "allenamento" : "libero"}</span></>
            )}
          </li>
        );
      })}
    </ul>
  );
}
