import * as Dialog from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";

export function BottomSheetContent({ className = "", layout = "scroll", ...props }: ComponentProps<typeof Dialog.Content> & {
  layout?: "scroll" | "sections";
}) {
  const bodyClass = layout === "sections"
    ? "flex flex-col overflow-hidden"
    : "overflow-y-auto overscroll-contain px-4 pt-4";

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-60 bg-black/70" />
      <Dialog.Content
        {...props}
        className={`fixed inset-x-0 bottom-0 z-70 mx-auto max-h-[calc(100dvh-env(safe-area-inset-top))] max-w-107.5 rounded-t-card border border-border-subtle bg-surface pb-[max(1rem,env(safe-area-inset-bottom))] text-text-primary outline-none ${bodyClass} ${className}`}
      />
    </Dialog.Portal>
  );
}
