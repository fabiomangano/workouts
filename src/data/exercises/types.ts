import type { Exercise } from "../../db/entities";

export type CatalogExercise = Omit<Exercise, "source" | "createdAt" | "updatedAt" | "imageId" | "isArchived">;

export interface CatalogMigration {
  version: number;
  add?: readonly CatalogExercise[];
  update?: readonly { id: string; changes: Partial<Omit<CatalogExercise, "id">> }[];
  archive?: readonly string[];
}
