import type { ExerciseRecord } from "../../db/entities";
import type { ExerciseDefaults } from "../../domain/exercises";

export type CatalogExercise = Omit<ExerciseRecord,
  "source" | "createdAt" | "updatedAt" | "imageId" | "isArchived" | "overrides" | keyof ExerciseDefaults
> & Partial<ExerciseDefaults>;

export interface CatalogMigration {
  version: number;
  add?: readonly CatalogExercise[];
  update?: readonly { id: string; changes: Partial<Omit<CatalogExercise, "id">> }[];
  skipMissingUpdates?: boolean;
  archive?: readonly string[];
  defaults?: readonly { id: string; values: ExerciseDefaults }[];
}
