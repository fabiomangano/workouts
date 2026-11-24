import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useBlocker, useNavigate } from "react-router-dom";
import { workoutPlanApi } from "../apis/workout-plan";

export const newPlanPath = "/workout-plans/new";

export const planDurations = [4, 6, 8, 12, null, "custom"] as const;

export interface PlanFormDraft {
  name: string;
  defaultName: string;
  duration: (typeof planDurations)[number];
  custom: string;
}

export interface WorkoutFormDraft {
  name: string;
  weekdays: number[];
}

type CreationOrigin = "/" | "/workout-plans";

interface CreationDraft {
  origin: CreationOrigin;
  planId?: string;
  plan?: PlanFormDraft;
  workout?: WorkoutFormDraft;
}

export interface WorkoutPlanCreation {
  planId?: string;
  plan?: PlanFormDraft;
  workout?: WorkoutFormDraft;
  busy: boolean;
  setPlan: (plan: PlanFormDraft) => void;
  setWorkout: (workout: WorkoutFormDraft) => void;
  continueWith: (planId: string) => void;
  complete: (planId: string) => void;
  beginSave: () => boolean;
  endSave: () => void;
}

export function useWorkoutPlanCreation(pathname: string, returnTo: unknown) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<CreationDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [exitError, setExitError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const allowedNavigation = useRef(false);
  const changingStep = useRef(false);
  const handlingBlock = useRef(false);
  const confirmExit = useRef(true);

  const path = pathname.replace(/\/+$/, "");
  const firstStep = path === newPlanPath;
  const secondStep = Boolean(
    draft?.planId && path === `/workout-plans/${draft.planId}/workouts/new`,
  );
  const inFlow = firstStep || secondStep;

  if (firstStep && !draft) {
    setDraft({ origin: returnTo === "/" ? "/" : "/workout-plans" });
  } else if (!inFlow && draft) {
    setDraft(null);
    setExitError(null);
  }

  const plan = draft?.plan;
  const workout = draft?.workout;
  const hasChanges = Boolean(
    draft?.planId ||
      (plan && (plan.name !== plan.defaultName || plan.duration !== 8)) ||
      (workout && (workout.name !== "" || workout.weekdays.length > 0)),
  );

  const blocker = useBlocker(({ historyAction, nextLocation }) => {
    if (
      !inFlow || allowedNavigation.current ||
      !(busyRef.current || changingStep.current || hasChanges)
    ) {
      return false;
    }

    // The header X replaces the current entry with the original screen.
    confirmExit.current =
      historyAction !== "REPLACE" || nextLocation.pathname !== draft?.origin;
    return true;
  });

  useLayoutEffect(() => {
    changingStep.current = false;
  }, [pathname]);

  function beginSave() {
    if (busyRef.current || changingStep.current) return false;
    busyRef.current = true;
    setBusy(true);
    setExitError(null);
    return true;
  }

  function endSave() {
    busyRef.current = false;
    setBusy(false);
  }

  useEffect(() => {
    if (blocker.state !== "blocked") {
      handlingBlock.current = false;
      return;
    }
    if (handlingBlock.current) return;
    handlingBlock.current = true;

    if (
      busyRef.current || changingStep.current ||
      (confirmExit.current &&
        !window.confirm("Abbandonare la creazione della scheda? I dati inseriti verranno eliminati."))
    ) {
      blocker.reset();
      return;
    }

    const createdPlanId = draft?.planId;
    if (!createdPlanId) {
      blocker.proceed();
      return;
    }

    busyRef.current = true;
    async function discardPlan(planId: string) {
      setBusy(true);
      setExitError(null);
      try {
        await workoutPlanApi.remove(planId);
        blocker.proceed?.();
      } catch (error) {
        setExitError(
          error instanceof Error
            ? error.message
            : "Impossibile eliminare la scheda. Riprova.",
        );
        blocker.reset?.();
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    }
    void discardPlan(createdPlanId);
  }, [blocker, draft?.planId]);

  function goTo(path: string) {
    // The current form can stay mounted while the next lazy route loads.
    changingStep.current = true;
    allowedNavigation.current = true;
    try {
      void navigate(path, { replace: true });
    } finally {
      allowedNavigation.current = false;
    }
  }

  const creation: WorkoutPlanCreation | undefined = inFlow && draft ? {
    planId: draft.planId,
    plan,
    workout,
    busy,
    setPlan: (value) => setDraft((current) => current && { ...current, plan: value }),
    setWorkout: (value) => setDraft((current) => current && { ...current, workout: value }),
    continueWith: (planId) => {
      setDraft((current) => current && { ...current, planId });
      goTo(`/workout-plans/${planId}/workouts/new`);
    },
    complete: (planId) => goTo(`/workout-plans/${planId}`),
    beginSave,
    endSave,
  } : undefined;

  return {
    creation,
    closeTo: inFlow ? draft?.origin : undefined,
    backToPreviousStep: secondStep ? () => {
      if (!busyRef.current && !changingStep.current) goTo(newPlanPath);
    } : undefined,
    exitError: inFlow ? exitError : null,
  };
}
