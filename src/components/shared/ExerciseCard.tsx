import { Check, ChevronRight, Dumbbell, Move, StretchHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import type { Exercise } from "../../db";
import { EQUIPMENT_LABELS, EXERCISE_TYPE_LABELS, MUSCLE_GROUP_LABELS } from "../../constants/exercise";
import { useExerciseImage } from "../../hooks/useExerciseImage";
import { workoutRowClass } from "./workout-plan-styles";

const fallbackIcons = { strength: Dumbbell, mobility: Move, stretching: StretchHorizontal };
const cardClass = `${workoutRowClass} w-full border border-border-subtle bg-surface`;

function ExerciseThumbnail({ exercise }: { exercise: Exercise }) {
  const image = useExerciseImage(exercise.imageId);
  const Icon = fallbackIcons[exercise.type] ?? Dumbbell;
  return (
    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-elevated">
      {image ? <img src={image} alt="" className="size-full object-cover" /> : <Icon size={18} aria-hidden="true" />}
    </span>
  );
}

export function ExerciseCard({ exercise, selected, onSelect }: {
  exercise: Exercise;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const muscle = MUSCLE_GROUP_LABELS[exercise.muscleGroup] ?? exercise.muscleGroup;
  const type = EXERCISE_TYPE_LABELS[exercise.type];
  if (!onSelect) {
    return (
      <Link to={`/exercise/${exercise.id}`} className={`${cardClass} group rounded-card px-4 py-4 hover:bg-surface-elevated`}>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{exercise.name}</h2>
          <p className="mt-1.5 truncate text-xs text-text-secondary">
            {muscle}{exercise.equipment && ` · ${EQUIPMENT_LABELS[exercise.equipment] ?? exercise.equipment}`}
          </p>
        </div>
        <span className="hidden shrink-0 text-xs font-semibold tracking-wide text-text-secondary min-[360px]:inline">{type}</span>
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-text-secondary group-hover:text-primary" />
      </Link>
    );
  }

  const typeLabel = type ? type.charAt(0) + type.slice(1).toLocaleLowerCase("it") : "";
  return (
    <button type="button" aria-pressed={selected} onClick={onSelect} className={cardClass}>
      <ExerciseThumbnail exercise={exercise} />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{exercise.name}</span>
        <span className="block text-sm text-text-secondary">{muscle}{typeLabel && ` · ${typeLabel}`}</span>
      </span>
      <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full ${selected ? "size-6 bg-primary text-app-bg" : "size-5 bg-text-secondary"}`}>
        {selected && <Check size={16} />}
      </span>
    </button>
  );
}
