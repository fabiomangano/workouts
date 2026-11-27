import { useEffect, useLayoutEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import type { Workout, WorkoutPlan, WorkoutSession } from "../../db";
import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutApi } from "../../apis/workout";
import { isWithinPlanPeriod, workoutSessionApi } from "../../apis/workout-session";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";

import type { HomeBackdropContext } from "./PageBackground";
import { preloadHomeImage } from "./home-image-cache";
import { NoWorkoutPlan } from "./NoWorkoutPlan";
import { RestDay } from "./RestDay";
import { startupFirstMark, startupMark, startupMeasure } from "../../utils/startup-performance";
import { getSessionProgress } from "../WorkoutSession/session-progress";
import { consumeSessionCompletion } from "../WorkoutSession/session-completion";
import { ActiveWorkout, CompletedWorkout } from "./ActiveWorkout";
import "./home.css";

type HomeData = {
  plan?: WorkoutPlan;
  workout?: Workout;
  session?: WorkoutSession & { completedExerciseCount: number };
  completedSession?: WorkoutSession & { completedExerciseCount: number; animateCompletion: boolean };
  exerciseCount: number;
};

const HOME_BACKGROUNDS = {
  default: "/images/woman-squat.jpg",
  workout: "/images/man-pullup.jpg",
  rest: "/images/man-sitting.jpg",
};

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getToday(): string {
  return getLocalDateKey(new Date());
}

function getTodayWeekday(): number {
  return new Date().getDay() || 7;
}

export function Home() {
  const navigate = useNavigate();
  const { updateBackdrop, settledBackdrop } = useOutletContext<HomeBackdropContext>();
  const [data, setData] = useState<HomeData>({ exerciseCount: 0 });
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasWorkout = !loading && Boolean(data.session || data.workout);
  const restDay = !loading && !data.session && Boolean(data.plan) && !data.workout;
  const background = hasWorkout ? HOME_BACKGROUNDS.workout : restDay ? HOME_BACKGROUNDS.rest : HOME_BACKGROUNDS.default;

  useLayoutEffect(() => {
    startupFirstMark("home-first-commit");
    if (!loading) {
      startupFirstMark(error ? "home-error-commit" : "home-ready-commit");
    }
  }, [loading, error]);

  const settledBackground = settledBackdrop?.requested === background ? settledBackdrop.src : undefined;

  useLayoutEffect(() => {
    if (loading) return;
    updateBackdrop({
      src: background,
      fallbackSrc: HOME_BACKGROUNDS.default,
      fullscreen: hasWorkout,
      imageOffsetY: hasWorkout ? "calc(var(--spacing) * 12)" : undefined,
      monochrome: hasWorkout || restDay,
      imageClassName: restDay ? "origin-bottom scale-110" : undefined,
    });
  }, [loading, background, hasWorkout, restDay, updateBackdrop]);

  useLayoutEffect(() => {
    if (loading || !settledBackground) return;
    startupFirstMark("home-background-settled");
    document.getElementById("startup-feedback")?.dispatchEvent(new Event("workouts:bootstrap-ready"));
  }, [loading, settledBackground]);

  useEffect(() => {
    if (!settledBackground) return;
    for (const src of Object.values(HOME_BACKGROUNDS)) {
      if (src === background || src === settledBackground) continue;
      // Retain decoded images after the active background is ready; low priority
      // keeps them from competing with bootstrap and the first Home image.
      void preloadHomeImage(src, "low").catch(() => undefined);
    }
  }, [background, settledBackground]);

  useEffect(() => {
    let cancelled = false;
    async function loadHome() {
      const started = startupMark("home-data-start");
      try {
        const activeSession = await workoutSessionApi.getInProgress();
        const activePlan = await workoutPlanApi.getActive();
        // Una sessione in corso ha sempre la priorità.
        if (activeSession) {
          const exercises = await workoutSessionApi.getExercises(activeSession.id);
          if (!cancelled) {
            const { completedExercises } = getSessionProgress(exercises);
            setData({
              plan: activePlan,
              session: { ...activeSession, completedExerciseCount: completedExercises },
              exerciseCount: exercises.length,
            });
          }
          return;
        }
        if (!activePlan) {
          if (!cancelled) setData({ exerciseCount: 0 });
          return;
        }
        const today = getToday();
        if (!isWithinPlanPeriod(today, activePlan)) {
          if (!cancelled) setData({ plan: activePlan, exerciseCount: 0 });
          return;
        }
        const workouts = await workoutApi.getByWeekday(activePlan.id, getTodayWeekday());
        const todayWorkout = workouts[0];
        if (!todayWorkout) {
          if (!cancelled) setData({ plan: activePlan, exerciseCount: 0 });
          return;
        }
        const sessions = await workoutSessionApi.getByScheduledDate(today);
        // La data programmata, non la data di esecuzione, identifica
        // la ricorrenza. Questo comprende gli allenamenti anticipati.
        const completedSession = sessions
          .filter((session) => session.workoutId === todayWorkout.id && session.status === "completed")
          .sort((a, b) => (b.endedAt ?? b.startedAt).localeCompare(a.endedAt ?? a.startedAt))[0];
        if (completedSession) {
          const exercises = await workoutSessionApi.getExercises(completedSession.id);
          if (!cancelled) {
            setData({
              plan: activePlan,
              workout: todayWorkout,
              exerciseCount: exercises.length,
              completedSession: {
                ...completedSession,
                completedExerciseCount: getSessionProgress(exercises).completedExercises,
                animateCompletion: consumeSessionCompletion(completedSession.id),
              },
            });
          }
          return;
        }

        const configurations = await exerciseConfigurationApi.getByWorkoutId(todayWorkout.id);
        if (!cancelled) {
          setData({ plan: activePlan, workout: todayWorkout, exerciseCount: configurations.length });
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Impossibile caricare l'allenamento.");
      } finally {
        startupMeasure("home-data", started);
        if (!cancelled) setLoading(false);
      }
    }
    void loadHome();
    return () => { cancelled = true; };
  }, []);

  async function handleWorkoutAction() {
    if (starting) return;
    setStarting(true);
    setError(null);
    try {
      if (data.session) {
        navigate(`/sessions/${data.session.id}`);
        return;
      }
      if (!data.workout) return;
      const session = await workoutSessionApi.start({ workoutId: data.workout.id, scheduledDate: getToday() });
      navigate(`/sessions/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossibile avviare l'allenamento.");
    } finally {
      setStarting(false);
    }
  }

  function renderContent() {
    if (loading) {
      return (
        <p role="status" className="text-sm text-text-secondary">Caricamento...</p>
      );
    }
    if (data.session) {
      return (
        <ActiveWorkout
          workoutName={data.session.workoutName}
          exerciseCount={data.exerciseCount}
          status="in_progress"
          startedAt={data.session.startedAt}
          completedExerciseCount={data.session.completedExerciseCount}
          onAction={() => void handleWorkoutAction()}
        />
      );
    }
    if (!data.plan) {
      return (
        <NoWorkoutPlan
          eyebrow="Allenamento"
          title="Inizia qui"
          description="Crea la tua prima scheda"
          action={{
            label: "Crea la tua prima scheda",
            to: "/workout-plans/new",
            state: { returnTo: "/" },
          }}
        />
      );
    }
    if (!data.workout) {
      return <RestDay />;
    }
    if (data.completedSession) {
      const executionDate = getLocalDateKey(new Date(data.completedSession.startedAt));
      return (
        <CompletedWorkout
          session={data.completedSession}
          exerciseCount={data.exerciseCount}
          anticipated={executionDate < getToday()}
        />
      );
    }
    return (
      <ActiveWorkout
        workoutName={data.workout.name}
        exerciseCount={data.exerciseCount}
        status="scheduled"
        detailsTo={`/workout-plans/${data.workout.planId}/workouts/${data.workout.id}/configure?da=home`}
        onAction={() => void handleWorkoutAction()}
      />
    );
  }

  return (
    <section className="home-content relative z-10 flex flex-1 flex-col px-6 py-4 text-center"
      data-home-workout-action={hasWorkout ? "" : undefined}
      data-home-rest={restDay ? "" : undefined}>
      <div className="home-composition grid flex-1">
        <div className="row-start-2 min-w-0">
          {renderContent()}
        </div>
      </div>
      {error && (
        <div role="alert" className="mt-3 rounded-control border border-danger bg-app-bg/90 p-3 text-sm text-danger">
          {error}
        </div>
      )}
    </section>
  );
}
