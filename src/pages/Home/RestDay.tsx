import { ChevronRight, Dumbbell } from "lucide-react";
import { Link } from "react-router-dom";

export function RestDay() {
  return (
    <div className="flex flex-col items-center gap-(--home-action-gap)">
      <div className="flex flex-col items-center gap-(--home-info-gap)">
        <p className="text-xs leading-tight font-medium tracking-[0.14em] text-text-secondary uppercase">Giorno di riposo</p>
        <div className="flex flex-col items-center gap-2">
          <h2 className="text-3xl leading-[1.1] font-bold tracking-tight">Oggi si<br />recupera</h2>
          <p className="text-sm text-text-secondary">Il recupero è parte dell'allenamento.</p>
        </div>
      </div>
      <Link to="/workouts/start?tipo=libera"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-text-secondary/25 bg-surface/70 px-4 text-sm font-medium text-text-primary transition-colors hover:bg-surface active:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary motion-reduce:transition-none">
        <Dumbbell size={16} aria-hidden="true" />
        Allenati comunque
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
