import { CalendarDays, Dumbbell, Target } from "lucide-react";
import { daysLabel, weekdays, workoutPlanGoalLabels, type WorkoutPlanGoal } from "../../constants/workout-plan";

export function WorkoutPlanInformation({ goal, duration, timing }: {
  goal?: WorkoutPlanGoal | null;
  duration: number | null;
  timing?: string;
}) {
  const durationLabel = duration == null ? "Illimitata" : duration === 1 ? "1 settimana" : `${duration} settimane`;
  return (
    <dl className="divide-y divide-border-subtle rounded-card border border-border-subtle bg-surface px-4">
      {goal && <div className="flex items-center gap-3 py-3">
        <Target size={20} aria-hidden="true" className="shrink-0 text-primary" />
        <div><dt className="text-xs text-text-secondary">Obiettivo</dt><dd className="text-sm font-medium">{workoutPlanGoalLabels[goal]}</dd></div>
      </div>}
      <div className="flex items-center gap-3 py-3">
        <CalendarDays size={20} aria-hidden="true" className="shrink-0 text-primary" />
        <div><dt className="text-xs text-text-secondary">Durata</dt><dd className="text-sm font-medium">{durationLabel}{timing && ` · ${timing}`}</dd></div>
      </div>
    </dl>
  );
}

export function WeeklySchedule({ days }: { days: number[] }) {
  const planned = new Set(days);
  return (
    <section aria-label="Programmazione settimanale" className="space-y-3">
      <h2 className="text-lg font-semibold">Programmazione settimanale</h2>
      <ul className="grid grid-cols-7 gap-2">
        {weekdays.map(([day, initial, label]) => (
          <li key={day} className={`rounded-control border py-2 text-center text-sm font-semibold ${planned.has(day) ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-secondary"}`}>
            <span aria-hidden="true">{initial}</span>
            <span className="sr-only">{label}, {planned.has(day) ? "allenamento" : "libero"}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-text-secondary">{planned.size === 1 ? "1 giorno" : `${planned.size} giorni`} di allenamento alla settimana</p>
    </section>
  );
}

export function WorkoutListHeading({ count }: { count: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Allenamenti</h2>
      <span className="text-sm text-text-secondary">{count === 1 ? "1 allenamento" : `${count} allenamenti`}</span>
    </div>
  );
}

export function WorkoutRowText({ name, days, exerciseCount }: { name: string; days: number[]; exerciseCount: number }) {
  return (
    <>
      <Dumbbell size={18} className="shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="break-words text-base font-semibold">{name}</div>
        <div className="text-xs text-text-secondary">{daysLabel(days) || "Senza giorni"} · {exerciseCount === 1 ? "1 esercizio" : `${exerciseCount} esercizi`}</div>
      </div>
    </>
  );
}
