
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import type {
  Workout,
  WorkoutPlan,
  WorkoutSession,
} from "../../db";
import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutApi } from "../../apis/workout";
import { workoutSessionApi } from "../../apis/workout-session";
import type { ScheduledOccurrence } from "../../apis/workout-session";

interface SessionsData {
  plan?: WorkoutPlan;
  workouts: Workout[];
  activeSession?: WorkoutSession;
  completedSessions: WorkoutSession[];
}

const WEEKDAYS = [
  "Lun",
  "Mar",
  "Mer",
  "Gio",
  "Ven",
  "Sab",
  "Dom",
];

const MONTH_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  month: "long",
  year: "numeric",
});

const DAY_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const TIME_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  hour: "2-digit",
  minute: "2-digit",
});

const OCCURRENCE_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function parseScheduledDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}


function formatWeekdays(weekdays: number[]): string {
  if (weekdays.length === 0) {
    return "Nessun giorno programmato";
  }

  return [...weekdays]
    .sort((a, b) => a - b)
    .map((day) => WEEKDAYS[day - 1])
    .filter(Boolean)
    .join(" · ");
}

function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

type WeeklyOccurrence = ScheduledOccurrence & { workout: Workout };

function getWeekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function getWeekEnd(start: Date): Date {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return end;
}

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  day: "numeric",
  month: "short",
});

function getSessionDateKey(session: WorkoutSession): string {
  return getDateKey(new Date(session.startedAt));
}

function getCalendarDays(month: Date): Array<number | null> {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(
    year,
    monthIndex + 1,
    0,
  ).getDate();

  // Convert Sunday=0 to ISO weekday Monday=0.
  const offset = (firstDay.getDay() + 6) % 7;

  const days: Array<number | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => index + 1,
    ),
  ];

  // Complete the final calendar row.
  while (days.length % 7 !== 0) {
    days.push(null);
  }

  return days;
}

export function Sessions() {
  const navigate = useNavigate();

  const [data, setData] = useState<SessionsData>({
    workouts: [],
    completedSessions: [],
  });

  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [occurrences, setOccurrences] = useState<ScheduledOccurrence[]>([]);
  const [occurrencesLoading, setOccurrencesLoading] = useState(false);
  const [selectedOccurrence, setSelectedOccurrence] = useState<string>("");
  const occurrenceRequestId = useRef(0);


  const [selectedDate, setSelectedDate] = useState(
    () => new Date(),
  );

  const [visibleMonth, setVisibleMonth] = useState(
    () => {
      const today = new Date();

      return new Date(
        today.getFullYear(),
        today.getMonth(),
        1,
      );
    },
  );

  useEffect(() => {
    let cancelled = false;

    async function loadSessions() {
      try {
        const [plan, activeSession, allSessions] =
          await Promise.all([
            workoutPlanApi.getActive(),
            workoutSessionApi.getInProgress(),
            workoutSessionApi.getAll(),
          ]);

        const workouts = plan
          ? await workoutApi.getByPlanId(plan.id)
          : [];

        if (!cancelled) {
          setData({
            plan,
            workouts: [...workouts].sort(
              (a, b) => a.order - b.order,
            ),
            activeSession,
            completedSessions: allSessions
              .filter(
                (session) =>
                  session.status === "completed",
              )
              .sort(
                (a, b) =>
                  new Date(b.startedAt).getTime() -
                  new Date(a.startedAt).getTime(),
              ),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Impossibile caricare le sessioni.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSessions();

    return () => {
      cancelled = true;
    };
  }, []);

  const [weeklyOccurrences, setWeeklyOccurrences] = useState<WeeklyOccurrence[]>([]);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [weeklyError, setWeeklyError] = useState<string | null>(null);

  const weekStart = useMemo(() => getWeekStart(selectedDate), [selectedDate]);
  const weekStartKey = getDateKey(weekStart);
  const weekEnd = useMemo(() => getWeekEnd(weekStart), [weekStart]);

  useEffect(() => {
    let cancelled = false;

    async function loadWeek() {
      if (!data.plan || data.workouts.length === 0) {
        setWeeklyOccurrences([]);
        setWeeklyLoading(false);
        setWeeklyError(null);
        return;
      }

      setWeeklyLoading(true);
      setWeeklyError(null);

      try {
        const results = await Promise.all(
          data.workouts.map(async (workout) => {
            const occurrences = await workoutSessionApi.getScheduledOccurrences(
              workout.id,
              weekStartKey,
            );
            return occurrences.map((occurrence) => ({ ...occurrence, workout }));
          }),
        );

        if (!cancelled) {
          setWeeklyOccurrences(
            results.flat().sort((a, b) =>
              a.scheduledDate.localeCompare(b.scheduledDate) ||
              a.workout.order - b.workout.order,
            ),
          );
        }
      } catch (err) {
        if (!cancelled) {
          setWeeklyOccurrences([]);
          setWeeklyError(
            err instanceof Error ? err.message : "Impossibile caricare la settimana.",
          );
        }
      } finally {
        if (!cancelled) setWeeklyLoading(false);
      }
    }

    void loadWeek();
    return () => { cancelled = true; };
  }, [data.plan, data.workouts, weekStartKey]);

  const calendarDays = useMemo(
    () => getCalendarDays(visibleMonth),
    [visibleMonth],
  );

  const sessionsByDate = useMemo(() => {
    const result = new Map<string, WorkoutSession[]>();

    for (const session of data.completedSessions) {
      const dateKey = getSessionDateKey(session);
      const existing = result.get(dateKey) ?? [];

      existing.push(session);
      result.set(dateKey, existing);
    }

    return result;
  }, [data.completedSessions]);

  const selectedDateKey = getDateKey(selectedDate);

  const selectedSessions =
    sessionsByDate.get(selectedDateKey) ?? [];

  const todayKey = getDateKey(new Date());

  function changeMonth(offset: number) {
    const nextMonth = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth() + offset,
      1,
    );

    setVisibleMonth(nextMonth);
    setSelectedDate(nextMonth);
  }

  function selectDay(day: number) {
    setSelectedDate(
      new Date(
        visibleMonth.getFullYear(),
        visibleMonth.getMonth(),
        day,
      ),
    );
  }

  function goToToday() {
    const today = new Date();

    setSelectedDate(today);
    setVisibleMonth(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1,
      ),
    );
  }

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
      const result = await workoutSessionApi.getScheduledOccurrences(
        workoutId,
        getDateKey(new Date()),
      );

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

  async function handleStart(workoutId: string) {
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
        ...(selectedOccurrence
          ? { scheduledDate: selectedOccurrence }
          : {}),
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

  function handleResume() {
    if (!data.activeSession) return;

    navigate(`/sessions/${data.activeSession.id}`);
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-text-secondary">
          Caricamento...
        </p>
      </div>
    );
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-6 pb-32">
      <div className="mb-7">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-primary">
          Allenamento
        </p>

        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          Sessioni
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          Consulta lo storico e scegli liberamente quando
          allenarti.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-control border border-danger p-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {data.activeSession && (
        <div className="mb-6 rounded-card border border-primary/30 bg-surface p-4">
          <div className="mb-3 flex items-center gap-2">
            <RotateCcw
              size={17}
              className="text-primary"
              aria-hidden="true"
            />

            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Sessione in corso
            </p>
          </div>

          <h2 className="text-lg font-semibold text-text-primary">
            {data.activeSession.workoutName}
          </h2>

          <p className="mt-1 text-sm text-text-secondary">
            Hai già un allenamento iniziato.
          </p>

          <button
            type="button"
            onClick={handleResume}
            className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-primary px-4 font-semibold text-app-bg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <RotateCcw size={18} aria-hidden="true" />
            Riprendi allenamento
          </button>
        </div>
      )}

      {/* Calendar */}
      <div className="rounded-card border border-border-subtle bg-surface p-4">
        <div className="mb-5 flex items-center justify-between gap-2">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <CalendarDays
                size={17}
                className="text-primary"
                aria-hidden="true"
              />

              <span className="text-xs font-medium uppercase tracking-wider text-text-secondary">
                Storico
              </span>
            </div>

            <h2 className="text-lg font-semibold capitalize text-text-primary">
              {MONTH_FORMATTER.format(visibleMonth)}
            </h2>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Mese precedente"
              className="flex size-10 items-center justify-center rounded-control text-text-primary transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ChevronLeft size={21} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Mese successivo"
              className="flex size-10 items-center justify-center rounded-control text-text-primary transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ChevronRight size={21} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((day, index) => (
            <div
              key={`${day}-${index}`}
              className="flex h-8 items-center justify-center text-[11px] font-medium text-text-secondary"
            >
              {day}
            </div>
          ))}

          {calendarDays.map((day, index) => {
            if (day === null) {
              return (
                <div
                  key={`empty-${index}`}
                  aria-hidden="true"
                  className="h-12"
                />
              );
            }

            const date = new Date(
              visibleMonth.getFullYear(),
              visibleMonth.getMonth(),
              day,
            );

            const dateKey = getDateKey(date);
            const isSelected = dateKey === selectedDateKey;
            const isToday = dateKey === todayKey;
            const hasSessions = sessionsByDate.has(dateKey);

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => selectDay(day)}
                aria-label={`${DAY_FORMATTER.format(date)}${hasSessions
                  ? ", allenamenti completati"
                  : ""
                  }`}
                aria-pressed={isSelected}
                className={[
                  "flex h-12 min-w-0 flex-col",
                  "items-center justify-center gap-1",
                  "rounded-control transition-colors",
                  "focus-visible:outline-2",
                  "focus-visible:outline-primary",
                  isSelected
                    ? "bg-primary/15 text-primary"
                    : "text-text-primary hover:bg-surface-elevated",
                  isToday && !isSelected
                    ? "ring-1 ring-inset ring-primary/50"
                    : "",
                ].join(" ")}
              >
                <span
                  className={`text-sm ${isSelected || isToday
                    ? "font-bold"
                    : "font-medium"
                    }`}
                >
                  {day}
                </span>

                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${hasSessions
                    ? "bg-primary"
                    : "bg-transparent"
                    }`}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span className="size-1.5 rounded-full bg-primary" />
            Sessione completata
          </div>

          <button
            type="button"
            onClick={goToToday}
            className="min-h-9 px-2 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            Oggi
          </button>
        </div>
      </div>

      {/* Selected day */}
      <div className="mt-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold capitalize text-text-primary">
            {DAY_FORMATTER.format(selectedDate)}
          </h2>

          <span className="text-xs text-text-secondary">
            {selectedSessions.length}{" "}
            {selectedSessions.length === 1
              ? "sessione"
              : "sessioni"}
          </span>
        </div>

        {selectedSessions.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-surface/50 p-5">
            <p className="text-sm text-text-secondary">
              Nessuna sessione completata in questo giorno.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedSessions.map((session) => (
              <Link
                key={session.id}
                to={`/sessions/${session.id}/summary`}
                className="flex min-h-18 items-center gap-3 rounded-card border border-border-subtle bg-surface p-4 transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary/10 text-primary">
                  <Check size={21} aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-text-primary">
                    {session.workoutName}
                  </h3>

                  <p className="mt-1 text-xs text-text-secondary">
                    Iniziata alle{" "}
                    {TIME_FORMATTER.format(
                      new Date(session.startedAt),
                    )}
                  </p>
                </div>

                <ChevronRight
                  size={19}
                  className="shrink-0 text-text-secondary"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Programmazione della settimana selezionata */}
      {data.plan && data.workouts.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-text-primary">
                Settimana programmata
              </h2>
              <p className="mt-1 text-xs text-text-secondary">
                {SHORT_DATE_FORMATTER.format(weekStart)} – {SHORT_DATE_FORMATTER.format(weekEnd)}
              </p>
            </div>
            <span className="text-xs text-text-secondary">
              {weeklyOccurrences.filter((item) => {
                const session = data.completedSessions.find(
                  (completed) => completed.id === item.sessionId,
                );
                return Boolean(session);
              }).length}/{weeklyOccurrences.length} completati
            </span>
          </div>

          {weeklyLoading ? (
            <p className="rounded-card border border-border-subtle bg-surface p-4 text-sm text-text-secondary">
              Caricamento programmazione...
            </p>
          ) : weeklyError ? (
            <p role="alert" className="rounded-card border border-danger p-4 text-sm text-danger">
              {weeklyError}
            </p>
          ) : weeklyOccurrences.length === 0 ? (
            <p className="rounded-card border border-border-subtle bg-surface p-4 text-sm text-text-secondary">
              Nessun allenamento programmato in questa settimana.
            </p>
          ) : (
            <div className="space-y-2">
              {weeklyOccurrences.map((item) => {
                const completed = data.completedSessions.find(
                  (session) => session.id === item.sessionId,
                );
                const inProgress = data.activeSession?.id === item.sessionId;
                const isPast = item.scheduledDate < todayKey;
                const isToday = item.scheduledDate === todayKey;
                const actualDate = completed ? getSessionDateKey(completed) : null;
                const stateLabel = completed
                  ? actualDate && actualDate < item.scheduledDate
                    ? "Anticipato"
                    : actualDate && actualDate > item.scheduledDate
                      ? "Recuperato"
                      : "Completato"
                  : inProgress
                    ? "In corso"
                    : item.status === "assigned"
                      ? "Già assegnato"
                      : isPast
                        ? "Da recuperare"
                        : isToday
                          ? "Da svolgere oggi"
                          : "In programma";

                return (
                  <div
                    key={`${item.workout.id}-${item.scheduledDate}`}
                    className="flex items-center gap-3 rounded-card border border-border-subtle bg-surface p-4"
                  >
                    <div className={`flex size-10 shrink-0 items-center justify-center rounded-control ${completed ? "bg-primary/10 text-primary" : "bg-surface-elevated text-text-secondary"}`}>
                      {completed ? <Check size={19} aria-hidden="true" /> : <CalendarDays size={19} aria-hidden="true" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-text-primary">
                        {item.workout.name}
                      </h3>
                      <p className="mt-1 text-xs capitalize text-text-secondary">
                        {OCCURRENCE_FORMATTER.format(parseScheduledDate(item.scheduledDate))}
                      </p>
                      {completed && actualDate && actualDate !== item.scheduledDate && (
                        <p className="mt-1 text-xs text-text-secondary">
                          Eseguito il {SHORT_DATE_FORMATTER.format(parseScheduledDate(actualDate))}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className={`text-right text-xs font-semibold ${completed ? "text-primary" : "text-text-secondary"}`}>
                        {stateLabel}
                      </span>
                      {completed ? (
                        <Link
                          to={`/sessions/${completed.id}/summary`}
                          className="text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          Riepilogo
                        </Link>
                      ) : inProgress ? (
                        <button
                          type="button"
                          onClick={handleResume}
                          className="text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          Riprendi
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-3 text-xs text-text-secondary">
            Seleziona un giorno del calendario per consultare un'altra settimana.
            I recuperi e gli anticipi si avviano dalla sezione Nuova sessione.
          </p>
        </div>
      )}

      {/* Start any workout */}
      <div className="mt-10">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text-primary">
            Nuova sessione
          </h2>

          {data.plan && (
            <span className="text-right text-xs text-text-secondary">
              {data.plan.name}
            </span>
          )}
        </div>

        {!data.plan ? (
          <div className="rounded-card border border-border-subtle bg-surface p-5">
            <Dumbbell
              size={28}
              className="mb-4 text-primary"
              aria-hidden="true"
            />

            <h3 className="text-base font-semibold text-text-primary">
              Nessuna scheda attiva
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Attiva o crea una scheda per iniziare un
              allenamento.
            </p>

            <Link
              to="/workout-plans"
              className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary"
            >
              Vai alle schede
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        ) : data.workouts.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-surface p-5">
            <h3 className="text-base font-semibold text-text-primary">
              Nessun allenamento disponibile
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Aggiungi un allenamento alla scheda attiva.
            </p>

            <Link
              to={`/workout-plans/${data.plan.id}`}
              className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary"
            >
              Apri scheda
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {data.workouts.map((workout) => {
              const isSelected = selectedWorkoutId === workout.id;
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
                        {formatWeekdays(workout.weekdays)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleChooseWorkout(workout.id)}
                      disabled={startingId !== null || Boolean(data.activeSession)}
                      aria-label={`${isSelected ? "Chiudi scelta" : "Scegli sessione per"} ${workout.name}`}
                      aria-expanded={isSelected}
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
                        onClick={() => void handleStart(workout.id)}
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
      </div>
    </section>
  );
}
