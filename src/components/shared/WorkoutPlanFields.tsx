import { Dumbbell, Info, Layers, Scale, Shapes, Target, Zap } from "lucide-react";
import { planDurations, workoutPlanGoalLabels, workoutPlanGoals, type Duration, type WorkoutPlanGoal } from "../../constants/workout-plan";
import { planFieldClass } from "./workout-plan-styles";

const choiceClass = "flex min-h-11 min-w-0 items-center gap-1 rounded-control border px-2 text-sm font-semibold";
const goalIcons = { definition: Target, hypertrophy: Dumbbell, maintenance: Scale, strength: Zap, recomposition: Layers, other: Shapes };

function choiceState(selected: boolean) {
  return selected ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-primary";
}

export function WorkoutPlanGoalField({ value, onChange }: {
  value: WorkoutPlanGoal | null;
  onChange: (value: WorkoutPlanGoal | null) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">Obiettivo</legend>
      <div className="grid grid-cols-2 gap-2">
        {workoutPlanGoals.map((goal) => {
          const Icon = goalIcons[goal];
          return (
            <button key={goal} type="button" aria-pressed={value === goal} onClick={() => onChange(value === goal ? null : goal)}
              className={`${choiceClass} ${choiceState(value === goal)} justify-center px-2 text-center text-xs leading-tight focus-visible:outline-2 focus-visible:outline-primary`}>
              <Icon size={16} aria-hidden="true" className="shrink-0" />
              {workoutPlanGoalLabels[goal]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function WorkoutPlanDurationField({ value, custom, onChange, onCustom }: {
  value: Duration;
  custom: string;
  onChange: (value: Duration) => void;
  onCustom: (value: string) => void;
}) {
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-2 text-sm font-medium">Durata</legend>
      <div className="grid grid-cols-3 gap-2">
        {planDurations.map((option) => (
          <label key={String(option)} className="min-w-0 cursor-pointer">
            <input type="radio" name="duration" className="peer sr-only" checked={option === value} onChange={() => onChange(option)} />
            <span className={`${choiceClass} ${choiceState(option === value)} justify-center text-center whitespace-nowrap peer-focus-visible:outline-2 peer-focus-visible:outline-primary`}>
              {option === "custom" ? "Altro" : option === null ? "Illimitata" : `${option} sett.`}
            </span>
          </label>
        ))}
      </div>
      {value === "custom" && (
        <label className="grid gap-2 text-sm font-medium">
          <span>Numero di settimane</span>
          <input className={planFieldClass} type="number" min={1} step={1} inputMode="numeric" value={custom} onChange={(event) => onCustom(event.target.value)} />
        </label>
      )}
      <aside className="flex items-start gap-2 rounded-card border border-border-subtle bg-surface p-4 text-sm text-text-secondary">
          <Info size={18} aria-hidden="true" className="shrink-0 text-primary" />
          <p>La durata decorre dal primo allenamento completato.</p>
        </aside>
    </fieldset>
  );
}
