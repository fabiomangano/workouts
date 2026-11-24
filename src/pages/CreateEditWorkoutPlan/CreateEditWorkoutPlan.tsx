import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { workoutPlanApi } from "../../apis/workout-plan";

import { planDurations } from "../../hooks/useWorkoutPlanCreation";
import type { PlanFormDraft, WorkoutPlanCreation } from "../../hooks/useWorkoutPlanCreation";

type Duration = PlanFormDraft["duration"];

export function CreateEditWorkoutPlan() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const creation = useOutletContext<WorkoutPlanCreation | undefined>();
  const [restoredDraft] = useState(creation?.plan);
  const [name, setName] = useState(restoredDraft?.name ?? "");
  const [defaultName, setDefaultName] = useState(restoredDraft?.defaultName ?? "Scheda 1");
  const [duration, setDuration] = useState<Duration>(restoredDraft ? restoredDraft.duration : 8);
  const [custom, setCustom] = useState(restoredDraft?.custom ?? "");
  const [isLoading, setIsLoading] = useState(!restoredDraft);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (restoredDraft) return;
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    setValidationError(null);
    async function load() {
      try {
        if (id) {
          const plan = await workoutPlanApi.getById(id);
          if (cancelled) return;
          if (!plan) throw new Error("Scheda non trovata.");
          setName(plan.name);
          setDefaultName(plan.name);
          const weeks = plan.durationWeeks;
          if (weeks === null || weeks === 4 || weeks === 6 || weeks === 8 || weeks === 12) {
            setDuration(weeks);
            setCustom("");
          } else {
            setDuration("custom");
            setCustom(String(weeks));
          }
        } else {
          const plans = await workoutPlanApi.getAll();
          if (cancelled) return;
          const names = new Set(plans.map((plan) => plan.name.trim().toLowerCase()));
          let next = plans.length + 1;
          while (names.has(`scheda ${next}`)) next++;
          const suggested = `Scheda ${next}`;
          setDefaultName(suggested);
          setName(suggested);
          setDuration(8);
          setCustom("");
        }
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Impossibile caricare la scheda.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [id, restoredDraft]);

  const formDisabled = isSaving || creation?.busy;
  const form = { name, defaultName, duration, custom };

  function updateForm(changes: Partial<PlanFormDraft>) {
    const next = { ...form, ...changes };
    setName(next.name);
    setDuration(next.duration);
    setCustom(next.custom);
    creation?.setPlan(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading || formDisabled || loadError) return;
    setValidationError(null);
    const durationWeeks = duration === "custom" ? Number(custom) : duration;
    if (durationWeeks !== null && (!Number.isSafeInteger(durationWeeks) || durationWeeks <= 0)) {
      setValidationError("Inserisci un numero intero positivo di settimane.");
      return;
    }
    if (creation && !creation.beginSave()) return;
    setIsSaving(true);
    let advanced = false;
    try {
      const input = { name: name.trim() || defaultName, durationWeeks };
      if (id) {
        await workoutPlanApi.update(id, input);
        navigate(`/workout-plans/${id}`, { replace: true });
      } else if (creation) {
        const plan = creation.planId
          ? await workoutPlanApi.update(creation.planId, input)
          : await workoutPlanApi.create(input);
        creation.setPlan(form);
        creation.continueWith(plan.id);
        advanced = true;
      }
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : "Impossibile salvare la scheda.");
    } finally {
      creation?.endSave();
      if (!advanced) setIsSaving(false);
    }
  }

  if (isLoading) return <p role="status" className="px-4 py-6 text-text-secondary">Caricamento scheda...</p>;
  if (loadError) return <p role="alert" className="px-4 py-6 text-danger">{loadError}</p>;

  const inputClassName = "block w-full min-w-0 rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none focus:border-primary";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex w-full min-w-0 flex-1 flex-col px-4 pb-[calc(112px+env(safe-area-inset-bottom))] text-text-primary">
      <div className="space-y-6">
        <div className="space-y-2">
          <label htmlFor="plan-name" className="block text-sm font-medium">Nome</label>
          <input id="plan-name" value={name} onChange={(event) => updateForm({ name: event.target.value })} placeholder={defaultName} autoComplete="off" disabled={formDisabled} className={inputClassName} />
        </div>
        <fieldset disabled={formDisabled} className="min-w-0 space-y-3">
          <legend className="text-sm font-medium">Durata</legend>
          <div className="grid grid-cols-3 gap-2">
            {planDurations.map((option) => (
              <label key={String(option)} className="relative min-w-0 cursor-pointer">
                <input type="radio" name="duration" checked={duration === option} onChange={() => updateForm({ duration: option })} className="peer sr-only" />
                <span className={`flex min-h-12 items-center justify-center rounded-control border px-1 text-center text-sm font-semibold transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary ${duration === option ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-primary"}`}>
                  {option === null ? "Illimitata" : option === "custom" ? "Altro" : `${option} sett.`}
                </span>
              </label>
            ))}
          </div>
          {duration === "custom" && (
            <div className="space-y-2">
              <label htmlFor="custom-duration" className="block text-sm font-medium">Numero di settimane</label>
              <input id="custom-duration" type="number" inputMode="numeric" min={1} step={1} value={custom} onChange={(event) => updateForm({ custom: event.target.value })} className={inputClassName} />
            </div>
          )}
          <p className="text-sm text-text-secondary">{duration === null ? "La scheda non avrà una scadenza." : "La durata decorre dal primo allenamento completato."}</p>
        </fieldset>
        {validationError && <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{validationError}</p>}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-107.5 bg-app-bg px-4 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="submit" disabled={formDisabled} className="flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 text-sm font-semibold text-app-bg disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          {isSaving ? "Salvataggio..." : id ? "Salva modifiche" : "Continua"}
        </button>
      </div>
    </form>
  );
}
