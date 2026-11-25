import * as Dialog from "@radix-ui/react-dialog";
import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { Button } from "../../components/shared/Button";

const DISMISS_THRESHOLD = 100;

export function SettingsSheet({ title, description, children }: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ pointerId: number; startY: number; offsetY: number } | null>(null);

  function resetDrag() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.style.transition = "transform 200ms ease-out";
    dialog.style.transform = "translateY(0px)";
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    dragRef.current = { pointerId: event.pointerId, startY: event.clientY, offsetY: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (dialogRef.current) dialogRef.current.style.transition = "none";
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    drag.offsetY = Math.max(0, event.clientY - drag.startY);
    if (dialogRef.current) dialogRef.current.style.transform = `translateY(${drag.offsetY}px)`;
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (drag.offsetY >= DISMISS_THRESHOLD) {
      if (dialogRef.current) {
        dialogRef.current.style.transition = "";
        dialogRef.current.style.transform = "";
      }
      closeRef.current?.click();
    } else resetDrag();
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    resetDrag();
  }

  return (
    <BottomSheetContent ref={dialogRef} layout="sections" {...(description ? {} : { "aria-describedby": undefined })}>
      <header className="shrink-0 px-4 pt-4">
        <div onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerCancel}
          className="-mt-2 mb-2 flex h-6 cursor-grab touch-none items-center justify-center active:cursor-grabbing" aria-hidden="true">
          <span className="block h-1 w-9 rounded-full bg-text-secondary/50" />
        </div>
        <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
        {description && <Dialog.Description className="pb-2 text-sm text-text-secondary">{description}</Dialog.Description>}
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-4">{children}</div>
      <footer className="shrink-0 px-4 pt-3">
        <Dialog.Close asChild><Button variant="primary" className="min-h-13 w-full">Fine</Button></Dialog.Close>
      </footer>
      <Dialog.Close asChild><button ref={closeRef} type="button" className="sr-only" tabIndex={-1} aria-hidden="true" /></Dialog.Close>
    </BottomSheetContent>
  );
}
