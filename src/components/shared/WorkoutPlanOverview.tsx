import { CalendarDays, Dumbbell, Target } from "lucide-react";
import { daysLabel, weekdays, workoutPlanGoalLabels, type WorkoutPlanGoal } from "../../constants/workout-plan";

export function WorkoutPlanInformation({ goal, duration, timing, compact = false }: {
  goal?: WorkoutPlanGoal | null;
  duration: number | null;
  timing?: string;
  compact?: boolean;
}) {
  const durationLabel = duration == null ? "Illimitata" : duration === 1 ? "1 settimana" : `${duration} settimane`;
  const rowClass = compact ? "flex items-center gap-2" : "flex items-center gap-3 py-3";
  return (
    <dl className={compact ? "grid grid-cols-2 gap-3" : "divide-y divide-border-subtle rounded-card border border-border-subtle bg-surface px-4"}>
      {goal && <div className={rowClass}>
        <Target size={20} aria-hidden="true" className={`shrink-0 ${compact ? "text-text-secondary" : "text-primary"}`} />
        <div><dt className="text-xs text-text-secondary">Obiettivo</dt><dd className="text-sm font-medium">{workoutPlanGoalLabels[goal]}</dd></div>
      </div>}
      <div className={rowClass}>
        <CalendarDays size={20} aria-hidden="true" className={`shrink-0 ${compact ? "text-text-secondary" : "text-primary"}`} />
        <div><dt className="text-xs text-text-secondary">Durata</dt><dd className="text-sm font-medium">{durationLabel}{timing && ` · ${timing}`}</dd></div>
      </div>
    </dl>
  );
}

export function WeeklySchedule({ days, compact = false }: { days: number[]; compact?: boolean }) {
  const planned = new Set(days);
  const countLabel = planned.size === 1 ? "1 giorno" : `${planned.size} giorni`;
  return (
    <section aria-label="Programmazione settimanale" className={compact ? "space-y-2" : "space-y-3"}>
      {compact ? (
        <div className="flex items-center justify-between gap-2 text-sm">
          <h3 className="font-medium">Settimana tipo</h3>
          <span className="text-text-secondary">{countLabel} / sett.</span>
        </div>
      ) : <h2 className="text-lg font-semibold">Programmazione settimanale</h2>}
      <ul className="grid grid-cols-7 gap-2">
        {weekdays.map(([day, initial, label]) => (
          <li key={day} className={`rounded-control border text-center text-sm font-semibold ${compact ? "flex min-h-11 min-w-0 items-center justify-center" : "py-2"} ${planned.has(day) ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-secondary"}`}>
            <span aria-hidden="true">{initial}</span>
            <span className="sr-only">{label}, {planned.has(day) ? "allenamento" : "libero"}</span>
          </li>
        ))}
      </ul>
      {!compact && <p className="text-xs text-text-secondary">{countLabel} di allenamento alla settimana</p>}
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

export function WorkoutRowText({ name, days, exerciseCount, iconTile = false }: { name: string; days: number[]; exerciseCount: number; iconTile?: boolean }) {
  return (
    <>
      {iconTile ? (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-surface-elevated">
          <Dumbbell size={18} aria-hidden="true" />
        </span>
      ) : <Dumbbell size={18} className="shrink-0 text-primary" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        <div className="break-words text-base font-semibold">{name}</div>
        <div className="text-xs text-text-secondary">{daysLabel(days) || "Senza giorni"} · {exerciseCount === 1 ? "1 esercizio" : `${exerciseCount} esercizi`}</div>
      </div>
    </>
  );
}
