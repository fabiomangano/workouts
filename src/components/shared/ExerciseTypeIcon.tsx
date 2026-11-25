import { Dumbbell, Move, StretchHorizontal } from "lucide-react";
import type { Exercise } from "../../db";

const icons = { strength: Dumbbell, mobility: Move, stretching: StretchHorizontal };

export function ExerciseTypeIcon({ type, size = 18 }: { type: Exercise["type"]; size?: number }) {
  const Icon = icons[type] ?? Dumbbell;
  return <Icon size={size} aria-hidden="true" />;
}
