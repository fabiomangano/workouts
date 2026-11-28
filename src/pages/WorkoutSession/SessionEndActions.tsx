import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";

export type SessionAction = "complete" | "cancel";

export function SessionEndActions({ action, remaining, totalSets, busy, error, timer, onClose, onConfirm }: {
  action: SessionAction | null;
  remaining: number;
  totalSets: number;
  busy: boolean;
  error: string | null;
  timer?: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const cancel = action === "cancel";
  const full = !cancel && remaining === 0;
  const Icon = cancel ? XCircle : full ? CheckCircle2 : CircleAlert;
  return (
    <ConfirmationSheet open={action !== null} variant={cancel ? "destructive" : "warning"} icon={Icon}
      title={cancel ? "Annullare l’allenamento?" : full ? "Allenamento completato" : "Terminare la sessione?"}
      description={cancel
        ? "La sessione verrà annullata e non sarà utilizzata per la progressione degli allenamenti successivi."
        : full ? `Hai completato tutte le ${totalSets} serie. Puoi salvare la sessione o continuare l’allenamento.`
          : `Hai ancora ${remaining} serie da completare. Puoi salvare i risultati ottenuti finora oppure continuare.`}
      confirmLabel={cancel ? "Annulla allenamento" : full ? "Salva sessione" : "Termina comunque"}
      information={timer ? `${timer}. Il timer sarà chiuso. Verranno registrate solo le prestazioni già confermate.` : undefined}
      confirmBusyLabel={cancel ? "Annullamento…" : "Salvataggio…"}
      cancelLabel="Continua allenamento" busy={busy} error={error}
      onCancel={onClose} onConfirm={onConfirm} />
  );
}
