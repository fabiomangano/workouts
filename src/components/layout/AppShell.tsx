import { FormViewport } from "./FormViewport";
import { Pencil } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { workoutPlanApi } from "../../apis/workout-plan";
import { planIconClass } from "../shared/workout-plan-styles";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link, matchPath, Outlet, useLocation } from "react-router-dom";

import { useStandalone } from "../../hooks/useStandalone";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";
import { BrowserNav } from "./BrowserNav";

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
  "/exercises": { title: "Esercizi" },
  "/exercises/new": {
    title: "Nuovo esercizio",
    backTo: "/exercises",
    mode: "flow",
  },
  "/workout-plans": { title: "Schede" },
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
    return { title: "Scheda", backTo: "/workout-plans" };
  }

  return pageConfig["/"];
}

export function AppShell() {
  const { pathname, state } = useLocation();
  const isStandalone = useStandalone();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const detailId = matchPath("/workout-plans/:id", pathname)?.params.id;
  const detailHeader = useLiveQuery(async () => {
    if (!detailId) return undefined;
    try {
      const plan = await workoutPlanApi.getById(detailId);
      return plan && { id: plan.id, name: plan.name };
    } catch {
      // The detail page reports errors loading the plan.
      return undefined;
    }
  }, [detailId]);
  const detailName = detailId && detailHeader?.id === detailId ? detailHeader.name : undefined;
  const currentPage = getPageConfig(pathname);
  const showNavigation = currentPage.mode !== "flow" && !currentPage.hideNavigation;
  const hasBottomNav = showNavigation && isStandalone;
  const isFormFlow = currentPage.mode === "flow" && !pathname.startsWith("/sessions/");
  const boundedContent = hasBottomNav || currentPage.hideNavigation;
  const content = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (boundedContent) content.current?.scrollTo(0, 0);
  }, [boundedContent, pathname]);
  const returnTo = (state as { returnTo?: unknown } | null)?.returnTo;
  const closeTo = isFormFlow
    ? typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//") && !returnTo.includes("\\") && returnTo !== pathname
      ? returnTo
      : currentPage.backTo ?? "/"
    : undefined;
  const isHome = pathname === "/";
  const isExercises = pathname === "/exercises";
  const isWorkoutPlans = pathname === "/workout-plans";
  const hasPlans = useLiveQuery(
    async () => isWorkoutPlans && (await workoutPlanApi.hasPlans().catch(() => false)),
    [isWorkoutPlans],
    false,
  );

  const showSettings =
    showNavigation &&
    (isHome || pathname === "/sessions" || isExercises || isWorkoutPlans);

  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  return (
    <div className={`w-full max-w-full overflow-x-clip bg-app-bg ${boundedContent ? "h-dvh" : "min-h-screen"}`}>
      <FormViewport enabled={isFormFlow} className={`relative mx-auto flex w-full max-w-107.5 flex-col bg-app-bg text-text-primary ${isFormFlow || boundedContent ? "h-dvh" : "min-h-screen"}`}>
        <AppHeader
          title={detailId ? detailName ?? currentPage.title : currentPage.title}
          actions={detailId && detailName ? (
            <Link to={`/workout-plans/${detailId}/edit`} state={{ returnTo: pathname }} aria-label="Modifica scheda" className={planIconClass}>
              <Pencil size={18} aria-hidden="true" />
            </Link>
          ) : undefined}
          backTo={isFormFlow ? undefined : currentPage.backTo}
          closeTo={closeTo}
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
        />

        <main ref={content} data-form-scroll={isFormFlow ? "" : undefined}
          className={`flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col ${isFormFlow || boundedContent ? "overflow-y-auto overscroll-contain" : ""}`}>
          <Outlet />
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
