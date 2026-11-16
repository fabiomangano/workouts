import { CirclePlus } from "lucide-react";
import { Link } from "react-router-dom";
import homeBackground from "../../assets/images/woman-squat.jpg"

export function Home() {
  return (
    <section className="relative flex min-h-dvh flex-1 flex-col overflow-hidden bg-app-bg">
      {/* Immagine di sfondo */}
      <img
        src={homeBackground}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Overlay per garantire la leggibilità */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/40 via-black/65 to-black/90" />
      <div
        aria-hidden="true"
        className="
    pointer-events-none
    absolute
    inset-0
    bg-[radial-gradient(ellipse_75%_35%_at_50%_48%,rgba(0,0,0,0.45),transparent)]
  "
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-5 pt-[calc(20px+env(safe-area-inset-top))]">
        <span className="text-lg font-bold tracking-tight">
          Workouts
        </span>
      </header>

      {/* Empty state */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        <p className="mb-2 text-xs uppercase tracking-[0.2em] text-text-secondary">
          Allenamento
        </p>

        <h1 className="text-3xl font-bold leading-[1.1] tracking-tight">
          Inizia qui
        </h1>

        <p className="mt-4 text-sm text-text-secondary">
          Crea la tua prima scheda
        </p>

        <Link
          to="/workout-plans/new"
          aria-label="Crea la tua prima scheda"
          className="mt-7 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_0_28px_rgba(198,255,0,0.18)] transition-transform active:scale-95"
        >
          <CirclePlus size={29} strokeWidth={2.5} aria-hidden="true" />
        </Link>
      </div>

      {/* Attribuzione fotografica */}
      <p className="absolute inset-x-0 bottom-24 z-10 px-4 text-center text-[10px] text-text-secondary/40">
        Photo by Sushil Ghimire on Unsplash
      </p>
    </section>
  );
}