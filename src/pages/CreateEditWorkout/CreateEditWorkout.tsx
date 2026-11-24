
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";

import { workoutApi } from "../../apis/workout";
import type { WorkoutPlanCreation } from "../../hooks/useWorkoutPlanCreation";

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
  const isEditing = Boolean(workoutId);

  const creation = useOutletContext<WorkoutPlanCreation | undefined>();
  const [name, setName] = useState(creation?.workout?.name ?? "");
  const [weekdays, setWeekdays] = useState<number[]>(creation?.workout?.weekdays ?? []);

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!workoutId) return;

    let cancelled = false;

    setIsLoading(true);
    setLoadError(null);

    workoutApi
      .getById(workoutId)
      .then((workout) => {
        if (cancelled) return;

        if (!workout || workout.planId !== planId) {
          setLoadError("Allenamento non trovato.");
          return;
        }

        setName(workout.name);
        setWeekdays(workout.weekdays);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Impossibile caricare l'allenamento.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [planId, workoutId]);

  const formDisabled = isSaving || creation?.busy;

  function changeName(value: string) {
    setName(value);
    creation?.setWorkout({ name: value, weekdays });
  }

  function toggleWeekday(day: number) {
    const next = weekdays.includes(day)
      ? weekdays.filter((value) => value !== day)
      : [...weekdays, day].sort((a, b) => a - b);
    setWeekdays(next);
    creation?.setWorkout({ name, weekdays: next });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isLoading || formDisabled || loadError) return;

    setValidationError(null);

    if (!planId) {
      setValidationError("Scheda non valida.");
      return;
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      setValidationError("Inserisci il nome dell'allenamento.");
      return;
    }

    if (creation && !creation.beginSave()) return;
    setIsSaving(true);
    let completed = false;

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
        });
      }

      if (creation) {
        creation.complete(planId);
        completed = true;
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
      creation?.endSave();
      if (!completed) setIsSaving(false);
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
    <div className="mx-auto box-border w-full min-w-0 max-w-full px-4 pb-44 text-text-primary">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full min-w-0 space-y-8"
      >
        <div className="space-y-2">
          <label
            htmlFor="workout-name"
            className="block text-sm font-medium text-text-primary"
          >
            Nome allenamento
            <span className="ml-1 text-primary">*</span>
          </label>

          <input
            id="workout-name"
            type="text"
            value={name}
            onChange={(event) => changeName(event.target.value)}
            placeholder="Es. Full Body A"
            autoComplete="off"
            required
            disabled={creation ? formDisabled : undefined}
            className="block box-border w-full min-w-0 max-w-full rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary"
          />
        </div>

        <fieldset className="min-w-0 space-y-3">
          <legend className="text-sm font-medium text-text-primary">
            Giorni della settimana
          </legend>

          <div className="grid grid-cols-7 gap-2">
            {WEEKDAYS.map((day) => {
              const selected = weekdays.includes(day.value);

              return (
                <button
                  key={day.value}
                  type="button"
                  aria-label={day.name}
                  aria-pressed={selected}
                  disabled={creation ? formDisabled : undefined}
                  title={day.name}
                  onClick={() => toggleWeekday(day.value)}
                  className={[
                    "flex aspect-square min-w-0 items-center justify-center rounded-control border text-sm font-semibold transition-colors",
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
            Seleziona i giorni in cui prevedi di svolgere questo
            allenamento. Puoi modificarli successivamente.
          </p>
        </fieldset>

        <div className="rounded-card border border-border-subtle bg-surface px-4 py-4">
          <p className="text-sm font-semibold text-text-primary">
            Esercizi
          </p>

          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Dopo aver salvato l'allenamento potrai aggiungere gli
            esercizi e configurare serie, ripetizioni, carichi e
            recuperi.
          </p>
        </div>

        {validationError && (
          <p
            role="alert"
            className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {validationError}
          </p>
        )}

        <button
          type="submit"
          disabled={formDisabled}
          className="flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 text-sm font-semibold text-app-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {isSaving
            ? "Salvataggio..."
            : isEditing
              ? "Salva modifiche"
              : "Salva allenamento"}
        </button>
      </form>
    </div>
  );
}
