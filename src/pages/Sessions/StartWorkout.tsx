import { useEffect, useRef, useState } from "react";
import { Dumbbell, ListChecks, Play, Plus, RotateCcw, X } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CatalogCard } from "../../components/shared/CatalogCard";
import { EmptyState } from "../../components/shared/EmptyState";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutApi } from "../../apis/workout";
import { workoutSessionApi, type ScheduledOccurrence } from "../../apis/workout-session";
import type { Workout, WorkoutPlan, WorkoutSession } from "../../db";
import { daysLabel as formatWeekdays } from "../../constants/workout-plan";
import { getDateKey } from "./session-dates";

const OCCURRENCE_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function parseScheduledDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}


export function StartWorkout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const freeSessionOnly = searchParams.get("tipo") === "libera";
  const [data, setData] = useState<{ plan?: WorkoutPlan; workouts: Workout[]; activeSession?: WorkoutSession }>({ workouts: [] });
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [occurrences, setOccurrences] = useState<ScheduledOccurrence[]>([]);
  const [occurrencesLoading, setOccurrencesLoading] = useState(false);
  const [selectedOccurrence, setSelectedOccurrence] = useState("");
  const occurrenceRequestId = useRef(0);

  useEffect(() => {
    let disposed = false;
    async function load() {
      try {
        const [plan, activeSession] = await Promise.all([workoutPlanApi.getActive(), workoutSessionApi.getInProgress()]);
        let workouts: Workout[] = [];
        if (plan && !activeSession) {
          workouts = await workoutApi.getByPlanId(plan.id);
          if (freeSessionOnly) {
            const configurations = await Promise.all(workouts.map(({ id }) => exerciseConfigurationApi.getRecordsForWorkout(id)));
            workouts = workouts.filter((_, index) => configurations[index].length > 0);
          }
        }
        if (!disposed) setData({ plan, activeSession, workouts });
      } catch (reason) {
        if (!disposed) setError(reason instanceof Error ? reason.message : "Impossibile caricare gli allenamenti.");
      } finally {
        if (!disposed) setLoading(false);
      }
    }
    void load();
    return () => { disposed = true; occurrenceRequestId.current += 1; };
  }, [freeSessionOnly]);

  async function handleChooseWorkout(workoutId: string) {
    if (startingId !== null || data.activeSession) return;

    if (selectedWorkoutId === workoutId) {
      occurrenceRequestId.current += 1;
      setSelectedWorkoutId(null);
      return;
    }

    const requestId = ++occurrenceRequestId.current;
    setSelectedWorkoutId(workoutId);
    setSelectedOccurrence("");
    setOccurrences([]);
    setOccurrencesLoading(true);
    setError(null);

    try {
      const today = getDateKey(new Date());
      const result = await workoutSessionApi.getScheduledOccurrences(workoutId, today);

      if (requestId === occurrenceRequestId.current) {
        setOccurrences(result);
      }
    } catch (err) {
      if (requestId === occurrenceRequestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Impossibile caricare le date programmate.",
        );
        setSelectedWorkoutId(null);
      }
    } finally {
      if (requestId === occurrenceRequestId.current) {
        setOccurrencesLoading(false);
      }
    }
  }

  async function handleStart(workoutId: string, scheduledDate?: string) {
    if (startingId !== null || data.activeSession) return;

    setStartingId(workoutId);
    setError(null);

    try {
      const activeSession = await workoutSessionApi.getInProgress();

      if (activeSession) {
        setData((current) => ({ ...current, activeSession }));
        setSelectedWorkoutId(null);
        return;
      }

      const session = await workoutSessionApi.start({
        workoutId,
        requireActivePlan: true,
        scheduledDate,
      });

      navigate(`/sessions/${session.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossibile avviare la sessione.",
      );
    } finally {
      setStartingId(null);
    }
  }

  if (loading) return <p role="status" className="px-4 py-6 text-sm text-text-secondary">Caricamento…</p>;
  if (error && !data.plan && !data.activeSession) return <p role="alert" className="px-4 py-6 text-sm text-danger">{error}</p>;
  if (!data.activeSession && (!data.plan || data.workouts.length === 0)) {
    return <EmptyState icon={<ListChecks aria-hidden="true" />} title={data.plan ? "Nessun allenamento disponibile" : "Nessuna scheda attiva"}
      description={data.plan ? "Aggiungi un allenamento con esercizi alla scheda attiva per iniziare." : "Attiva o crea una scheda per allenarti."}
      action={data.plan
        ? { label: "Apri la scheda", icon: <Plus size={16} aria-hidden="true" />, to: `/workout-plans/${data.plan.id}` }
        : { label: "Vai alle schede", icon: <ListChecks size={16} aria-hidden="true" />, to: "/workout-plans" }} />;
  }

  return (
    <section className="space-y-3 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {data.activeSession ? (
        <CatalogCard to={`/sessions/${data.activeSession.id}`} icon={<RotateCcw size={18} aria-hidden="true" />}
          title={data.activeSession.workoutName} subtitle="Riprendi la sessione in corso" />
      ) : (
          <div className="space-y-3">
            {freeSessionOnly && <h2 className="text-lg font-semibold">Sessione libera</h2>}
            {data.workouts.map((workout) => {
              const isSelected = !freeSessionOnly && selectedWorkoutId === workout.id;
              const today = getDateKey(new Date());

              return (
                <div key={workout.id} className="space-y-2">
                  <div className="flex items-center gap-3 rounded-card border border-border-subtle bg-surface p-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary/10 text-primary">
                      <Dumbbell size={21} aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-text-primary">
                        {workout.name}
                      </h3>
                      <p className="mt-1 text-xs text-text-secondary">
                        {formatWeekdays(workout.weekdays) || "Senza giorni programmati"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void (freeSessionOnly ? handleStart(workout.id) : handleChooseWorkout(workout.id))}
                      disabled={startingId !== null || Boolean(data.activeSession)}
                      aria-label={`${freeSessionOnly ? "Avvia sessione libera per" : isSelected ? "Chiudi scelta" : "Scegli sessione per"} ${workout.name}`}
                      aria-expanded={freeSessionOnly ? undefined : isSelected}
                      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-app-bg transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {isSelected ? (
                        <X size={20} aria-hidden="true" />
                      ) : (
                        <Play size={19} fill="currentColor" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {isSelected && (
                    <div className="rounded-card border border-primary/30 bg-surface p-4">
                      <h4 className="text-base font-semibold text-text-primary">
                        Come vuoi registrare la sessione?
                      </h4>
                      <p className="mt-1 text-xs text-text-secondary">
                        Puoi associarla a un giorno programmato di questa settimana.
                      </p>

                      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Tipo di sessione">
                        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-border-subtle p-3 text-sm text-text-primary">
                          <input
                            type="radio"
                            name={`occurrence-${workout.id}`}
                            checked={selectedOccurrence === ""}
                            onChange={() => setSelectedOccurrence("")}
                            className="accent-primary"
                          />
                          <span>
                            <span className="block font-semibold">Sessione libera</span>
                            <span className="block text-xs text-text-secondary">
                              Senza associazione alla programmazione
                            </span>
                          </span>
                        </label>

                        {occurrencesLoading ? (
                          <p className="py-2 text-sm text-text-secondary">
                            Caricamento date programmate...
                          </p>
                        ) : (
                          occurrences.map((occurrence) => {
                            const date = parseScheduledDate(occurrence.scheduledDate);
                            const kind =
                              occurrence.scheduledDate < today
                                ? "Recupero"
                                : occurrence.scheduledDate > today
                                  ? "Anticipo"
                                  : "Allenamento di oggi";
                            const assigned = occurrence.status === "assigned";

                            return (
                              <label
                                key={occurrence.scheduledDate}
                                className={`flex min-h-12 items-center gap-3 rounded-control border border-border-subtle p-3 text-sm ${assigned ? "cursor-not-allowed opacity-50" : "cursor-pointer text-text-primary"}`}
                              >
                                <input
                                  type="radio"
                                  name={`occurrence-${workout.id}`}
                                  value={occurrence.scheduledDate}
                                  checked={selectedOccurrence === occurrence.scheduledDate}
                                  disabled={assigned}
                                  onChange={() => setSelectedOccurrence(occurrence.scheduledDate)}
                                  className="accent-primary"
                                />
                                <span className="flex-1">
                                  <span className="block font-semibold">{kind}</span>
                                  <span className="block text-xs capitalize text-text-secondary">
                                    {OCCURRENCE_FORMATTER.format(date)}
                                  </span>
                                </span>
                                {assigned && (
                                  <span className="text-xs text-text-secondary">Già assegnato</span>
                                )}
                              </label>
                            );
                          })
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleStart(workout.id, selectedOccurrence || undefined)}
                        disabled={startingId !== null || occurrencesLoading || Boolean(data.activeSession)}
                        className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-primary px-4 font-semibold text-app-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <Play size={18} fill="currentColor" aria-hidden="true" />
                        {startingId === workout.id ? "Avvio..." : "Inizia allenamento"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
      )}
    </section>
  );
}
