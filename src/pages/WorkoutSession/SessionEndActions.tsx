import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { Button } from "../../components/shared/Button";

export type SessionAction = "complete" | "cancel";

export function SessionEndActions({ action, remaining, totalSets, busy, error, onClose, onConfirm }: {
  action: SessionAction | null;
  remaining: number;
  totalSets: number;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const cancel = action === "cancel";
  const full = !cancel && remaining === 0;
  const Icon = cancel ? XCircle : full ? CheckCircle2 : CircleAlert;
  const resume = <Button variant={full || cancel ? "ghost" : "primary"} disabled={busy} onClick={onClose}>Continua allenamento</Button>;
  const confirm = <Button variant={full ? "primary" : "ghost"} className={cancel ? "text-danger!" : ""}
    disabled={busy} onClick={onConfirm}>{busy ? "Attendi…" : cancel ? "Annulla allenamento" : full ? "Salva sessione" : "Termina comunque"}</Button>;
  return (
    <Dialog.Root open={action !== null} onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <BottomSheetContent className="space-y-3 text-center">
        <Icon size={32} className={`mx-auto ${cancel ? "text-danger" : "text-primary"}`} aria-hidden="true" />
        <Dialog.Title className="text-lg font-bold">{cancel ? "Annullare l’allenamento?" : full ? "Allenamento completato" : "Terminare la sessione?"}</Dialog.Title>
        <Dialog.Description className="text-sm text-text-secondary">
          {cancel ? "La sessione annullata non verrà utilizzata per la progressione degli allenamenti successivi."
            : full ? `Hai completato tutte le ${totalSets} serie.`
              : `Hai ancora ${remaining} serie da completare. Puoi continuare l’allenamento oppure salvare i risultati ottenuti finora.`}
        </Dialog.Description>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="grid gap-1">{full ? <>{confirm}{resume}</> : <>{resume}{confirm}</>}</div>
      </BottomSheetContent>
    </Dialog.Root>
  );
}
