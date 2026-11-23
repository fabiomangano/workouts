import { useEffect, useState } from "react";
import { AppLogo } from "./AppLogo";

const PUMP_DURATION_MS = 1000;
const PUMP_ITERATIONS = 2;
const SPLASH_DURATION_MS = PUMP_DURATION_MS * PUMP_ITERATIONS;
const REDUCED_MOTION_DURATION_MS = 300;

function isInstalledApp(): boolean {
  if (typeof window === "undefined") return false;

  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

  return (
    iosStandalone ||
    window.matchMedia("(display-mode: standalone)").matches
  );
}

/** In-app animated splash, shown only when launched as an installed PWA. */
export function SplashScreen({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(isInstalledApp);

  useEffect(() => {
    if (!visible) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const timeout = window.setTimeout(
      () => setVisible(false),
      reducedMotion ? REDUCED_MOTION_DURATION_MS : SPLASH_DURATION_MS,
    );

    return () => window.clearTimeout(timeout);
  }, [visible]);

  return (
    <>
      {children}

      {visible && (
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
      )}
    </>
  );
}
