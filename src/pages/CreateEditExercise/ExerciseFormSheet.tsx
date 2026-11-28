import * as Dialog from "@radix-ui/react-dialog";
import { Check, ChevronRight, X } from "lucide-react";
import { useRef, type ComponentProps, type ReactNode, type RefObject } from "react";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { Button } from "../../components/shared/Button";
import { ExerciseFilterChip } from "../../components/shared/ExerciseFilterChip";
import { useFormViewport } from "../../hooks/useFormViewport";

export function ExerciseFormRow({ label, summary, subtitle, icon, ...props }: ComponentProps<"button"> & {
  label: string;
  summary?: string;
  subtitle?: string;
  icon?: ReactNode;
}) {
  return (
    <button type="button" {...props}
      className="flex min-h-12 w-full items-center gap-3 py-2 text-left text-sm transition-colors hover:bg-surface-elevated/50 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">
      {icon && <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center text-text-secondary">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {subtitle && <span className="mt-0.5 block truncate text-xs text-text-secondary">{subtitle}</span>}
      </span>
      {summary && <span className="max-w-1/2 min-w-0 text-right text-xs wrap-anywhere text-text-secondary">{summary}</span>}
      <ChevronRight size={15} className="shrink-0 text-text-secondary" aria-hidden="true" />
    </button>
  );
}

function SheetKeyboardViewport({ sheet }: { sheet: RefObject<HTMLDivElement | null> }) {
  useFormViewport(sheet, true);
  return <div aria-hidden="true" data-form-viewport-baseline />;
}

export function ExerciseFormSheet({
  title, description, onCancel, onApply, editable = false, canApply = true, busy = false,
  applyLabel = "Fine", cancelLabel, children,
}: {
  title: string;
  description?: string;
  onCancel: () => void;
  onApply: () => void;
  editable?: boolean;
  canApply?: boolean;
  busy?: boolean;
  applyLabel?: string;
  cancelLabel?: string;
  children: ReactNode;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <BottomSheetContent ref={sheetRef} dragToClose layout="sections"
        {...(description ? {} : { "aria-describedby": undefined })}
        data-form-viewport={editable ? "" : undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          titleRef.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => event.preventDefault()}>
        {editable && <SheetKeyboardViewport sheet={sheetRef} />}
        <div className="flex shrink-0 items-center justify-between gap-2 px-4">
          <Dialog.Title ref={titleRef} tabIndex={-1} className="text-lg font-semibold outline-none">{title}</Dialog.Title>
          <Dialog.Close asChild>
            <Button variant="ghost" className="-mr-2 size-11 text-text-secondary!" disabled={busy}
              aria-label={`Chiudi ${title.toLocaleLowerCase("it")}`}>
              <X size={18} aria-hidden="true" />
            </Button>
          </Dialog.Close>
        </div>
        <div data-form-scroll className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-4 py-2">
          {description && <Dialog.Description className="text-sm leading-relaxed text-text-secondary">{description}</Dialog.Description>}
          {children}
        </div>
        <footer className="shrink-0 space-y-2 px-4 pt-2">
          <Button variant="primary" className="min-h-13 w-full disabled:opacity-40" disabled={!canApply || busy} onClick={onApply}>
            {busy ? "Salvataggio…" : applyLabel}
          </Button>
          {cancelLabel && <Button variant="outline" className="w-full" disabled={busy} onClick={onCancel}>{cancelLabel}</Button>}
        </footer>
      </BottomSheetContent>
    </Dialog.Root>
  );
}

export function ExerciseChoices<Value extends string>({ label, options, isSelected, onSelect, multiple = false, className = "flex flex-wrap gap-2" }: {
  label: string;
  options: readonly { value: Value; label: string }[];
  isSelected: (value: Value) => boolean;
  onSelect: (value: Value) => void;
  multiple?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={className}>
      {options.map(({ value, label }) => {
        const selected = isSelected(value);
        return (
          <ExerciseFilterChip key={value} aria-pressed={selected} onClick={() => onSelect(value)}
            className="min-h-11! max-w-full text-left wrap-anywhere">
            {multiple && selected && <Check size={14} aria-hidden="true" />}
            {label}
          </ExerciseFilterChip>
        );
      })}
    </div>
  );
}
