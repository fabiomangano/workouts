
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation } from "react-router-dom";

interface BrowserNavProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  { label: "Home", to: "/", end: true },
  { label: "Sessioni", to: "/sessions" },
  { label: "Avvia allenamento", to: "/workouts/start" },
  { label: "Esercizi", to: "/exercises" },
  { label: "Schede", to: "/workout-plans" },
  { label: "Impostazioni", to: "/settings" },
] as const;

export function BrowserNav({
  isOpen,
  onClose,
}: BrowserNavProps) {
  const { pathname } = useLocation();
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );

      if (!focusable?.length) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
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

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);

      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Chiudi menu"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu di navigazione"
        className="absolute inset-y-0 right-0 flex w-[min(85vw,320px)] flex-col border-l border-border-subtle bg-app-bg shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-5 pb-5 pt-[calc(24px+env(safe-area-inset-top))]">
          <span className="text-lg font-bold tracking-tight text-text-primary">
            Workouts
          </span>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Chiudi menu"
            className="flex h-10 w-10 items-center justify-center rounded-control bg-surface text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav
          aria-label="Navigazione principale"
          className="flex flex-1 flex-col gap-2 px-3 py-6"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              state={item.to === "/workouts/start" ? { returnTo: pathname } : undefined}
              end={"end" in item ? item.end : false}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center rounded-control px-4 py-3.5 text-sm font-medium transition-colors ${isActive
                  ? "bg-surface-elevated text-primary"
                  : "text-text-secondary hover:bg-surface hover:text-text-primary"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </div>,
    document.body,
  );
}
