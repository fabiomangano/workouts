import { Trash2 } from "lucide-react";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import type { useSessionSetRemoval } from "./useSessionSetRemoval";

export function SessionSetRemoval({ removal }: { removal: ReturnType<typeof useSessionSetRemoval> }) {
  const { pending, busy, error, cancel, confirm } = removal;
  return (
    <ConfirmationSheet open={Boolean(pending)} variant="destructive" icon={Trash2}
      title={`Eliminare la serie ${pending ? pending.index + 1 : ""}${pending?.completed ? " completata" : ""}?`}
      description="La serie verrà rimossa dai risultati registrati in questa sessione."
      information={pending?.hasTimer ? "Verrà rimosso anche il timer associato a questa serie." : undefined}
      confirmLabel="Elimina serie" confirmBusyLabel="Eliminazione…" cancelLabel="Annulla"
      busy={busy} error={error} onCancel={cancel} onConfirm={confirm} />
  );
}
