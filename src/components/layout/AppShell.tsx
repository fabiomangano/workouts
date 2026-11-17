
import { useCallback, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { useStandalone } from "../../hooks/useStandalone";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { BrowserNav } from "./BrowserNav";

export function AppShell() {
  const { pathname } = useLocation();
  const isStandalone = useStandalone();

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isHome = pathname === "/";
  const isExercises = pathname === "/exercises";

  const pageTitle = isHome
    ? "Workouts"
    : pathname.startsWith("/exercises")
      ? "Esercizi"
      : pathname.startsWith("/workout-plans")
        ? "Schede"
        : pathname.startsWith("/settings")
          ? "Impostazioni"
          : "Workouts";

  const openMenu = useCallback(() => {
    setIsMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  return (
    <div className="min-h-dvh bg-app-bg">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-107.5 flex-col bg-app-bg text-text-primary">
        <AppHeader
          title={pageTitle}
          overlay={isHome}
          sticky={!isStandalone}
          showMenu={!isStandalone}
          showAddExercise={isExercises}
          onMenuClick={openMenu}
        />

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Outlet />
        </main>

        {/* {isStandalone ? (
          <BottomNav />
        ) : (
          <BrowserNav
            isOpen={isMenuOpen}
            onClose={closeMenu}
          />
        )} */}
        <BottomNav />
      </div>
    </div>
  );
}
