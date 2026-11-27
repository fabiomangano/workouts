import { Dumbbell } from "lucide-react";
import { HomeActionLink } from "./HomeActionLink";

export function RestDay() {
  return (
    <div className="flex flex-col items-center gap-(--home-action-gap)">
      <div className="flex flex-col items-center gap-4">
        <p className="text-xs leading-tight font-medium tracking-[0.14em] text-text-secondary uppercase">Giorno di riposo</p>
        <div className="flex flex-col items-center gap-3">
          <h2 className="text-3xl leading-[1.1] font-bold tracking-tight">Oggi si<br />recupera</h2>
          <p className="text-[length:calc(var(--text-sm)*0.9)] leading-5 text-text-secondary">Il recupero è parte dell'allenamento.</p>
        </div>
      </div>
      <HomeActionLink to="/workouts/start?tipo=libera" icon={Dumbbell}>Allenati comunque</HomeActionLink>
    </div>
  );
}
