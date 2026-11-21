import { useCallback, useState } from "react";
import { exerciseApi } from "../apis/exercise";

type UpdateExerciseChanges = Parameters<typeof exerciseApi.update>[1];

export function useUpdateExercise() {
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateExercise = useCallback(
    async (id: string, changes: UpdateExerciseChanges) => {
      setIsUpdating(true);
      setError(null);
      try {
        return await exerciseApi.update(id, changes);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error("Errore aggiornamento esercizio:", error);
        setError(message);
        throw error;
      } finally {
        setIsUpdating(false);
      }
    },
    [],
  );

  return { updateExercise, isUpdating, error };
}
