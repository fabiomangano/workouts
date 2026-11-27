import { ChevronRight, Dumbbell } from "lucide-react";
import { Link } from "react-router-dom";

export function RestDay() {
  return (
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
      <p className="mb-2 text-xs uppercase tracking-[0.145em] text-text-secondary">Giorno di riposo</p>
      <h1 className="text-3xl font-bold leading-[1.1] tracking-tight">Oggi si<br />recupera</h1>
      <p className="mt-4 text-sm text-text-secondary">Il recupero è parte dell'allenamento.</p>
      <Link to="/workouts/start?tipo=libera"
        className="mt-8 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-text-secondary/25 bg-surface/70 px-4 text-sm text-text-primary transition-colors hover:bg-surface active:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary">
        <Dumbbell size={16} aria-hidden="true" />
        Allenati comunque
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
