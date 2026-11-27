
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { workoutApi } from "../../apis/workout";

const WEEKDAYS = [
  { value: 1, label: "L", name: "Lunedì" },
  { value: 2, label: "M", name: "Martedì" },
  { value: 3, label: "M", name: "Mercoledì" },
  { value: 4, label: "G", name: "Giovedì" },
  { value: 5, label: "V", name: "Venerdì" },
  { value: 6, label: "S", name: "Sabato" },
  { value: 7, label: "D", name: "Domenica" },
] as const;

export function CreateEditWorkout() {
  const { planId, workoutId } = useParams<{
    planId: string;
    workoutId: string;
  }>();

  const navigate = useNavigate();
  const { state } = useLocation();
  const isEditing = Boolean(workoutId);

  const [name, setName] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]);

  const [load, setLoad] = useState<{
    key: string;
    defaultName: string;
    assignedDays: number[];
    error?: string;
  }>();
  const [isSaving, setIsSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const loadKey = JSON.stringify([planId, workoutId]);
  const isLoading = load?.key !== loadKey;
  const loadError = load?.error;

  useEffect(() => {
    let cancelled = false;

    async function loadForm() {
      try {
        if (!planId) throw new Error("Scheda non valida.");

        if (workoutId) {
          const workout = await workoutApi.getById(workoutId);
          if (cancelled) return;
          if (!workout || workout.planId !== planId) {
            throw new Error("Allenamento non trovato.");
          }
          setName(workout.name);
          setWeekdays(workout.weekdays);
          setLoad({ key: loadKey, defaultName: workout.name, assignedDays: [] });
        } else {
          const workouts = await workoutApi.getByPlanId(planId);
          if (cancelled) return;
          const defaultName = workoutApi.suggestName(workouts);
          setName(defaultName);
          setWeekdays([]);
          setLoad({
            key: loadKey,
            defaultName,
            assignedDays: workouts.flatMap((workout) => workout.weekdays),
          });
        }
      } catch (error) {
        if (!cancelled) {
          setLoad({
            key: loadKey,
            defaultName: "",
            assignedDays: [],
            error: error instanceof Error ? error.message : "Impossibile caricare l'allenamento.",
          });
        }
      }
    }

    void loadForm();
    return () => { cancelled = true; };
  }, [loadKey, planId, workoutId]);

  const formDisabled = isSaving;

  function changeName(value: string) {
    setName(value);
  }

  function toggleWeekday(day: number) {
    const next = weekdays.includes(day)
      ? weekdays.filter((value) => value !== day)
      : [...weekdays, day].sort((a, b) => a - b);
    setWeekdays(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isLoading || formDisabled || loadError) return;

    setValidationError(null);

    if (!planId) {
      setValidationError("Scheda non valida.");
      return;
    }

    if (!load) return;
    const trimmedName = name.trim() || load.defaultName;

    setIsSaving(true);

    try {
      if (workoutId) {
        await workoutApi.update(workoutId, {
          name: trimmedName,
          weekdays,
        });
      } else {
        await workoutApi.create({
          planId,
          name: trimmedName,
          weekdays,
        }, { useSuggestedName: trimmedName === load.defaultName });
      }

      const configurationPath = `/workout-plans/${planId}/workouts/${workoutId}/configure`;
      const returnTo = state?.returnTo;
      if (workoutId && (returnTo === configurationPath || returnTo === `${configurationPath}?da=home`)) {
        navigate(returnTo, { replace: true });
      } else {
        navigate(`/workout-plans/${planId}`);
      }
    } catch (error) {
      setValidationError(
        error instanceof Error
          ? error.message
          : "Impossibile salvare l'allenamento.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <p role="status" className="px-4 py-6 text-text-secondary">
        Caricamento allenamento...
      </p>
    );
  }

  if (loadError) {
    return (
      <p role="alert" className="px-4 py-6 text-danger">
        {loadError}
      </p>
    );
  }

  return (
    <form data-form-footer-space onSubmit={handleSubmit} noValidate className="flex w-full min-w-0 flex-1 flex-col px-4 pb-[calc(112px+env(safe-area-inset-bottom))] text-text-primary">
      <div className="space-y-6">
        <div className="space-y-2">
          <label
            htmlFor="workout-name"
            className="block text-sm font-medium text-text-primary"
          >
            Nome allenamento
          </label>

          <input
            id="workout-name"
            type="text"
            value={name}
            onChange={(event) => changeName(event.target.value)}
            placeholder={load?.defaultName}
            autoComplete="off"
            disabled={formDisabled}
            className="block w-full min-w-0 rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none focus:border-primary"
          />
        </div>

        <fieldset className="min-w-0 space-y-3">
          <legend className="text-sm font-medium text-text-primary">
            Giorni della settimana
          </legend>

          <div className="grid grid-cols-7 gap-2">
            {WEEKDAYS.map((day) => {
              const selected = weekdays.includes(day.value);
              const assigned = !selected && load?.assignedDays.includes(day.value);

              return (
                <button
                  key={day.value}
                  type="button"
                  aria-label={day.name}
                  aria-pressed={selected}
                  disabled={formDisabled || assigned}
                  title={assigned ? `${day.name} già assegnato` : day.name}
                  onClick={() => toggleWeekday(day.value)}
                  className={[
                    "flex aspect-square min-w-0 items-center justify-center rounded-control border text-sm font-semibold transition-colors disabled:opacity-50",
                    selected
                      ? "border-primary bg-primary text-app-bg"
                      : "border-border-subtle bg-surface text-text-secondary hover:border-primary",
                  ].join(" ")}
                >
                  {day.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs leading-relaxed text-text-secondary">
            Seleziona i giorni in cui svolgerai questo allenamento.
          </p>
        </fieldset>

        {validationError && (
          <p
            role="alert"
            className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {validationError}
          </p>
        )}

      </div>

      <div data-form-footer className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-107.5 bg-app-bg px-4 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button
          type="submit"
          disabled={formDisabled}
          className="flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 text-sm font-semibold text-app-bg disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {isSaving
            ? "Salvataggio..."
            : isEditing
              ? "Salva modifiche"
              : "Salva allenamento"}
        </button>
      </div>
    </form>
  );
}
