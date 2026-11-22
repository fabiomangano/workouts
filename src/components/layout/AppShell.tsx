
import { useCallback, useState } from "react";
import { matchPath, Outlet, useLocation } from "react-router-dom";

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
  },
};

function getPageConfig(pathname: string): PageConfig {
  const staticPage = pageConfig[pathname];

  if (staticPage) {
    return staticPage;
  }

  const workoutEditMatch = matchPath(
    "/workout-plans/:planId/workouts/:workoutId/edit",
    pathname,
  );

  if (workoutEditMatch) {
    return {
      title: "Modifica allenamento",
      backTo: `/workout-plans/${workoutEditMatch.params.planId}`,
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
    };
  }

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
          showMenu={!isStandalone}
          showAddExercise={isExercises}
          onMenuClick={openMenu}
        />

        <main className="flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col">
          <Outlet />
        </main>

        {isStandalone ? (
          <BottomNav />
        ) : (
          <BrowserNav
            isOpen={isMenuOpen}
            onClose={closeMenu}
          />
        )}
      </div>
    </div>
  );
}
