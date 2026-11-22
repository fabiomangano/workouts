
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/layout";

const Home = lazy(() =>
  import("./pages/Home").then((m) => ({ default: m.Home })),
);

const Exercises = lazy(() =>
  import("./pages/Exercises").then((m) => ({ default: m.Exercises })),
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

const Settings = lazy(() =>
  import("./pages/Settings").then((m) => ({ default: m.Settings })),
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

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-dvh bg-app-bg" />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Home />} />

            <Route path="exercises" element={<Exercises />} />
            <Route path="exercises/new" element={<CreateEditExercise />} />
            <Route
              path="exercises/:id/edit"
              element={<CreateEditExercise />}
            />
            <Route path="exercise/:id" element={<Exercise />} />

            <Route path="workout-plans" element={<WorkoutPlans />} />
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

            <Route
              path="workout-plans/:planId/workouts/new"
              element={<CreateEditWorkout />}
            />
            <Route
              path="workout-plans/:planId/workouts/:workoutId/edit"
              element={<CreateEditWorkout />}
            />

            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
