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

export function ExerciseCard({ exercise, selected, onSelect }: { exercise: Exercise } & (
  | { selected: boolean; onSelect: () => void }
  | { selected?: never; onSelect?: never }
)) {
  const muscle = MUSCLE_GROUP_LABELS[exercise.muscleGroup] ?? exercise.muscleGroup;
  const type = EXERCISE_TYPE_LABELS[exercise.type];
  const typeLabel = type ? type.charAt(0) + type.slice(1).toLocaleLowerCase("it") : "";
  const content = {
    icon: <ExerciseThumbnail exercise={exercise} />,
    title: exercise.name,
    subtitle: `${muscle}${typeLabel ? ` · ${typeLabel}` : ""}`,
  };

  return onSelect
    ? <CatalogCard {...content} selected={selected} onSelect={onSelect} />
    : <CatalogCard {...content} to={`/exercise/${exercise.id}`} />;
}
