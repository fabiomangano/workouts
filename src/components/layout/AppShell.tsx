
import { useCallback, useState } from "react";
import {
  matchPath,
  Outlet,
  useLocation,
} from "react-router-dom";

import { useStandalone } from "../../hooks/useStandalone";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { BrowserNav } from "./BrowserNav";

interface PageConfig {
  title: string;
  backTo?: string;
}

const pageConfig: Record<string, PageConfig> = {
  "/": {
    title: "Workouts",
  },
  "/sessions": {
    title: "Sessioni",
  },
  "/exercises": {
    title: "Esercizi",
  },
  "/exercises/new": {
    title: "Nuovo esercizio",
    backTo: "/exercises",
  },
  "/workout-plans": {
    title: "Schede",
  },
  "/workout-plans/new": {
    title: "Nuova scheda",
    backTo: "/workout-plans",
  },
  "/settings": {
    title: "Impostazioni",
    backTo: "/",
  },
};

function getPageConfig(pathname: string): PageConfig {
  const staticPage = pageConfig[pathname];

  if (staticPage) {
    return staticPage;
  }

  // Workout session summary
  const summaryMatch = matchPath(
    "/sessions/:sessionId/summary",
    pathname,
  );

  if (summaryMatch) {
    return {
      title: "Riepilogo allenamento",
      backTo: "/",
    };
  }

  // Workout session
  const sessionMatch = matchPath(
    "/sessions/:sessionId",
    pathname,
  );

  if (sessionMatch) {
    return {
      title: "Allenamento in corso",
      backTo: "/",
    };
  }

  // Edit workout exercise configuration
  const configurationEditMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId/exercises/:configurationId/edit",
    pathname,
  );

  if (configurationEditMatch) {
    const { planId, workoutId } = configurationEditMatch.params;

    return {
      title: "Modifica esercizio",
      backTo: `/workout-plans/${planId}/workouts/${workoutId}`,
    };
  }

  // Create workout exercise configuration
  const configurationCreateMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId/exercises/new",
    pathname,
  );

  if (configurationCreateMatch) {
    const { planId, workoutId } = configurationCreateMatch.params;

    return {
      title: "Aggiungi esercizio",
      backTo: `/workout-plans/${planId}/workouts/${workoutId}`,
    };
  }

  // Edit workout
  const workoutEditMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId/edit",
    pathname,
  );

  if (workoutEditMatch) {
    const { planId, workoutId } = workoutEditMatch.params;

    return {
      title: "Modifica allenamento",
      backTo: `/workout-plans/${planId}/workouts/${workoutId}`,
    };
  }

  // Create workout
  const workoutCreateMatch = matchPath(
    "/workout-plans/:planId/workouts/new",
    pathname,
  );

  if (workoutCreateMatch) {
    return {
      title: "Nuovo allenamento",
      backTo: `/workout-plans/${workoutCreateMatch.params.planId}`,
    };
  }

  // Workout detail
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

  // Edit catalog exercise
  const exerciseEditMatch = matchPath(
    "/exercises/:id/edit",
    pathname,
  );

  if (exerciseEditMatch) {
    return {
      title: "Modifica esercizio",
      backTo: `/exercise/${exerciseEditMatch.params.id}`,
    };
  }

  // Catalog exercise detail
  const exerciseDetailMatch = matchPath(
    "/exercise/:id",
    pathname,
  );

  if (exerciseDetailMatch) {
    return {
      title: "Dettaglio esercizio",
      backTo: "/exercises",
    };
  }

  // Edit workout plan
  const planEditMatch = matchPath(
    "/workout-plans/:id/edit",
    pathname,
  );

  if (planEditMatch) {
    return {
      title: "Modifica scheda",
      backTo: `/workout-plans/${planEditMatch.params.id}`,
    };
  }

  // Workout plan detail
  const planDetailMatch = matchPath(
    "/workout-plans/:id",
    pathname,
  );

  if (planDetailMatch) {
    return {
      title: "Dettaglio scheda",
      backTo: "/workout-plans",
    };
  }

  return pageConfig["/"];
}

export function AppShell() {
  const { pathname } = useLocation();
  const isStandalone = useStandalone();

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const currentPage = getPageConfig(pathname);

  const isHome = pathname === "/";
  const isExercises = pathname === "/exercises";

  const isWorkoutSession = Boolean(
    matchPath("/sessions/:sessionId", pathname) ||
    matchPath("/sessions/:sessionId/summary", pathname),
  );

  const showSettings =
    !isWorkoutSession &&
    (isHome ||
      pathname === "/sessions" ||
      isExercises ||
      pathname === "/workout-plans");

  const openMenu = useCallback(() => {
    setIsMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-app-bg">
      <div className="relative mx-auto flex min-h-screen w-full max-w-107.5 flex-col bg-app-bg text-text-primary">
        <AppHeader
          title={currentPage.title}
          backTo={currentPage.backTo}
          overlay={isHome}
          sticky={!isStandalone}
          showMenu={!isStandalone && !isWorkoutSession}
          showAddExercise={isExercises}
          showSettings={showSettings}
          onMenuClick={openMenu}
        />

        <main className="flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col">
          <Outlet />
        </main>

        {!isWorkoutSession &&
          (isStandalone ? (
            <BottomNav />
          ) : (
            <BrowserNav
              isOpen={isMenuOpen}
              onClose={closeMenu}
            />
          ))}
      </div>
    </div>
  );
}
