
import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

type SessionAction = "complete" | "cancel";

interface SessionEndActionsProps {
  disabled: boolean;
  onComplete: () => Promise<void>;
  onCancel: () => Promise<void>;
}

export function SessionEndActions({
  disabled,
  onComplete,
  onCancel,
}: SessionEndActionsProps) {
  const [pendingAction, setPendingAction] =
    useState<SessionAction | null>(null);

  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    if (!pendingAction || submitting || disabled) return;

    setSubmitting(true);

    try {
      if (pendingAction === "complete") {
        await onComplete();
      } else {
        await onCancel();
      }

      setPendingAction(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="mt-6 space-y-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setPendingAction("complete")}
          className="flex w-full items-center justify-center gap-2 rounded-control bg-primary px-4 py-4 font-semibold text-app-bg disabled:opacity-40"
        >
          <CheckCircle2 size={20} aria-hidden="true" />
          Termina allenamento
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => setPendingAction("cancel")}
          className="flex w-full items-center justify-center gap-2 rounded-control border border-border-subtle px-4 py-3 text-sm text-text-secondary disabled:opacity-40"
        >
          <XCircle size={18} aria-hidden="true" />
          Annulla allenamento
        </button>
      </div>

      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6"
          role="presentation"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="session-confirm-title"
            aria-describedby="session-confirm-description"
            className="w-full max-w-sm rounded-card border border-border-subtle bg-app-bg p-6"
          >
            <h2
              id="session-confirm-title"
              className="text-xl font-bold text-text-primary"
            >
              {pendingAction === "complete"
                ? "Terminare l'allenamento?"
                : "Annullare l'allenamento?"}
            </h2>

            <p
              id="session-confirm-description"
              className="mt-3 text-sm leading-relaxed text-text-secondary"
            >
              {pendingAction === "complete"
                ? "La sessione verrà salvata nello storico. Potrai consultare i risultati, ma non modificarli."
                : "La sessione verrà contrassegnata come annullata e non sarà utilizzata per la progressione degli allenamenti successivi."}
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setPendingAction(null)}
                className="flex-1 rounded-control border border-border-subtle px-4 py-3 text-sm font-medium text-text-primary disabled:opacity-40"
              >
                Indietro
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirm()}
                className="flex-1 rounded-control bg-primary px-4 py-3 text-sm font-semibold text-app-bg disabled:opacity-40"
              >
                {submitting ? "Salvataggio..." : "Conferma"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
