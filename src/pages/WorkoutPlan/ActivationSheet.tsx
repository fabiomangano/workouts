import * as Dialog from "@radix-ui/react-dialog";
import { Check } from "lucide-react";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { planPrimaryClass } from "../../components/shared/workout-plan-styles";

export function ActivationSheet({ onClose, onActivate, busy, activeName, canActivate, error, checking, onFocusReturn }: {
  onClose: () => void;
  onActivate: () => void;
  busy: boolean;
  activeName?: string;
  canActivate: boolean;
  error: string | null;
  checking: boolean;
  onFocusReturn: () => void;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <BottomSheetContent className="text-center"
          onCloseAutoFocus={(event) => { event.preventDefault(); onFocusReturn(); }}
          onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}>
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary text-app-bg"><Check aria-hidden="true" /></div>
          <Dialog.Title className="text-lg font-semibold">Scheda creata!</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-text-secondary">Vuoi impostarla come scheda corrente?</Dialog.Description>
          {activeName && <p className="mt-2 text-sm text-text-secondary">La scheda «{activeName}» verrà sostituita come scheda corrente.</p>}
          {!canActivate && <p className="mt-2 text-sm text-text-secondary">Programma almeno un allenamento per attivare la scheda.</p>}
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
          <div className="mt-6 space-y-2">
            <button type="button" onClick={onActivate} disabled={busy || checking || !canActivate}
              className={planPrimaryClass}>
              {busy ? "Attivazione…" : "Attiva scheda"}
            </button>
            <button type="button" onClick={onClose} disabled={busy}
              className="min-h-11 w-full rounded-control px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary">Non ora</button>
          </div>
      </BottomSheetContent>
    </Dialog.Root>
  );
}
