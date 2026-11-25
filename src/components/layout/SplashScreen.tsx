import { useEffect, useState } from "react";
import { AppLogo } from "./AppLogo";
import { Button } from "../shared/Button";

const PUMP_DURATION_MS = 1000;
const PUMP_ITERATIONS = 2;
/** Branded startup state while IndexedDB opens and the catalog is updated. */
export function SplashScreen({ children, initialize }: { children: React.ReactNode; initialize: () => Promise<void> }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void initialize().then(() => {
      if (active) setStatus("ready");
    }).catch((reason: unknown) => {
      if (!active) return;
      setError(reason instanceof Error ? reason.message : "Impossibile inizializzare i dati.");
      setStatus("error");
    });
    return () => { active = false; };
  }, [attempt, initialize]);

  if (status === "ready") return children;

  if (status === "error") {
    return (
      <main className="grid min-h-dvh place-items-center bg-app-bg p-4 text-center text-text-primary">
        <div className="max-w-sm space-y-4">
          <h1 className="text-lg font-semibold">Impossibile avviare Workouts</h1>
          <p role="alert" className="text-sm text-text-secondary">{error}</p>
          <Button variant="primary" onClick={() => { setStatus("loading"); setAttempt((value) => value + 1); }}>Riprova</Button>
        </div>
      </main>
    );
  }


  return (
    <div
      role="status"
      aria-label="Avvio di Workouts"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#080909] text-white"
    >
      <div className="relative flex size-48 items-center justify-center">
        <div className="pump-halo absolute inset-3 rounded-full border border-[#C6FF00]/40 bg-[#C6FF00]/5" />
        <AppLogo
          animated
          size={132}
          className="relative z-10 text-[#C6FF00] drop-shadow-[0_0_22px_rgba(198,255,0,0.35)]"
        />
      </div>

      <div className="mt-5 text-3xl font-bold tracking-tight">Workouts</div>
      <div className="mt-2 text-[10px] font-semibold tracking-[0.32em] text-[#C6FF00]">
        STRONGER EVERY DAY
      </div>

      <style>{`
        .pump-dumbbell {
          transform-box: fill-box;
          transform-origin: center;
          animation: pump ${PUMP_DURATION_MS}ms cubic-bezier(.2,.8,.2,1) ${PUMP_ITERATIONS};
        }

        .pump-halo {
          animation: pump-halo ${PUMP_DURATION_MS}ms ease-out ${PUMP_ITERATIONS};
        }

        @keyframes pump {
          0%, 100% { scale: 1; }
          40% { scale: 1.13; }
          65% { scale: 1.06; }
        }

        @keyframes pump-halo {
          0% { transform: scale(.8); opacity: .1; }
          50% { opacity: .6; }
          100% { transform: scale(1.4); opacity: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .pump-dumbbell, .pump-halo { animation: none; }
        }
      `}</style>
    </div>
  );
}
