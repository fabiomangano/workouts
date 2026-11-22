
import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, Dumbbell, Layers3 } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import type {
  SessionExercise,
  WorkoutSession,
} from "../../db";
import { workoutSessionApi } from "../../apis/workout-session";

type SummaryData = {
  session: WorkoutSession;
  exercises: SessionExercise[];
};

function formatDuration(startedAt: string, endedAt?: string): string {
  if (!endedAt) return "—";

  const durationMs =
    new Date(endedAt).getTime() -
    new Date(startedAt).getTime();

  const minutes = Math.max(0, Math.floor(durationMs / 60000));
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${minutes} min`;

  return `${hours} h ${remainingMinutes} min`;
}

function formatWeight(weightKg: number | null): string {
  return weightKg === null ? "Corpo libero" : `${weightKg} kg`;
}

export function SessionSummary() {
  const { sessionId } = useParams<{ sessionId: string }>();

  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSummary() {
      if (!sessionId) {
        setError("Sessione non valida.");
        setLoading(false);
        return;
      }

      try {
        const [session, exercises] = await Promise.all([
          workoutSessionApi.getById(sessionId),
          workoutSessionApi.getExercises(sessionId),
        ]);

        if (cancelled) return;

        if (!session) {
          setError("Sessione non trovata.");
          return;
        }

        if (session.status !== "completed") {
          setError("Questa sessione non è stata completata.");
          return;
        }

        setData({ session, exercises });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Impossibile caricare il riepilogo.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSummary();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-app-bg">
        <p className="text-sm text-text-secondary">Caricamento...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
        <p role="alert" className="text-sm text-danger">
          {error ?? "Riepilogo non disponibile."}
        </p>

        <Link to="/" className="text-sm font-medium text-primary">
          Torna alla Home
        </Link>
      </section>
    );
  }

  const { session, exercises } = data;

  const allSets = exercises.flatMap((exercise) => exercise.sets);
  const completedSets = allSets.filter((set) => set.completed);

  const totalVolume = completedSets.reduce(
    (total, set) =>
      total + (set.weightKg ?? 0) * set.reps,
    0,
  );

  const completedExercises = exercises.filter((exercise) =>
    exercise.sets.some((set) => set.completed),
  ).length;

  const stats = [
    {
      label: "Durata",
      value: formatDuration(session.startedAt, session.endedAt),
      icon: Clock3,
    },
    {
      label: "Esercizi eseguiti",
      value: `${completedExercises}/${exercises.length}`,
      icon: Dumbbell,
    },
    {
      label: "Serie completate",
      value: `${completedSets.length}/${allSets.length}`,
      icon: Layers3,
    },
    {
      label: "Volume registrato",
      value: `${Math.round(totalVolume).toLocaleString("it-IT")} kg`,
      icon: Dumbbell,
    },
  ];

  return (
    <section className="flex flex-1 flex-col bg-app-bg px-6 py-8">
      <div className="flex flex-col items-center text-center">
        <div className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CheckCircle2 size={42} strokeWidth={1.8} />
        </div>

        <p className="mt-5 text-xs uppercase tracking-[0.2em] text-primary">
          Allenamento completato
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
          {session.workoutName}
        </h1>

        <p className="mt-3 text-sm text-text-secondary">
          {new Date(session.startedAt).toLocaleDateString("it-IT", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-card border border-border-subtle bg-surface p-4"
          >
            <Icon
              size={20}
              className="text-primary"
              aria-hidden="true"
            />

            <p className="mt-4 text-xl font-bold tabular-nums text-text-primary">
              {value}
            </p>

            <p className="mt-1 text-xs text-text-secondary">
              {label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-text-primary">
          Riepilogo esercizi
        </h2>

        <div className="mt-4 space-y-3">
          {exercises.map((exercise) => (
            <div
              key={exercise.id}
              className="rounded-card border border-border-subtle bg-surface p-4"
            >
              <h3 className="font-semibold text-text-primary">
                {exercise.exerciseName}
              </h3>

              <p className="mt-1 text-xs text-text-secondary">
                {exercise.sets.filter((set) => set.completed).length}
                /{exercise.sets.length} serie completate
              </p>

              <div className="mt-4 space-y-2">
                {exercise.sets.map((set, index) => (
                  <div
                    key={set.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-text-secondary">
                      Serie {index + 1}
                    </span>

                    <span
                      className={
                        set.completed
                          ? "font-medium text-text-primary"
                          : "text-text-secondary"
                      }
                    >
                      {set.reps} rip. × {formatWeight(set.weightKg)}
                    </span>

                    <span
                      className={
                        set.completed
                          ? "text-primary"
                          : "text-text-secondary"
                      }
                    >
                      {set.completed ? "✓" : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Link
        to="/"
        replace
        className="mt-10 flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 font-semibold text-app-bg"
      >
        Torna alla Home
      </Link>
    </section>
  );
}
