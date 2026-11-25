
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { getYouTubeVideoId } from "../../utils/video";
import { ExerciseVideoPlayer } from "./ExerciseVideoPlayer";

interface ExerciseVideoOverlayProps {
  url: string;
  onClose: () => void;
}

export function ExerciseVideoOverlay({
  url,
  onClose,
}: ExerciseVideoOverlayProps) {
  const closeButtonRef =
    useRef<HTMLButtonElement>(null);

  const dialogRef =
    useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    const previousFocus =
      document.activeElement;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], iframe, [tabindex]:not([tabindex="-1"])',
        );

      if (!focusable?.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === first
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );

      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={dialogRef}
      data-workouts-video-overlay
      role="dialog"
      aria-modal="true"
      aria-label="Video dimostrativo"
      className="fixed inset-0 z-[100] flex flex-col bg-black text-white"
    >
      <header className="flex shrink-0 items-center justify-between gap-4 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <span className="text-sm font-semibold">
          Video dimostrativo
        </span>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Chiudi video"
          className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white"
        >
          <X
            size={22}
            aria-hidden="true"
          />
        </button>
      </header>

      <main className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-4">
        <ExerciseVideoPlayer url={url} />
      </main>

      <footer className="shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 text-center">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-primary"
        >
          {getYouTubeVideoId(url) ? "Apri su YouTube" : "Apri video originale"}
        </a>
      </footer>
    </div>,
    document.body,
  );
}
