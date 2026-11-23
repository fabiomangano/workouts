
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/layout";

const Home = lazy(() =>
  import("./pages/Home").then((m) => ({ default: m.Home })),
);

const Exercises = lazy(() =>
  import("./pages/Exercises").then((m) => ({
    default: m.Exercises,
  })),
);

const WorkoutPlans = lazy(() =>
  import("./pages/WorkoutPlans").then((m) => ({
    default: m.WorkoutPlans,
  })),
);

const WorkoutPlan = lazy(() =>
  import("./pages/WorkoutPlan").then((m) => ({
    default: m.WorkoutPlan,
  })),
);

const Workout = lazy(() =>
  import("./pages/Workout").then((m) => ({
    default: m.Workout,
  })),
);

const Sessions = lazy(() =>
  import("./pages/Sessions").then((m) => ({
    default: m.Sessions,
  })),
);

const WorkoutSession = lazy(() =>
  import("./pages/WorkoutSession").then((m) => ({
    default: m.WorkoutSession,
  })),
);

const SessionSummary = lazy(() =>
  import("./pages/SessionSummary").then((m) => ({
    default: m.SessionSummary,
  })),
);

const Settings = lazy(() =>
  import("./pages/Settings").then((m) => ({
    default: m.Settings,
  })),
);

const CreateEditExercise = lazy(() =>
  import("./pages/CreateEditExercise").then((m) => ({
    default: m.CreateEditExercise,
  })),
);

const Exercise = lazy(() =>
  import("./pages/Exercise").then((m) => ({
    default: m.Exercise,
  })),
);

const CreateEditWorkoutPlan = lazy(() =>
  import("./pages/CreateEditWorkoutPlan").then((m) => ({
    default: m.CreateEditWorkoutPlan,
  })),
);

const CreateEditWorkout = lazy(() =>
  import("./pages/CreateEditWorkout").then((m) => ({
    default: m.CreateEditWorkout,
  })),
);

const CreateEditWorkoutExercise = lazy(() =>
  import("./pages/CreateEditWorkoutExercise").then((m) => ({
    default: m.CreateEditWorkoutExercise,
  })),
);

export default function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={<div className="min-h-screen bg-app-bg" />}
      >
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Home />} />

            {/* Exercise catalog */}
            <Route
              path="exercises"
              element={<Exercises />}
            />
            <Route
              path="exercises/new"
              element={<CreateEditExercise />}
            />
            <Route
              path="exercises/:id/edit"
              element={<CreateEditExercise />}
            />
            <Route
              path="exercise/:id"
              element={<Exercise />}
            />

            {/* Workout plans */}
            <Route
              path="workout-plans"
              element={<WorkoutPlans />}
            />
            <Route
              path="workout-plans/new"
              element={<CreateEditWorkoutPlan />}
            />
            <Route
              path="workout-plans/:id/edit"
              element={<CreateEditWorkoutPlan />}
            />
            <Route
              path="workout-plans/:id"
              element={<WorkoutPlan />}
            />

            {/* Workouts */}
            <Route
              path="workout-plans/:planId/workouts/new"
              element={<CreateEditWorkout />}
            />
            <Route
              path="workout-plans/:planId/workouts/:workoutId/edit"
              element={<CreateEditWorkout />}
            />
            <Route
              path="workout-plans/:planId/workouts/:workoutId"
              element={<Workout />}
            />

            {/* Workout exercise configurations */}
            <Route
              path="workout-plans/:planId/workouts/:workoutId/exercises/new"
              element={<CreateEditWorkoutExercise />}
            />
            <Route
              path="workout-plans/:planId/workouts/:workoutId/exercises/:configurationId/edit"
              element={<CreateEditWorkoutExercise />}
            />

            {/* Workout sessions */}
            <Route
              path="sessions"
              element={<Sessions />}
            />
            <Route
              path="sessions/:sessionId"
              element={<WorkoutSession />}
            />
            <Route
              path="sessions/:sessionId/summary"
              element={<SessionSummary />}
            />

            {/* Settings */}
            <Route
              path="settings"
              element={<Settings />}
            />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
