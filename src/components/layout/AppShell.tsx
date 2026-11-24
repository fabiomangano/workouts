import { useCallback, useState } from "react";
import { matchPath, Outlet, useLocation } from "react-router-dom";

import { useWorkoutPlanCreation } from "../../hooks/useWorkoutPlanCreation";
import { useStandalone } from "../../hooks/useStandalone";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { BrowserNav } from "./BrowserNav";

type PageMode = "navigation" | "flow";

interface PageConfig {
  title: string;
  backTo?: string;
  mode?: PageMode;
}

const pageConfig: Record<string, PageConfig> = {
  "/": { title: "Workouts" },
  "/sessions": { title: "Sessioni" },
  "/exercises": { title: "Esercizi" },
  "/exercises/new": {
    title: "Nuovo esercizio",
    backTo: "/exercises",
    mode: "flow",
  },
  "/workout-plans": { title: "Schede" },
  "/workout-plans/new": {
    title: "Nuova scheda",
    backTo: "/workout-plans",
    mode: "flow",
  },
  "/settings": { title: "Impostazioni", backTo: "/" },
};

function getPageConfig(pathname: string): PageConfig {
  const staticPage = pageConfig[pathname];
  if (staticPage) return staticPage;

  const summaryMatch = matchPath("/sessions/:sessionId/summary", pathname);
  if (summaryMatch) {
    return { title: "Riepilogo allenamento", backTo: "/", mode: "flow" };
  }

  const sessionMatch = matchPath("/sessions/:sessionId", pathname);
  if (sessionMatch) {
    return { title: "Allenamento in corso", backTo: "/", mode: "flow" };
  }

  const configurationEditMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId/exercises/:configurationId/edit",
    pathname,
  );
  if (configurationEditMatch) {
    const { planId, workoutId } = configurationEditMatch.params;
    return {
      title: "Modifica esercizio",
      backTo: `/workout-plans/${planId}/workouts/${workoutId}`,
      mode: "flow",
    };
  }

  const configurationCreateMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId/exercises/new",
    pathname,
  );
  if (configurationCreateMatch) {
    const { planId, workoutId } = configurationCreateMatch.params;
    return {
      title: "Aggiungi esercizio",
      backTo: `/workout-plans/${planId}/workouts/${workoutId}`,
      mode: "flow",
    };
  }

  const workoutEditMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId/edit",
    pathname,
  );
  if (workoutEditMatch) {
    const { planId, workoutId } = workoutEditMatch.params;
    return {
      title: "Modifica allenamento",
      backTo: `/workout-plans/${planId}/workouts/${workoutId}`,
      mode: "flow",
    };
  }

  const workoutCreateMatch = matchPath(
    "/workout-plans/:planId/workouts/new",
    pathname,
  );
  if (workoutCreateMatch) {
    return {
      title: "Nuovo allenamento",
      backTo: `/workout-plans/${workoutCreateMatch.params.planId}`,
      mode: "flow",
    };
  }

  const workoutDetailMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId",
    pathname,
  );
  if (workoutDetailMatch) {
    return {
      title: "Dettaglio allenamento",
      backTo: `/workout-plans/${workoutDetailMatch.params.planId}`,
    };
  }

  const exerciseEditMatch = matchPath("/exercises/:id/edit", pathname);
  if (exerciseEditMatch) {
    return {
      title: "Modifica esercizio",
      backTo: `/exercise/${exerciseEditMatch.params.id}`,
      mode: "flow",
    };
  }

  const exerciseDetailMatch = matchPath("/exercise/:id", pathname);
  if (exerciseDetailMatch) {
    return { title: "Dettaglio esercizio", backTo: "/exercises" };
  }

  const planEditMatch = matchPath("/workout-plans/:id/edit", pathname);
  if (planEditMatch) {
    return {
      title: "Modifica scheda",
      backTo: `/workout-plans/${planEditMatch.params.id}`,
      mode: "flow",
    };
  }

  const planDetailMatch = matchPath("/workout-plans/:id", pathname);
  if (planDetailMatch) {
    return { title: "Dettaglio scheda", backTo: "/workout-plans" };
  }

  return pageConfig["/"];
}

export function AppShell() {
  const { pathname, state } = useLocation();
  const isStandalone = useStandalone();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const currentPage = getPageConfig(pathname);
  const showNavigation = currentPage.mode !== "flow";
  const isFormFlow = currentPage.mode === "flow" && !pathname.startsWith("/sessions/");
  const returnTo = (state as { returnTo?: unknown } | null)?.returnTo;
  const { creation, closeTo: creationOrigin, backToPreviousStep, exitError } =
    useWorkoutPlanCreation(pathname, returnTo);
  const closeTo = creationOrigin ?? (isFormFlow
    ? typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//") && !returnTo.includes("\\") && returnTo !== pathname
      ? returnTo
      : currentPage.backTo ?? "/"
    : undefined);
  const isHome = pathname === "/";
  const isExercises = pathname === "/exercises";

  const showSettings =
    showNavigation &&
    (isHome || pathname === "/sessions" || isExercises || pathname === "/workout-plans");

  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-app-bg">
      <div className="relative mx-auto flex min-h-screen w-full max-w-107.5 flex-col bg-app-bg text-text-primary">
        <AppHeader
          title={currentPage.title}
          backTo={isFormFlow ? undefined : currentPage.backTo}
          closeTo={closeTo}
          onBack={backToPreviousStep}
          navigationDisabled={creation?.busy}
          overlay={isHome}
          sticky={!isStandalone}
          showMenu={!isStandalone && showNavigation}
          showAddExercise={isExercises}
          showSettings={showSettings}
          onMenuClick={openMenu}
        />

        <main className="flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col">
          {exitError && <p role="alert" className="px-4 py-3 text-sm text-danger">{exitError}</p>}
          <Outlet context={creation} />
        </main>

        {showNavigation &&
          (isStandalone ? (
            <BottomNav />
          ) : (
            <BrowserNav isOpen={isMenuOpen} onClose={closeMenu} />
          ))}
      </div>
    </div>
  );
}
