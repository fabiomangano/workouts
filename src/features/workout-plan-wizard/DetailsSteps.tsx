import { Info } from "lucide-react";
import { weekdays, type Duration, type WorkoutPlanGoal } from "../../constants/workout-plan";
import { WorkoutPlanDurationField, WorkoutPlanGoalField } from "../../components/shared/WorkoutPlanFields";
import { planFieldClass } from "../../components/shared/workout-plan-styles";

export function PlanDetailsStep({ name, suggestedName, duration, custom, goal, onGoal, onName, onDuration, onCustom }: {
  name: string;
  suggestedName: string;
  duration: Duration;
  custom: string;
  goal: WorkoutPlanGoal | null;
  onGoal: (value: WorkoutPlanGoal | null) => void;
  onName: (value: string) => void;
  onDuration: (value: Duration) => void;
  onCustom: (value: string) => void;
}) {
  return (
    <div className="space-y-6">
      <label className="grid gap-2 text-sm font-medium">
        <span>Nome scheda</span>
        <input className={planFieldClass} value={name} placeholder={suggestedName} onChange={(event) => onName(event.target.value)} autoComplete="off" />
      </label>
      <WorkoutPlanGoalField value={goal} onChange={onGoal} />
      <WorkoutPlanDurationField value={duration} custom={custom} onChange={onDuration} onCustom={onCustom} />
    </div>
  );
}

export function WorkoutDetailsStep({ name, suggestedName, selected, assigned, showFirstWorkoutTip, onName, onDay }: {
  name: string;
  suggestedName: string;
  selected: number[];
  assigned: number[];
  showFirstWorkoutTip: boolean;
  onName: (value: string) => void;
  onDay: (value: number) => void;
}) {
  return (
    <div className="space-y-6">
      <label className="grid gap-2 text-sm font-medium">
        <span>Nome</span>
        <input className={planFieldClass} value={name} placeholder={suggestedName} onChange={(event) => onName(event.target.value)} autoComplete="off" />
      </label>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Giorni della settimana</legend>
        <div className="grid grid-cols-7 gap-2">
          {weekdays.map(([day, initial, label]) => {
            const active = selected.includes(day);
            const unavailable = assigned.includes(day);
            return (
              <button key={day} type="button" aria-label={unavailable ? `${label}, già assegnato` : label} aria-pressed={active}
                disabled={unavailable} onClick={() => onDay(day)}
                className={`min-h-11 min-w-0 rounded-control border text-sm font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary ${active ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-secondary"}`}>
                {initial}
              </button>
            );
          })}
        </div>
        {!showFirstWorkoutTip && <p className="text-sm text-text-secondary">Seleziona i giorni in cui svolgerai questo allenamento.</p>}
      </fieldset>
      {showFirstWorkoutTip && (
        <aside className="flex items-start gap-2 rounded-card border border-border-subtle bg-surface p-4 text-sm text-text-secondary">
          <Info size={18} aria-hidden="true" className="shrink-0 text-primary" />
          <p>Crea il primo allenamento della scheda e seleziona il giorno in cui vuoi svolgerlo.</p>
        </aside>
      )}
    </div>
  );
}
