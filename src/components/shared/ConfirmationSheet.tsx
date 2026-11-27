import * as Dialog from "@radix-ui/react-dialog";
import { Info } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { BottomSheetContent } from "./BottomSheetContent";
import { Button } from "./Button";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
type BaseProps = {
  open: boolean;
  icon: Icon;
  title: string;
  description: string;
  information?: string;
  confirmLabel: string;
  cancelLabel: string;
  confirmBusyLabel?: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

type Props = BaseProps & (
  | { variant: "destructive"; safeLabel?: never }
  | { variant: "warning"; safeLabel?: never }
  | { variant: "discard"; safeLabel: string }
);

const variantClass = {
  destructive: { icon: "bg-danger/12 text-danger", confirm: "danger" as const },
  discard: { icon: "bg-surface-elevated text-text-secondary", confirm: "primary" as const },
  warning: { icon: "bg-warning/12 text-warning", confirm: "primary" as const },
};

export function ConfirmationSheet({ open, variant, icon: Icon, title, description, information, confirmLabel,
  cancelLabel, confirmBusyLabel, busy = false, error, safeLabel, onConfirm, onCancel }: Props) {
  const styles = variantClass[variant];
  const discard = variant === "discard";

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next && !busy) onCancel(); }}>
      <BottomSheetContent dragToClose className="flex flex-col gap-4"
        onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
        onInteractOutside={(event) => { if (busy) event.preventDefault(); }}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.target as HTMLElement).querySelector<HTMLElement>("[data-safe-action]")?.focus({ preventScroll: true });
        }}>
        <div className={`grid size-12 shrink-0 place-items-center rounded-control ${styles.icon}`}>
          <Icon size={24} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <Dialog.Title className="text-lg font-semibold leading-tight">{title}</Dialog.Title>
          <Dialog.Description className="text-sm leading-relaxed text-text-secondary">{description}</Dialog.Description>
        </div>
        {information && <aside className="flex items-start gap-2 rounded-control bg-surface-elevated px-3 py-3 text-sm text-text-secondary">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>{information}</p>
        </aside>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="grid gap-2">
          {discard && <Button variant="primary" className="min-h-12 w-full" disabled={busy} onClick={onCancel} data-safe-action>
            {safeLabel}
          </Button>}
          {discard ? <Button variant="outline" className="min-h-12 w-full text-danger!" disabled={busy} onClick={() => void onConfirm()}>
            {busy ? confirmBusyLabel ?? "Attendi…" : confirmLabel}
          </Button> : <>
            <Button variant={styles.confirm} className="min-h-12 w-full" disabled={busy} onClick={() => void onConfirm()}>
              {busy ? confirmBusyLabel ?? "Attendi…" : confirmLabel}
            </Button>
            <Button variant="outline" className="min-h-12 w-full" disabled={busy} onClick={onCancel} data-safe-action>
              {cancelLabel}
            </Button>
          </>}
        </div>
      </BottomSheetContent>
    </Dialog.Root>
  );
}
