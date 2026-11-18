import { useCallback, useState } from "react";
import { exerciseApi } from "../apis/exercise";

type CreateExerciseInput = Parameters<typeof exerciseApi.create>[0];

export function useCreateExercise() {
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createExercise = useCallback(async (input: CreateExerciseInput) => {
    setIsCreating(true);
    setError(null);

    try {
      return await exerciseApi.create(input);
    } catch (error) {
      setError("Non è stato possibile creare l'esercizio. Riprova.");

      throw error;
    } finally {
      setIsCreating(false);
    }
  }, []);

  return {
    createExercise,
    isCreating,
    error,
  };
}
