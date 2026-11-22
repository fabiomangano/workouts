
import { useEffect, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { db } from "../../db";
import type {
  AppSettings,
  SessionExercise,
  SessionSet,
  WorkoutSession as WorkoutSessionModel,
} from "../../db";
import { workoutSessionApi } from "../../apis/workout-session";

import { SessionExerciseSets } from "./SessionExerciseSets";
import { SessionEndActions } from "./SessionEndActions";

type SetField = "reps" | "weightKg";

const DEFAULT_REPS_INCREMENT = 1;
const DEFAULT_WEIGHT_INCREMENT = 2.5;
const DEFAULT_REST_INCREMENT = 15;

function roundWeight(value: number): number {
  return Math.round(value * 100) / 100;
}

export function WorkoutSession() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<WorkoutSessionModel | null>(null);
  const [exercises, setExercises] = useState<SessionExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      setLoading(true);
      setError(null);
      setSession(null);

      if (!sessionId) {
        setError("Sessione non valida.");
        setLoading(false);
        return;
      }

      try {
        const [
          loadedSession,
          loadedExercises,
          loadedSettings,
        ] = await Promise.all([
          workoutSessionApi.getById(sessionId),
          workoutSessionApi.getExercises(sessionId),
          db.appSettings.get("app"),
        ]);

        if (cancelled) return;

        if (!loadedSession) {
          setError("Sessione non trovata.");
          return;
        }

        setSession(loadedSession);
        setExercises(loadedExercises);
        setSettings(loadedSettings ?? null);

        const lastIndex = loadedExercises.findIndex(
          (exercise) =>
            exercise.id === loadedSession.lastSessionExerciseId,
        );

        setCurrentIndex(lastIndex >= 0 ? lastIndex : 0);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Impossibile caricare la sessione.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSession();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const currentExercise = exercises[currentIndex];

  const repsIncrement =
    settings?.repsIncrement && settings.repsIncrement > 0
      ? settings.repsIncrement
      : DEFAULT_REPS_INCREMENT;

  const weightIncrement =
    settings?.weightIncrementKg && settings.weightIncrementKg > 0
      ? settings.weightIncrementKg
      : DEFAULT_WEIGHT_INCREMENT;

  const restIncrement =
    settings?.restIncrementSeconds && settings.restIncrementSeconds > 0
      ? settings.restIncrementSeconds
      : DEFAULT_REST_INCREMENT;

  const totalSets = exercises.reduce(
    (total, exercise) => total + exercise.sets.length,
    0,
  );

  const completedSets = exercises.reduce(
    (total, exercise) =>
      total + exercise.sets.filter((set) => set.completed).length,
    0,
  );

  const progress =
    totalSets > 0 ? (completedSets / totalSets) * 100 : 0;

  function updateLocalExercise(updatedExercise: SessionExercise) {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === updatedExercise.id
          ? updatedExercise
          : exercise,
      ),
    );
  }

  async function runSave<T>(
    operation: () => Promise<T>,
  ): Promise<T | undefined> {
    if (savingRef.current) return undefined;

    savingRef.current = true;
    setSaving(true);
    setError(null);

    try {
      return await operation();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossibile salvare le modifiche.",
      );

      return undefined;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function navigateToExercise(index: number) {
    if (!sessionId || !session || session.status !== "in_progress") return;
    if (index < 0 || index >= exercises.length) return;

    const exercise = exercises[index];

    await runSave(async () => {
      await workoutSessionApi.setLastExercise(sessionId, exercise.id);
      setCurrentIndex(index);
    });
  }

  async function handleSetCompleted(
    setId: string,
    completed: boolean,
  ) {
    if (!sessionId || !session || !currentExercise) return;
    if (session.status !== "in_progress") return;

    await runSave(async () => {
      const updatedExercise = await workoutSessionApi.setSetCompleted(
        sessionId,
        currentExercise.id,
        setId,
        completed,
      );

      updateLocalExercise(updatedExercise);
    });
  }

  async function handleSetValueChange(
    setId: string,
    field: SetField,
    direction: -1 | 1,
  ) {
    if (!sessionId || !session || !currentExercise) return;
    if (session.status !== "in_progress") return;

    const updatedSets: SessionSet[] = currentExercise.sets.map((set) => {
      if (set.id !== setId) return set;

      if (field === "reps") {
        return {
          ...set,
          reps: Math.max(
            0,
            set.reps + direction * repsIncrement,
          ),
        };
      }

      return {
        ...set,
        weightKg: roundWeight(
          Math.max(
            0,
            (set.weightKg ?? 0) + direction * weightIncrement,
          ),
        ),
      };
    });

    await runSave(async () => {
      const updatedExercise = await workoutSessionApi.updateExercise(
        sessionId,
        currentExercise.id,
        { sets: updatedSets },
      );

      updateLocalExercise(updatedExercise);
    });
  }

  async function handleAddSet() {
    if (!sessionId || !session || !currentExercise) return;
    if (session.status !== "in_progress") return;

    const lastSet = currentExercise.sets.at(-1);

    if (!lastSet) return;

    const newSet: SessionSet = {
      id: uuidv4(),
      reps: lastSet.reps,
      weightKg: lastSet.weightKg,
      completed: false,
    };

    await runSave(async () => {
      const updatedExercise = await workoutSessionApi.updateExercise(
        sessionId,
        currentExercise.id,
        {
          sets: [...currentExercise.sets, newSet],
        },
      );

      updateLocalExercise(updatedExercise);
    });
  }

  async function handleRemoveSet(setId: string) {
    if (!sessionId || !session || !currentExercise) return;
    if (session.status !== "in_progress") return;
    if (currentExercise.sets.length <= 1) return;

    const updatedSets = currentExercise.sets.filter(
      (set) => set.id !== setId,
    );

    await runSave(async () => {
      const updatedExercise = await workoutSessionApi.updateExercise(
        sessionId,
        currentExercise.id,
        { sets: updatedSets },
      );

      updateLocalExercise(updatedExercise);
    });
  }

  async function handleRestChange(direction: -1 | 1) {
    if (!sessionId || !session || !currentExercise) return;
    if (session.status !== "in_progress") return;

    const restSeconds = Math.max(
      0,
      currentExercise.restSeconds + direction * restIncrement,
    );

    await runSave(async () => {
      const updatedExercise = await workoutSessionApi.updateExercise(
        sessionId,
        currentExercise.id,
        { restSeconds },
      );

      updateLocalExercise(updatedExercise);
    });
  }

  async function handleCompleteSession(): Promise<void> {
    if (!sessionId || !session || session.status !== "in_progress") return;
    if (savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setError(null);

    try {
      await workoutSessionApi.complete(sessionId);

      navigate(`/sessions/${sessionId}/summary`, {
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossibile terminare l'allenamento.",
      );

      throw err;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function handleCancelSession(): Promise<void> {
    if (!sessionId || !session || session.status !== "in_progress") return;
    if (savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setError(null);

    try {
      await workoutSessionApi.cancel(sessionId);

      navigate("/", {
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossibile annullare l'allenamento.",
      );

      throw err;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-app-bg">
        <p className="text-sm text-text-secondary">Caricamento...</p>
      </div>
    );
  }

  if (error && !session) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      </div>
    );
  }

  if (!session || !currentExercise) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <p className="text-sm text-text-secondary">
          Nessun esercizio disponibile.
        </p>
      </div>
    );
  }

  const isEditable = session.status === "in_progress";
  const controlsDisabled = !isEditable || saving;

  return (
    <section className="flex flex-1 flex-col bg-app-bg px-6 py-6">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-text-secondary">
          {session.workoutName}
        </p>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-sm text-text-secondary">
            Esercizio {currentIndex + 1} di {exercises.length}
          </span>

          <span className="text-sm text-text-secondary">
            {completedSets}/{totalSets} serie
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Avanzamento allenamento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="mt-3 h-1 overflow-hidden rounded-full bg-surface"
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          {currentExercise.exerciseName}
        </h1>

        <div className="mt-5 flex items-center justify-between gap-4">
          <span className="text-sm text-text-secondary">
            Recupero (secondi)
          </span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Diminuisci recupero"
              disabled={
                controlsDisabled ||
                currentExercise.restSeconds === 0
              }
              onClick={() => void handleRestChange(-1)}
              className="flex size-9 items-center justify-center rounded-control bg-surface text-text-primary disabled:opacity-40"
            >
              <Minus size={16} aria-hidden="true" />
            </button>

            <span className="min-w-10 text-center font-semibold tabular-nums">
              {currentExercise.restSeconds}
            </span>

            <button
              type="button"
              aria-label="Aumenta recupero"
              disabled={controlsDisabled}
              onClick={() => void handleRestChange(1)}
              className="flex size-9 items-center justify-center rounded-control bg-surface text-text-primary disabled:opacity-40"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <SessionExerciseSets
          exercise={currentExercise}
          disabled={controlsDisabled}
          onToggleCompleted={(setId, completed) =>
            void handleSetCompleted(setId, completed)
          }
          onChangeValue={(setId, field, direction) =>
            void handleSetValueChange(setId, field, direction)
          }
          onAddSet={() => void handleAddSet()}
          onRemoveSet={(setId) => void handleRemoveSet(setId)}
        />
      </div>

      {error && (
        <p role="alert" className="mb-4 text-center text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-8 flex items-center justify-between gap-4 pb-6">
        <button
          type="button"
          disabled={currentIndex === 0 || controlsDisabled}
          onClick={() =>
            void navigateToExercise(currentIndex - 1)
          }
          className="flex flex-1 items-center justify-center gap-2 rounded-control border border-border-subtle px-4 py-3 text-sm font-medium text-text-primary disabled:opacity-40"
        >
          <ChevronLeft size={18} aria-hidden="true" />
          Precedente
        </button>

        <button
          type="button"
          disabled={
            currentIndex === exercises.length - 1 ||
            controlsDisabled
          }
          onClick={() =>
            void navigateToExercise(currentIndex + 1)
          }
          className="flex flex-1 items-center justify-center gap-2 rounded-control bg-primary px-4 py-3 text-sm font-semibold text-app-bg disabled:opacity-40"
        >
          Successivo
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      {isEditable && (
        <SessionEndActions
          disabled={saving}
          onComplete={handleCompleteSession}
          onCancel={handleCancelSession}
        />
      )}
    </section>
  );
}
