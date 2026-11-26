import * as Dialog from "@radix-ui/react-dialog";
import { CalendarClock, CalendarDays, ChevronRight, History } from "lucide-react";
import { useEffect, useState } from "react";
import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutSessionApi } from "../../apis/workout-session";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { CatalogCard } from "../../components/shared/CatalogCard";
import { getOffScheduleWorkouts, type OffScheduleWorkouts } from "../Sessions/off-schedule-workouts";
import { getDateKey } from "../Sessions/session-dates";

const actions = [
  {
    mode: "recovery",
    title: "Recupera allenamento",
    description: "Recupera un allenamento che hai saltato.",
    empty: "Nessun allenamento da recuperare questa settimana.",
    Icon: History,
  },
  {
    mode: "advance",
    title: "Anticipa allenamento",
    description: "Svolgi oggi un allenamento programmato per i prossimi giorni.",
    empty: "Nessun allenamento da anticipare questa settimana.",
    Icon: CalendarClock,
  },
] as const;

function RestDayOptions() {
  const [options, setOptions] = useState<OffScheduleWorkouts>();
  const [unavailable, setUnavailable] = useState<string>();
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [plan, session] = await Promise.all([workoutPlanApi.getActive(), workoutSessionApi.getInProgress()]);
        if (session || !plan) {
          if (active) setUnavailable(session ? "C’è già una sessione in corso." : "Nessuna scheda attiva.");
          return;
        }
        const result = await getOffScheduleWorkouts(plan.id, getDateKey(new Date()));
        if (active) setOptions(result);
      } catch {
        if (active) setError(true);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  if (error) return <p role="alert" className="text-sm text-danger">Impossibile verificare gli allenamenti disponibili.</p>;
  if (unavailable) return <p role="status" className="text-sm text-text-secondary">{unavailable}</p>;
  if (!options) return <p role="status" className="text-sm text-text-secondary">Verifica degli allenamenti disponibili…</p>;

  return (
    <div className="space-y-2">
      {actions.map(({ mode, title, description, empty, Icon }) => options[mode].length > 0 ? (
        <CatalogCard key={mode} to="/workouts/start" state={{ returnTo: "/", offScheduleMode: mode }}
          title={title} subtitle={description} icon={<Icon size={20} className="text-primary" aria-hidden="true" />} />
      ) : (
        <p key={mode} className="px-3 py-2 text-sm text-text-secondary">{empty}</p>
      ))}
    </div>
  );
}

export function RestDay() {
  return (
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
      <p className="mb-2 text-xs uppercase tracking-[0.145em] text-text-secondary">Giorno di riposo</p>
      <h1 className="text-3xl font-bold leading-[1.1] tracking-tight">Oggi si<br />recupera</h1>
      <p className="mt-4 text-sm text-text-secondary">Il recupero è parte dell'allenamento.</p>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <button type="button" className="mt-8 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-text-secondary/25 bg-surface/70 px-4 text-sm text-text-primary transition-colors hover:bg-surface active:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary">
            <CalendarDays size={16} aria-hidden="true" />
            Allenati comunque
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </Dialog.Trigger>
        <BottomSheetContent dragToClose>
          <Dialog.Title className="mb-1 text-base font-semibold">Allenati comunque</Dialog.Title>
          <Dialog.Description className="mb-3 text-sm text-text-secondary">Scegli come organizzare il tuo allenamento di oggi.</Dialog.Description>
          <RestDayOptions />
        </BottomSheetContent>
      </Dialog.Root>
    </div>
  );
}
