import { CalendarDays, List } from "lucide-react";
import { Button } from "../shared/Button";
import { FormViewport } from "./FormViewport";
import { useLiveQuery } from "dexie-react-hooks";
import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutSessionApi } from "../../apis/workout-session";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { matchPath, Outlet, useLocation } from "react-router-dom";

import { useStandalone } from "../../hooks/useStandalone";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { BrowserNav } from "./BrowserNav";
import { PageBackground, type HomeBackdrop, type HomeBackdropContext } from "../../pages/Home/PageBackground";

type PageMode = "navigation" | "flow";

interface PageConfig {
  title: string;
  backTo?: string;
  mode?: PageMode;
  hideNavigation?: boolean;
}

const pageConfig: Record<string, PageConfig> = {
  "/": { title: "Workouts" },
  "/sessions": { title: "Sessioni" },
  "/workouts/start": { title: "Avvia allenamento", backTo: "/", mode: "flow" },
  "/exercises": { title: "Esercizi" },
  "/exercises/new": {
    title: "Nuovo esercizio",
    backTo: "/exercises",
    mode: "flow",
  },
  "/workout-plans": { title: "Schede" },
  "/settings": { title: "Impostazioni", backTo: "/" },
  "/settings/backup": { title: "Dati e backup", backTo: "/settings", hideNavigation: true },
  "/settings/credits": { title: "Crediti e licenze", backTo: "/settings", hideNavigation: true },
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
    return { title: "Dettaglio esercizio", backTo: "/exercises", hideNavigation: true };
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
  const { pathname, search, state } = useLocation();
  const isStandalone = useStandalone();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [homeBackdrop, setHomeBackdrop] = useState<HomeBackdrop>();
  const [settledBackdrop, setSettledBackdrop] = useState<HomeBackdropContext["settledBackdrop"]>();
  const updateBackdrop = useCallback((backdrop: HomeBackdrop) => {
    setHomeBackdrop((current) => current?.src === backdrop.src ? current : backdrop);
  }, []);
  const settleBackdrop = useCallback((src: string) => {
    setSettledBackdrop((current) => current && current.requested === homeBackdrop?.src && current.src === src
      ? current
      : { requested: homeBackdrop?.src ?? src, src });
  }, [homeBackdrop?.src]);

  const currentPage = getPageConfig(pathname);
  const showNavigation = currentPage.mode !== "flow" && !currentPage.hideNavigation;
  const isHome = pathname === "/";
  const isExercises = pathname === "/exercises";
  const isActiveSession = Boolean(matchPath("/sessions/:sessionId", pathname));
  const isFormFlow = currentPage.mode === "flow" && !pathname.startsWith("/sessions/");
  const boundedContent = isStandalone || isHome || isExercises || isActiveSession || currentPage.hideNavigation;
  const isSessions = pathname === "/sessions";
  const sessionView = isSessions ? search : "";
  const calendarView = new URLSearchParams(sessionView).get("vista") === "calendario";
  const content = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (boundedContent) content.current?.scrollTo(0, 0);
  }, [boundedContent, pathname, sessionView]);
  const returnTo = (state as { returnTo?: unknown } | null)?.returnTo;
  const summaryReturnTo = matchPath("/sessions/:sessionId/summary", pathname)
    && (returnTo === "/sessions" || returnTo === "/sessions?vista=calendario")
    ? returnTo
    : undefined;
  const closeTo = isFormFlow
    ? typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//") && !returnTo.includes("\\") && returnTo !== pathname
      ? returnTo
      : currentPage.backTo ?? "/"
    : undefined;
  const isWorkoutPlans = pathname === "/workout-plans";
  const hasPlans = useLiveQuery(
    async () => isWorkoutPlans && (await workoutPlanApi.hasPlans().catch(() => false)),
    [isWorkoutPlans],
    false,
  );
  const hasCompletedSessions = useLiveQuery(
    async () => isSessions && (await workoutSessionApi.hasCompletedSessions().catch(() => false)),
    [isSessions],
    false,
  );

  const showSettings =
    showNavigation &&
    (isHome || isSessions || isExercises || isWorkoutPlans);

  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  return (
    <div data-home-shell={isHome ? "" : undefined} className={`w-full max-w-full overflow-x-clip bg-app-bg ${boundedContent ? "h-(--app-viewport-height)" : "min-h-screen"}`}>
      <FormViewport enabled={isFormFlow || isActiveSession} className={`app-shell-content relative mx-auto flex w-full max-w-107.5 flex-col bg-app-bg text-text-primary ${isFormFlow || boundedContent ? "h-(--app-viewport-height)" : "min-h-screen"}`}>
        {homeBackdrop && (
          <div data-home-backdrop aria-hidden="true" className={`pointer-events-none absolute inset-0 ${isHome ? "" : "invisible"}`}>
            <PageBackground {...homeBackdrop}
              onSettled={settleBackdrop} />
          </div>
        )}
        {!isActiveSession && <AppHeader
          title={currentPage.title}
          actions={isSessions && hasCompletedSessions && (
            <Button variant="ghost" to={calendarView ? "/sessions" : "/sessions?vista=calendario"}
              aria-label={calendarView ? "Mostra storico" : "Mostra calendario"} className="size-11">
              {calendarView ? <List size={20} aria-hidden="true" /> : <CalendarDays size={20} aria-hidden="true" />}
            </Button>
          )}
          backTo={isFormFlow ? undefined : summaryReturnTo ?? currentPage.backTo}
          closeTo={closeTo}
          brand={isHome}
          overlay={isHome}
          sticky={!isStandalone}
          showMenu={!isStandalone && showNavigation}
          createAction={isExercises
            ? { to: "/exercises/new", returnTo: "/exercises", label: "Nuovo" }
            : isWorkoutPlans && hasPlans
              ? { to: "/workout-plans/new", returnTo: "/workout-plans", label: "Nuova" }
              : undefined}
          showSettings={showSettings}
          onMenuClick={openMenu}
        />}

        <main ref={content} data-form-scroll={isFormFlow ? "" : undefined}
          data-viewport-end={isStandalone && !showNavigation && !isActiveSession ? "" : undefined}
          className={`flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col ${isExercises || isActiveSession ? "overflow-hidden" : isFormFlow || boundedContent ? "overflow-y-auto overscroll-contain" : ""}`}>
          <Outlet context={{ updateBackdrop, settledBackdrop } satisfies HomeBackdropContext} />
        </main>

        {showNavigation &&
          (isStandalone ? (
            <BottomNav />
          ) : (
            <BrowserNav isOpen={isMenuOpen} onClose={closeMenu} />
          ))}
      </FormViewport>
    </div>
  );
}
