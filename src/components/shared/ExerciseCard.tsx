import { Check, ChevronRight, Dumbbell, Move, StretchHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import type { Exercise } from "../../db";
import { EXERCISE_TYPE_LABELS, MUSCLE_GROUP_LABELS } from "../../constants/exercise";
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

export function ExerciseCard({ exercise, selected, onSelect }: { exercise: Exercise } & (
  | { selected: boolean; onSelect: () => void }
  | { selected?: never; onSelect?: never }
)) {
  const muscle = MUSCLE_GROUP_LABELS[exercise.muscleGroup] ?? exercise.muscleGroup;
  const type = EXERCISE_TYPE_LABELS[exercise.type];
  const typeLabel = type ? type.charAt(0) + type.slice(1).toLocaleLowerCase("it") : "";
  const content = (
    <>
      <ExerciseThumbnail exercise={exercise} />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{exercise.name}</span>
        <span className="block text-sm text-text-secondary">{muscle}{typeLabel && ` · ${typeLabel}`}</span>
      </span>
    </>
  );

  if (!onSelect) {
    return (
      <Link to={`/exercise/${exercise.id}`} className={`${cardClass} group hover:bg-surface-elevated`}>
        {content}
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-text-secondary group-hover:text-primary" />
      </Link>
    );
  }

  return (
    <button type="button" aria-pressed={selected} onClick={onSelect} className={cardClass}>
      {content}
      <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full ${selected ? "size-6 bg-primary text-app-bg" : "size-5 bg-text-secondary"}`}>
        {selected && <Check size={16} />}
      </span>
    </button>
  );
}
