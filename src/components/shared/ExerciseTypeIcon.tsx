import { Dumbbell, Move, StretchHorizontal, Wind, type LucideIcon } from "lucide-react";
import type { Exercise } from "../../db";

const icons: Record<Exercise["type"], LucideIcon> = { strength: Dumbbell, mobility: Move, stretching: StretchHorizontal, breathing: Wind };

export function ExerciseTypeIcon({ type, size = 18 }: { type: Exercise["type"]; size?: number }) {
  const Icon = icons[type] ?? Dumbbell;
  return <Icon size={size} aria-hidden="true" />;
}
