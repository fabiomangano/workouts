import { useState } from "react";
import { ignoreReportedError } from "./session-controls";

type Removal = { id: string; index: number; completed: boolean; hasTimer?: boolean };

export function useSessionSetRemoval(onRemove: (id: string) => Promise<void>) {
  const [pending, setPending] = useState<Removal>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return {
    request(removal: Removal) {
      if (removal.completed || removal.hasTimer) setPending(removal);
      else ignoreReportedError(onRemove(removal.id));
    },
    pending, busy, error,
    cancel() {
      if (busy) return;
      setPending(undefined);
      setError(undefined);
    },
    async confirm() {
      if (!pending || busy) return;
      setBusy(true);
      setError(undefined);
      try {
        await onRemove(pending.id);
        setPending(undefined);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Impossibile rimuovere la serie. Riprova.");
      } finally {
        setBusy(false);
      }
    },
  };
}
