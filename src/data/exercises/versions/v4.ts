import type { ExerciseDefaults, TrackingMode } from "../../../domain/exercises";
import type { CatalogMigration } from "../types";
import { v1 } from "./v1";

const identifiedDefaults: Record<string, Partial<ExerciseDefaults>> = {
  "builtin-bench-press": { defaultLaterality: "bilateral" },
  "builtin-chest-press": { defaultLaterality: "bilateral" },
  "builtin-push-up": { defaultTrackingMode: "reps", defaultLaterality: "bilateral" },
  "builtin-plank": { defaultTrackingMode: "duration" },
  "builtin-side-plank": { defaultTrackingMode: "duration", defaultLaterality: "unilateral" },
  "builtin-dumbbell-curl": { defaultLaterality: "unilateral" },
  "builtin-bulgarian-split-squat": { defaultLaterality: "unilateral" },
  "builtin-lunge": { defaultLaterality: "unilateral" },
  "builtin-thoracic-rotation": { defaultLaterality: "unilateral" },
  "builtin-hip-flexor-stretch": { defaultLaterality: "unilateral" },
  "builtin-half-kneeling-hip-flexor-stretch": { defaultLaterality: "unilateral" },
};

const trackingByType = {
  strength: "reps_weight",
  mobility: "reps",
  stretching: "duration",
} satisfies Record<(typeof v1.add)[number]["type"], TrackingMode>;

export const v4 = {
  version: 4,
  defaults: v1.add.map(({ id, type }) => ({
    id,
    values: { defaultTrackingMode: trackingByType[type], defaultLaterality: "none", ...identifiedDefaults[id] },
  })),
} satisfies CatalogMigration;
