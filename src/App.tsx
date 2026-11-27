import { lazy, Suspense, useLayoutEffect, type ReactNode } from "react";
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider, useLocation } from "react-router-dom";
import { PwaUpdateLayout } from "./features/pwa/PwaUpdateLayout";
import { AppShell } from "./components/layout";
import { Home } from "./pages/Home";


const Exercises = lazy(() => import("./pages/Exercises").then((m) => ({ default: m.Exercises })));
const WorkoutPlans = lazy(() => import("./pages/WorkoutPlans").then((m) => ({ default: m.WorkoutPlans })));
const WorkoutPlan = lazy(() => import("./pages/WorkoutPlan").then((m) => ({ default: m.WorkoutPlan })));
const Workout = lazy(() => import("./pages/Workout").then((m) => ({ default: m.Workout })));
const StartWorkout = lazy(() => import("./pages/Sessions/StartWorkout").then((m) => ({ default: m.StartWorkout })));
const Sessions = lazy(() => import("./pages/Sessions").then((m) => ({ default: m.Sessions })));
const WorkoutSession = lazy(() => import("./pages/WorkoutSession").then((m) => ({ default: m.WorkoutSession })));
const SessionSummary = lazy(() => import("./pages/SessionSummary").then((m) => ({ default: m.SessionSummary })));
const BackupSettings = lazy(() => import("./pages/Settings/BackupSettings").then((m) => ({ default: m.BackupSettings })));
const CreditsSettings = lazy(() => import("./pages/Settings/CreditsSettings").then((m) => ({ default: m.CreditsSettings })));
const Settings = lazy(() => import("./pages/Settings").then((m) => ({ default: m.Settings })));
const CreateEditExercise = lazy(() => import("./pages/CreateEditExercise").then((m) => ({ default: m.CreateEditExercise })));
const Exercise = lazy(() => import("./pages/Exercise").then((m) => ({ default: m.Exercise })));
const CreateEditWorkoutPlan = lazy(() => import("./pages/CreateEditWorkoutPlan").then((m) => ({ default: m.CreateEditWorkoutPlan })));
const CreateEditWorkout = lazy(() => import("./pages/CreateEditWorkout").then((m) => ({ default: m.CreateEditWorkout })));
const CreateEditWorkoutExercise = lazy(() => import("./pages/CreateEditWorkoutExercise").then((m) => ({ default: m.CreateEditWorkoutExercise })));

const WorkoutPlanWizard = lazy(() => import("./features/workout-plan-wizard/WorkoutPlanWizard"));

const WorkoutExerciseEditor = lazy(() => import("./features/workout-plan-wizard/WorkoutExerciseEditor"));

function RouteLoading() {
  return (
    <div role="status" className="flex min-h-(--app-viewport-height) flex-col items-center justify-center gap-2 bg-app-bg text-sm text-text-secondary">
      <span>Caricamento…</span>
    </div>
  );
}

function StartupRoute({ children, waitForHome = false }: { children?: ReactNode; waitForHome?: boolean }) {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (waitForHome && pathname === "/") return;
    document.getElementById("startup-feedback")?.dispatchEvent(new Event("workouts:bootstrap-ready"));
  }, [pathname, waitForHome]);
  return children;
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<PwaUpdateLayout />}>
      <Route
        element={
          <Suspense fallback={<RouteLoading />}>
            <StartupRoute waitForHome><AppShell /></StartupRoute>
          </Suspense>
        }
      >
        <Route index element={<Home />} />
        <Route path="exercises" element={<Suspense fallback={null}><Exercises /></Suspense>} />
        <Route path="exercises/new" element={<CreateEditExercise />} />
        <Route path="exercises/:id/edit" element={<CreateEditExercise />} />
        <Route path="exercise/:id" element={<Exercise />} />
        <Route path="workout-plans" element={<WorkoutPlans />} />
        <Route path="workout-plans/:id/edit" element={<CreateEditWorkoutPlan />} />
        <Route path="workout-plans/:id" element={<WorkoutPlan />} />
        <Route path="workout-plans/:planId/workouts/new" element={<CreateEditWorkout />} />
        <Route path="workout-plans/:planId/workouts/:workoutId/edit" element={<CreateEditWorkout />} />
        <Route path="workout-plans/:planId/workouts/:workoutId" element={<Workout />} />
        <Route path="workout-plans/:planId/workouts/:workoutId/exercises/new" element={<CreateEditWorkoutExercise />} />
        <Route path="workout-plans/:planId/workouts/:workoutId/exercises/:configurationId/edit" element={<CreateEditWorkoutExercise />} />
        <Route path="workouts/start" element={<StartWorkout />} />
        <Route path="sessions" element={<Sessions />} />
        <Route path="sessions/:sessionId" element={<WorkoutSession />} />
        <Route path="sessions/:sessionId/summary" element={<SessionSummary />} />
        <Route path="settings" element={<Settings />} />
        <Route path="settings/backup" element={<BackupSettings />} />
        <Route path="settings/credits" element={<CreditsSettings />} />
      </Route>
      <Route path="workout-plans/new" element={
        <Suspense fallback={<RouteLoading />}>
          <StartupRoute><WorkoutPlanWizard /></StartupRoute>
        </Suspense>
      } />
      <Route path="workout-plans/:planId/workouts/:workoutId/configure" element={
        <Suspense fallback={<RouteLoading />}>
          <StartupRoute><WorkoutExerciseEditor /></StartupRoute>
        </Suspense>
      } />
      <Route path="*" element={<StartupRoute />} />
    </Route>
  ),
);

export default function App() {
  return <RouterProvider router={router} />;
}
