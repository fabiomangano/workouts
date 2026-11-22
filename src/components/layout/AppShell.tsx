
import { useCallback, useState } from "react";
import { Outlet, useLocation, matchPath } from "react-router-dom";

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

export function AppShell() {
  const { pathname } = useLocation();
  const isStandalone = useStandalone();

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isHome = pathname === "/";
  const isExercises = pathname === "/exercises";

  const exerciseDetailMatch = matchPath(
    "/exercise/:id",
    pathname,
  );

  const exerciseEditMatch = matchPath(
    "/exercises/:id/edit",
    pathname,
  );

  const planDetailMatch = matchPath(
    "/workout-plans/:id",
    pathname,
  );

  const planEditMatch = matchPath(
    "/workout-plans/:id/edit",
    pathname,
  );

  let currentPage: PageConfig =
    pageConfig[pathname] ?? pageConfig["/"];

  if (exerciseDetailMatch) {
    currentPage = {
      title: "Dettaglio esercizio",
      backTo: "/exercises",
    };
  }

  if (exerciseEditMatch) {
    currentPage = {
      title: "Modifica esercizio",
      backTo: `/exercise/${exerciseEditMatch.params.id}`,
    };
  }

  if (planDetailMatch) {
    currentPage = {
      title: "Dettaglio scheda",
      backTo: "/workout-plans",
    };
  }

  if (planEditMatch) {
    currentPage = {
      title: "Modifica scheda",
      backTo: `/workout-plans/${planEditMatch.params.id}`,
    };
  }

  const openMenu = useCallback(() => {
    setIsMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-app-bg">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-107.5 flex-col bg-app-bg text-text-primary">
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
