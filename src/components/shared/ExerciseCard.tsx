import type { Exercise } from "../../db";
import { EXERCISE_TYPE_LABELS, MUSCLE_GROUP_LABELS } from "../../constants/exercise";
import { useExerciseImage } from "../../hooks/useExerciseImage";
import { CatalogCard } from "./CatalogCard";

import { ExerciseTypeIcon } from "./ExerciseTypeIcon";


function ExerciseThumbnail({ exercise }: { exercise: Exercise }) {
  const image = useExerciseImage(exercise.imageId);
  return image
    ? <img src={image} alt="" className="size-full object-cover" />
    : <ExerciseTypeIcon type={exercise.type} />;
}

export function ExerciseCard({ exercise, selected, onSelect, showType = true }: { exercise: Exercise; showType?: boolean } & (
  | { selected: boolean; onSelect: () => void }
  | { selected?: never; onSelect?: never }
)) {
  const muscle = MUSCLE_GROUP_LABELS[exercise.muscleGroup] ?? exercise.muscleGroup;
  const content = {
    icon: <ExerciseThumbnail exercise={exercise} />,
    title: exercise.name,
    subtitle: [muscle, showType && EXERCISE_TYPE_LABELS[exercise.type]].filter(Boolean).join(" · "),
  };

  return onSelect
    ? <CatalogCard {...content} selected={selected} onSelect={onSelect} />
    : <CatalogCard {...content} to={`/exercise/${exercise.id}`} />;
}
