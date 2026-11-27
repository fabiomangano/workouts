import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Trash2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { workoutSessionApi } from "../../apis/workout-session";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { EmptyState } from "../../components/shared/EmptyState";
import { WeekdayChips } from "../../components/shared/WeekdayChips";
import { workoutRowClass } from "../../components/shared/workout-plan-styles";
import type { WorkoutSession } from "../../db";
import { SessionCalendar } from "./SessionCalendar";
import { getDateKey, getWeekStart } from "./session-dates";

const monthFormatter = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric" });
const dayFormatter = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });
const shortDayFormatter = new Intl.DateTimeFormat("it-IT", { weekday: "short", day: "numeric", month: "short" });
const rangeFormatter = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" });

interface SessionHistory {
  sessions: WorkoutSession[];
  exerciseCounts: Map<string, number>;
}

const countLabel = (count: number) => `${count} ${count === 1 ? "sessione" : "sessioni"}`;

function sessionDay(session: WorkoutSession) {
  return getDateKey(new Date(session.startedAt));
}

function SessionCard({ session, exerciseCount, todayKey, returnTo, onDeleted }: { session: WorkoutSession; exerciseCount?: number; todayKey: string; returnTo: string; onDeleted: (id: string) => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const elapsed = session.endedAt ? Date.parse(session.endedAt) - Date.parse(session.startedAt) : 0;
  const date = new Date(session.startedAt);
  const dateLabel = sessionDay(session) === todayKey ? `Oggi, ${rangeFormatter.format(date)}` : shortDayFormatter.format(date);
  const stats = [
    exerciseCount ? `${exerciseCount} ${exerciseCount === 1 ? "esercizio" : "esercizi"}` : undefined,
    elapsed > 0 ? `${Math.ceil(elapsed / 60_000)} min` : undefined,
  ].filter(Boolean).join(" · ");

  async function remove() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(undefined);
    try {
      await workoutSessionApi.remove(session.id);
      onDeleted(session.id);
      setConfirmDelete(false);
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : "Impossibile eliminare la sessione.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex min-w-0 items-center rounded-card border border-border-subtle bg-surface">
      <Link to={`/sessions/${session.id}/summary`} state={{ returnTo }} className={`${workoutRowClass} min-w-0 flex-1 hover:bg-surface-elevated`}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-surface-elevated"><CalendarDays size={18} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">{session.workoutName}</span>
          <span className="block text-sm capitalize text-text-secondary">{dateLabel}</span>
          {stats && <span className="block text-xs text-text-secondary">{stats}</span>}
        </span>
      </Link>
      <button type="button" aria-label={`Elimina sessione ${session.workoutName}`} aria-haspopup="dialog" disabled={deleting}
        onClick={() => { setDeleteError(undefined); setConfirmDelete(true); }}
        className="mr-2 grid size-11 shrink-0 place-items-center rounded-control text-text-secondary hover:text-danger focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">
        <Trash2 size={18} aria-hidden="true" />
      </button>
      <ConfirmationSheet open={confirmDelete} variant="destructive" icon={Trash2}
        title={`Eliminare la sessione «${session.workoutName}»?`}
        description="La sessione e tutti i risultati registrati al suo interno verranno eliminati definitivamente."
        confirmLabel="Elimina sessione" confirmBusyLabel="Eliminazione…" cancelLabel="Annulla"
        busy={deleting} error={deleteError} onCancel={() => { if (!deleting) { setConfirmDelete(false); setDeleteError(undefined); } }} onConfirm={remove} />
    </div>
  );
}

export function Sessions() {
  const [search] = useSearchParams();
  const calendar = search.get("vista") === "calendario";
  const [history, setHistory] = useState<SessionHistory>();
  const [error, setError] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  useEffect(() => {
    let disposed = false;
    async function load() {
      try {
        const sessions = await workoutSessionApi.getByStatus("completed");
        sessions.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
        const exerciseCounts = await workoutSessionApi.countExercisesForSessions(sessions.map((session) => session.id));
        if (!disposed) setHistory({ sessions, exerciseCounts });
      } catch {
        if (!disposed) setError(true);
      }
    }
    void load();
    return () => { disposed = true; };
  }, []);

  if (error) return <p role="alert" className="px-4 py-6 text-sm text-danger">Impossibile caricare lo storico delle sessioni.</p>;
  if (!history) return null;

  if (!calendar && history.sessions.length === 0) {
    return <EmptyState icon={<CalendarDays size={44} aria-hidden="true" />} title="Nessuna sessione"
      description="I tuoi allenamenti completati appariranno qui."
      action={{ label: "Vai alla Home", icon: <ArrowRight size={16} aria-hidden="true" />, to: "/" }} />;
  }

  const today = new Date();
  const todayKey = getDateKey(today);
  const completedDays = new Set(history.sessions.map(sessionDay));
  const onSessionDeleted = (id: string) => setHistory((current) => current && ({
    sessions: current.sessions.filter((session) => session.id !== id),
    exerciseCounts: new Map([...current.exerciseCounts].filter(([sessionId]) => sessionId !== id)),
  }));
  const returnTo = `/sessions${search.size ? `?${search.toString()}` : ""}`;
  const renderCard = (session: WorkoutSession) => <SessionCard key={session.id} session={session} exerciseCount={history.exerciseCounts.get(session.id)} todayKey={todayKey} returnTo={returnTo} onDeleted={onSessionDeleted} />;

  if (calendar) {
    const dayKey = getDateKey(selectedDate);
    const sessions = history.sessions.filter((session) => sessionDay(session) === dayKey);
    return (
      <div className="space-y-4 px-4 pt-2 pb-4">
        <SessionCalendar completedDays={completedDays} selectedDate={selectedDate} onSelect={setSelectedDate} />
        <section aria-label="Sessioni della giornata" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold capitalize">{dayFormatter.format(selectedDate)}</h2>
            <span className="text-sm text-text-secondary">{countLabel(sessions.length)}</span>
          </div>
          {sessions.length ? sessions.map(renderCard) : <EmptyState layout="inline" icon={<CalendarDays aria-hidden="true" />}
            title="Nessuna sessione" description="Non hai completato sessioni in questa giornata." />}
        </section>
      </div>
    );
  }

  const monday = getWeekStart(today);
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(day.getDate() + index);
    return day;
  });
  const weekKeys = week.map(getDateKey);
  const completedThisWeek = history.sessions.filter((session) => weekKeys.includes(sessionDay(session))).length;
  const days = weekKeys.flatMap((key, index) => completedDays.has(key) ? [index + 1] : []);
  const months = new Map<string, WorkoutSession[]>();
  for (const session of history.sessions) {
    const month = sessionDay(session).slice(0, 7);
    const items = months.get(month);
    if (items) items.push(session);
    else months.set(month, [session]);
  }

  return (
    <div className="space-y-4 px-4 pt-2 pb-4">
      <section aria-label="Questa settimana" className="space-y-3 rounded-card border border-border-subtle bg-surface p-3">
        <div className="flex items-center justify-between gap-2 text-sm text-text-secondary">
          <h2>Questa settimana</h2>
          <span>{rangeFormatter.formatRange(week[0], week[6])}</span>
        </div>
        <p className="text-sm"><strong className="mr-1 text-xl text-primary">{completedThisWeek}</strong> {completedThisWeek === 1 ? "sessione completata" : "sessioni completate"}</p>
        <WeekdayChips days={days} dates={week.map((day) => day.getDate())} />
      </section>
      <section aria-label="Storico" className="space-y-4">
        <h2 className="text-lg font-semibold">Storico</h2>
        {[...months].map(([month, sessions]) => (
          <section key={month} className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-sm text-text-secondary">
              <h3 className="capitalize">{monthFormatter.format(new Date(sessions[0].startedAt))}</h3>
              <span>{countLabel(sessions.length)}</span>
            </div>
            {sessions.map(renderCard)}
          </section>
        ))}
      </section>
    </div>
  );
}
