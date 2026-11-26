import * as Dialog from "@radix-ui/react-dialog";
import { useRef } from "react";
import type { ComponentProps, PointerEvent } from "react";

const DISMISS_THRESHOLD = 100;

function BottomSheetHandle() {
  const close = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ sheet: HTMLElement; pointerId: number; startY: number } | null>(null);

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const sheet = event.currentTarget.closest<HTMLElement>('[role="dialog"]');
    if (!sheet) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { sheet, pointerId: event.pointerId, startY: event.clientY };
    sheet.setAttribute("data-dragging", "");
    sheet.style.translate = "0 0";
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    current.sheet.style.translate = `0 ${Math.max(0, event.clientY - current.startY)}px`;
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    drag.current = null;
    current.sheet.removeAttribute("data-dragging");

    if (event.type === "pointerup" && event.clientY - current.startY >= DISMISS_THRESHOLD) {
      close.current?.click();
    } else {
      current.sheet.style.translate = "";
    }
  }

  return (
    <>
      <div data-sheet-drag-handle aria-hidden="true"
        className="flex h-10 shrink-0 cursor-grab touch-none select-none items-center justify-center active:cursor-grabbing"
        onPointerDown={start} onPointerMove={move} onPointerUp={finish}
        onPointerCancel={finish} onLostPointerCapture={finish}>
        <span className="h-1 w-9 rounded-full bg-text-secondary/40" />
      </div>
      <Dialog.Close asChild><button ref={close} type="button" tabIndex={-1} aria-label="Chiudi pannello" className="sr-only" /></Dialog.Close>
    </>
  );
}

export function BottomSheetContent({ children, className = "", layout = "scroll", dragToClose = false, ...props }: ComponentProps<typeof Dialog.Content> & {
  layout?: "scroll" | "sections";
  dragToClose?: boolean;
}) {
  const bodyClass = layout === "sections"
    ? "flex flex-col overflow-hidden"
    : `overflow-y-auto overscroll-contain px-4 ${dragToClose ? "" : "pt-4"}`;

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-60 bg-black/70" />
      <Dialog.Content
        {...props}
        className={`fixed inset-x-0 bottom-0 z-70 mx-auto max-h-[calc(100dvh-env(safe-area-inset-top))] max-w-107.5 rounded-t-card border border-border-subtle bg-surface pb-[max(1rem,env(safe-area-inset-bottom))] text-text-primary outline-none ${dragToClose ? "motion-safe:transition-[translate] motion-safe:duration-200 motion-safe:ease-out data-[dragging]:transition-none" : ""} ${bodyClass} ${className}`}
      >
        {dragToClose && <BottomSheetHandle />}
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
