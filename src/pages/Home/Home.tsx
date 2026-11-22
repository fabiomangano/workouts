
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { Workout, WorkoutPlan, WorkoutSession } from "../../db";
import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutApi } from "../../apis/workout";
import { workoutSessionApi } from "../../apis/workout-session";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";

import { PageBackground } from "./PageBackground";
import { NoWorkoutPlan } from "./NoWorkoutPlan";
import { ActiveWorkout } from "./ActiveWorkout";

type HomeData = {
  plan?: WorkoutPlan;
  workout?: Workout;
  session?: WorkoutSession;
  exerciseCount: number;
};

function getToday(): string {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getTodayWeekday(): number {
  return new Date().getDay() || 7;
}

export function Home() {
  const navigate = useNavigate();

  const [data, setData] = useState<HomeData>({
    exerciseCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadHome() {
      try {
        const activeSession = await workoutSessionApi.getInProgress();
        const activePlan = await workoutPlanApi.getActive();

        if (activeSession) {
          const exercises = await workoutSessionApi.getExercises(
            activeSession.id,
          );

          if (!cancelled) {
            setData({
              plan: activePlan,
              session: activeSession,
              exerciseCount: exercises.length,
            });
          }

          return;
        }

        if (!activePlan) {
          if (!cancelled) {
            setData({ exerciseCount: 0 });
          }

          return;
        }

        const workouts = await workoutApi.getByWeekday(
          activePlan.id,
          getTodayWeekday(),
        );

        const todayWorkout = workouts[0];

        if (!todayWorkout) {
          if (!cancelled) {
            setData({
              plan: activePlan,
              exerciseCount: 0,
            });
          }

          return;
        }

        const configurations =
          await exerciseConfigurationApi.getByWorkoutId(
            todayWorkout.id,
          );

        if (!cancelled) {
          setData({
            plan: activePlan,
            workout: todayWorkout,
            exerciseCount: configurations.length,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Impossibile caricare l'allenamento.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadHome();

    return () => {
      cancelled = true;
    };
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

      if (!data.workout) {
        return;
      }

      const session = await workoutSessionApi.start({
        workoutId: data.workout.id,
        scheduledDate: getToday(),
      });

      navigate(`/sessions/${session.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossibile avviare l'allenamento.",
      );
    } finally {
      setStarting(false);
    }
  }

  function renderContent() {
    if (loading) {
      return (
        <div className="relative z-10 flex flex-1 items-center justify-center">
          <p className="text-sm text-text-secondary">
            Caricamento...
          </p>
        </div>
      );
    }

    if (data.session) {
      return (
        <ActiveWorkout
          workoutName={data.session.workoutName}
          planName={data.plan?.name ?? "Allenamento"}
          exerciseCount={data.exerciseCount}
          isInProgress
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

    return (
      <ActiveWorkout
        workoutName={data.workout.name}
        planName={data.plan.name}
        exerciseCount={data.exerciseCount}
        onAction={() => void handleWorkoutAction()}
      />
    );
  }

  return (
    <section className="relative flex min-h-screen flex-1 flex-col overflow-hidden bg-app-bg">
      <PageBackground src="/images/woman-squat.jpg" />

      {renderContent()}

      {error && (
        <div
          role="alert"
          className="relative z-10 mx-6 mb-6 rounded-control border border-danger p-3 text-center text-sm text-danger"
        >
          {error}
        </div>
      )}
    </section>
  );
}
