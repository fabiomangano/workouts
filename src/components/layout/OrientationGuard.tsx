import * as Dialog from "@radix-ui/react-dialog";
import { Lock, RotateCw, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStandalone } from "../../hooks/useStandalone";

type WebKitWindow = Window & { orientation?: number };
type WebKitDocument = Document & { webkitFullscreenElement?: Element; webkitCurrentFullScreenElement?: Element };

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.platform) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isLandscape(query: MediaQueryList) {
  const type = window.screen.orientation?.type;
  if (type) return type.startsWith("landscape");
  const angle = (window as WebKitWindow).orientation;
  if (typeof angle === "number") return Math.abs(angle) % 180 === 90;
  // A keyboard can make the CSS viewport wider than it is tall.
  const editor = document.activeElement?.matches("input, textarea, [contenteditable=true]");
  return query.matches && (!editor || window.screen.width > window.screen.height);
}

export function OrientationGuard() {
  const standalone = useStandalone();
  const [blocked, setBlocked] = useState(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!standalone || !isIOS()) return;
    const landscape = window.matchMedia("(orientation: landscape)");
    const orientation = window.screen.orientation;
    const webkitDocument = document as WebKitDocument;
    const listeners = new AbortController();
    const { signal } = listeners;
    let nativeFullscreen = false;
    let frame = 0;

    function update() {
      const fullscreen = document.fullscreenElement || webkitDocument.webkitFullscreenElement ||
        webkitDocument.webkitCurrentFullScreenElement;
      // iOS can present fullscreen from a cross-origin player without notifying its parent page.
      const playerOpen = document.querySelector("[data-workouts-video-overlay]");
      setBlocked(isLandscape(landscape) && !fullscreen && !nativeFullscreen && !playerOpen);
    }

    function scheduleUpdate() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }

    function onNativeFullscreen(event: Event) {
      nativeFullscreen = event.type === "webkitbeginfullscreen";
      scheduleUpdate();
    }

    orientation?.addEventListener?.("change", scheduleUpdate, { signal });
    landscape.addEventListener("change", scheduleUpdate, { signal });
    for (const event of ["orientationchange", "resize", "pageshow"]) {
      window.addEventListener(event, scheduleUpdate, { signal });
    }
    for (const event of ["visibilitychange", "fullscreenchange", "webkitfullscreenchange"]) {
      document.addEventListener(event, scheduleUpdate, { signal });
    }
    for (const event of ["webkitbeginfullscreen", "webkitendfullscreen"]) {
      document.addEventListener(event, onNativeFullscreen, { signal, capture: true });
    }
    const overlays = new MutationObserver(scheduleUpdate);
    overlays.observe(document.body, { childList: true });
    scheduleUpdate();

    return () => {
      listeners.abort();
      overlays.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [standalone]);

  return (
    <Dialog.Root open={standalone && blocked}>
      <Dialog.Portal>
        <Dialog.Overlay className="orientation-guard-fade fixed inset-0 z-[110] bg-app-bg" />
        <Dialog.Content
          aria-modal="true"
          className="orientation-guard-fade fixed inset-0 z-[111] grid place-items-center overflow-hidden px-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] py-[max(1rem,env(safe-area-inset-top),env(safe-area-inset-bottom))] text-text-primary outline-none"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if (event.key === "Tab") event.preventDefault();
          }}
          onInteractOutside={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            title.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (previousFocus.current?.isConnected) previousFocus.current.focus({ preventScroll: true });
            previousFocus.current = null;
          }}
        >
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 text-center">
            <span className="relative grid size-14 place-items-center text-primary" aria-hidden="true">
              <Smartphone size={45} className="absolute rotate-90 text-text-secondary/40" strokeWidth={1.25} />
              <Smartphone size={45} className="relative -rotate-12 fill-app-bg" strokeWidth={1.25} />
              <RotateCw size={17} className="absolute top-1 right-0" strokeWidth={1.5} />
            </span>
            <Dialog.Title ref={title} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
              Ruota il dispositivo
            </Dialog.Title>
            <Dialog.Description className="text-sm text-text-secondary">
              Workouts è progettata per essere utilizzata in verticale.
            </Dialog.Description>
            <div className="flex w-full items-center gap-3 rounded-control bg-surface p-3 text-left text-sm">
              <Lock size={18} className="shrink-0 text-primary" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-medium">Blocca la rotazione</p>
                <p className="text-text-secondary">Apri il Centro di Controllo di iPhone e attiva il blocco dell’orientamento verticale.</p>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
