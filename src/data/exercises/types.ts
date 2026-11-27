import type { ExerciseRecord } from "../../db/entities";

export type CatalogExercise = Omit<ExerciseRecord, "source" | "createdAt" | "updatedAt" | "imageId" | "isArchived" | "overrides">;

export interface CatalogMigration {
  version: number;
  add?: readonly CatalogExercise[];
  update?: readonly { id: string; changes: Partial<Omit<CatalogExercise, "id">> }[];
  archive?: readonly string[];
}
