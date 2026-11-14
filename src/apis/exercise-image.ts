import { db } from "../db";
import type { ExerciseImage } from "../db";

export const exerciseImageApi = {
  getById(id: string): Promise<ExerciseImage | undefined> {
    return db.exerciseImages.get(id);
  }
};
