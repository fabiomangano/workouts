import { useCallback, useState } from "react";
import { exerciseApi } from "../apis/exercise";

export function useCreateExercise() {
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createExercise = useCallback(async (...args: Parameters<typeof exerciseApi.create>) => {
    setIsCreating(true);
    setError(null);

    try {
      return await exerciseApi.create(...args);
    } catch (error) {
      // setError("Non è stato possibile creare l'esercizio. Riprova.");

      const message =
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : String(error);

      console.error("Errore creazione esercizio:", error);
      setError(message);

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
