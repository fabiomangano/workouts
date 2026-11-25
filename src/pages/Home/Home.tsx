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
import { startupFirstMark, startupMark, startupMeasure } from "../../utils/startup-performance";
import { getSessionProgress } from "../WorkoutSession/session-progress";
import { ActiveWorkout } from "./ActiveWorkout";

type HomeData = {
  plan?: WorkoutPlan;
  workout?: Workout;
  session?: WorkoutSession & { completedExerciseCount: number };
  completedSession?: WorkoutSession;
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
  const centerWorkout = hasWorkout && !data.completedSession;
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
      dimmed: restDay,
      imageClassName: restDay ? "origin-bottom scale-110 brightness-75" : undefined,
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
        const [configurations, sessions] = await Promise.all([
          exerciseConfigurationApi.getByWorkoutId(todayWorkout.id),
          workoutSessionApi.getByScheduledDate(today),
        ]);
        // La data programmata, non la data di esecuzione, identifica
        // la ricorrenza. Questo comprende gli allenamenti anticipati.
        const completedSession = sessions
          .filter((session) => session.workoutId === todayWorkout.id && session.status === "completed")
          .sort((a, b) => (b.endedAt ?? b.startedAt).localeCompare(a.endedAt ?? a.startedAt))[0];
        if (!cancelled) {
          setData({ plan: activePlan, workout: todayWorkout, completedSession, exerciseCount: configurations.length });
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
      if (data.completedSession) {
        navigate(`/sessions/${data.completedSession.id}/summary`);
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
        <div className="relative z-10 flex flex-1 items-center justify-center">
          <p className="text-sm text-text-secondary">Caricamento...</p>
        </div>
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
      return (
        <NoWorkoutPlan
          eyebrow="Giorno di riposo"
          title="Oggi si recupera"
          description="Nessun allenamento programmato per oggi."
        />
      );
    }
    if (data.completedSession) {
      const executionDate = getLocalDateKey(new Date(data.completedSession.startedAt));
      const today = getToday();
      const anticipated = executionDate < today;
      return (
        <ActiveWorkout
          workoutName={data.completedSession.workoutName}
          exerciseCount={data.exerciseCount}
          status={anticipated ? "anticipated" : "completed"}
          executionDate={anticipated ? data.completedSession.startedAt : undefined}
          onAction={() => void handleWorkoutAction()}
        />
      );
    }
    return (
      <ActiveWorkout
        workoutName={data.workout.name}
        exerciseCount={data.exerciseCount}
        status="scheduled"
        detailsTo={`/workout-plans/${data.workout.planId}/workouts/${data.workout.id}`}
        onAction={() => void handleWorkoutAction()}
      />
    );
  }

  return (
    <section className="flex flex-1 flex-col">
      <div className={`grid flex-1 ${centerWorkout ? "grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "grid-rows-[minmax(0,1.1fr)_auto_minmax(0,0.9fr)]"}`}>
        <div className="row-start-2 flex min-w-0 flex-col">
          {renderContent()}
        </div>
      </div>
      {error && (
        <div role="alert" className="relative z-10 mx-6 mb-6 rounded-control border border-danger p-3 text-center text-sm text-danger">
          {error}
        </div>
      )}
    </section>
  );
}
