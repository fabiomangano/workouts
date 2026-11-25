import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./components/shared/Button";
import { initializeDatabase } from "./db/initialize";
import { startupFirstMark, startupMark, startupMeasureFrom } from "./utils/startup-performance";

type StartupState = { phase: "loading"; retry?: boolean } | { phase: "ready" } | { phase: "error"; message: string };

export function AppBootstrap({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StartupState>({ phase: "loading" });
  const initialization = useRef<Promise<void> | undefined>(undefined);
  const committed = useRef(false);

  useLayoutEffect(() => {
    if (!committed.current) {
      committed.current = true;
      startupFirstMark("react-first-commit");
      startupMeasureFrom("react-first-commit-delay", "react-render-requested");
    }

    const feedback = document.getElementById("startup-feedback");
    if (state.phase !== "loading" && feedback) {
      feedback.dispatchEvent(new Event("workouts:bootstrap-ready"));
      feedback.remove();
      startupMark("static-feedback-hidden");
      startupMeasureFrom("static-feedback-duration", "html-inline");
    }
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== "loading") return;
    let active = true;
    // Strict Mode replays effects in development. Both subscriptions share the same attempt.
    initialization.current ??= initializeDatabase();
    void initialization.current.then(() => {
      if (active) setState({ phase: "ready" });
    }).catch((error: unknown) => {
      if (active) setState({
        phase: "error",
        message: error instanceof Error ? error.message : "Impossibile inizializzare i dati.",
      });
    });
    return () => { active = false; };
  }, [state.phase]);

  if (state.phase === "ready") return children;
  if (state.phase === "loading") {
    return state.retry ? (
      <div role="status" className="flex min-h-(--app-viewport-height) flex-col items-center justify-center gap-2 bg-app-bg text-sm text-text-secondary">
        <span>Avvio di Workouts…</span>
      </div>
    ) : null;
  }

  return (
    <main className="grid min-h-(--app-viewport-height) place-items-center bg-app-bg p-4 text-center text-text-primary">
      <div className="max-w-sm space-y-4">
        <h1 className="text-lg font-semibold">Impossibile avviare Workouts</h1>
        <p role="alert" className="text-sm text-text-secondary">{state.message}</p>
        <Button variant="primary" onClick={() => {
          initialization.current = undefined;
          setState({ phase: "loading", retry: true });
        }}>Riprova</Button>
      </div>
    </main>
  );
}
