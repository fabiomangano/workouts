import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { workoutPlanApi } from "../../apis/workout-plan";

import type { Duration, WorkoutPlanGoal } from "../../constants/workout-plan";
import { WorkoutPlanDurationField, WorkoutPlanGoalField } from "../../components/shared/WorkoutPlanFields";
import { planFieldClass, planPrimaryClass } from "../../components/shared/workout-plan-styles";

export function CreateEditWorkoutPlan() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [defaultName, setDefaultName] = useState("");
  const [goal, setGoal] = useState<WorkoutPlanGoal | null>(null);
  const [duration, setDuration] = useState<Duration>(8);
  const [custom, setCustom] = useState("");
  const [loadedId, setLoadedId] = useState<string>();
  const isLoading = id !== loadedId;
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const plan = id ? await workoutPlanApi.getById(id) : undefined;
        if (cancelled) return;
        if (!plan) throw new Error("Scheda non trovata.");
        setLoadError(null);
        setValidationError(null);
        setName(plan.name);
        setGoal(plan.goal ?? null);
        setDefaultName(plan.name);
        const weeks = plan.durationWeeks;
        if (weeks == null || weeks === 4 || weeks === 6 || weeks === 8 || weeks === 12) {
          setDuration(weeks ?? null);
          setCustom("");
        } else {
          setDuration("custom");
          setCustom(String(weeks));
        }
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Impossibile caricare la scheda.");
      } finally {
        if (!cancelled) setLoadedId(id);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [id]);

  const formDisabled = isSaving;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id || isLoading || formDisabled || loadError) return;
    setValidationError(null);
    const durationWeeks = duration === "custom" ? Number(custom) : duration;
    if (durationWeeks !== null && (!Number.isSafeInteger(durationWeeks) || durationWeeks <= 0)) {
      setValidationError("Inserisci un numero intero positivo di settimane.");
      return;
    }
    setIsSaving(true);
    try {
      const input = { name: name.trim() || defaultName, durationWeeks, goal };
      await workoutPlanApi.update(id, input);
      navigate(`/workout-plans/${id}`, { replace: true });
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : "Impossibile salvare la scheda.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) return <p role="status" className="px-4 py-6 text-text-secondary">Caricamento scheda...</p>;
  if (loadError) return <p role="alert" className="px-4 py-6 text-danger">{loadError}</p>;

  return (
    <form data-form-footer-space onSubmit={handleSubmit} noValidate className="flex w-full min-w-0 flex-1 flex-col px-4 pb-[calc(112px+env(safe-area-inset-bottom))] text-text-primary">
      <div className="space-y-6">
        <div className="space-y-2">
          <label htmlFor="plan-name" className="block text-sm font-medium">Nome</label>
          <input id="plan-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={defaultName} autoComplete="off" disabled={formDisabled} className={planFieldClass} />
        </div>
        <fieldset disabled={formDisabled} className="min-w-0 space-y-6">
          <WorkoutPlanGoalField value={goal} onChange={setGoal} />
          <WorkoutPlanDurationField value={duration} custom={custom} onChange={setDuration} onCustom={setCustom} />
        </fieldset>
        {validationError && <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{validationError}</p>}
      </div>
      <div data-form-footer className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-107.5 bg-app-bg px-4 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="submit" disabled={formDisabled} className={planPrimaryClass}>
          {isSaving ? "Salvataggio..." : "Salva modifiche"}
        </button>
      </div>
    </form>
  );
}
