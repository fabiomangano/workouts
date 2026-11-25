import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Dumbbell,
  House,
  ListChecks,
  Plus,
  X,
  type LucideIcon,
} from "lucide-react";
import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";

interface NavigationItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const navigationItems: NavigationItem[] = [
  { to: "/", label: "Home", icon: House },
  { to: "/exercises", label: "Esercizi", icon: Dumbbell },
  { to: "/workout-plans", label: "Schede", icon: ListChecks },
  { to: "/sessions", label: "Sessioni", icon: CalendarDays },

];

function NavigationLink({ to, label, icon: Icon, active }: NavigationItem & { active: boolean }) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      data-nav-target={to}
      className={
        [
          "relative z-10 flex min-h-12 min-w-0 w-full flex-col",
          "items-center justify-center gap-1 rounded-xl",
          "transition-colors duration-200",
          "focus-visible:outline-2 focus-visible:outline-primary",
          active
            ? "text-primary"
            : "text-text-secondary hover:text-text-primary",
        ].join(" ")
      }
    >
      <Icon size={21} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
      <span className="whitespace-nowrap text-[10px] font-medium leading-tight">{label}</span>
    </Link>
  );
}

function getActiveItem(pathname: string): string | null {
  if (matchPath("/exercise/:id", pathname)) return "/exercises";
  const match = navigationItems.find(({ to }) =>
    to === "/"
      ? pathname === "/"
      : pathname === to || pathname.startsWith(`${to}/`),
  );
  return match?.to ?? null;
}

export function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const [bubble, setBubble] = useState<{ left: number; width: number } | null>(null);
  const activeItem = getActiveItem(pathname);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const updateBubble = () => {
      const link = Array.from(nav.querySelectorAll<HTMLElement>("[data-nav-target]")).find(
        (element) => element.dataset.navTarget === activeItem,
      );
      if (!link) {
        setBubble(null);
        return;
      }
      setBubble({ left: link.offsetLeft, width: link.offsetWidth });
    };

    updateBubble();
    const observer = new ResizeObserver(updateBubble);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [activeItem]);

  useEffect(() => {
    setIsCreateOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isCreateOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsCreateOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCreateOpen]);

  function handleCreate(to: string) {
    setIsCreateOpen(false);
    navigate(to, { state: { returnTo: pathname } });
  }

  return (
    <>
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-60 bg-black/65"
          onClick={() => setIsCreateOpen(false)}
          aria-hidden="true"
        />
      )}

      {isCreateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-sheet-title"
          className="fixed inset-x-0 bottom-0 z-70 rounded-t-3xl border-t border-border-subtle bg-app-bg px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-2xl"
        >
          <div className="mx-auto w-full max-w-99.5">
            <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-text-secondary/40" aria-hidden="true" />
            <div className="mb-4 flex items-center justify-between">
              <h2 id="create-sheet-title" className="text-base font-semibold text-text-primary">
                Crea nuovo
              </h2>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Chiudi"
                className="flex size-9 items-center justify-center rounded-full text-text-secondary hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleCreate("/workout-plans/new")}
                className="flex min-h-17 w-full items-center gap-3 rounded-card bg-surface px-4 py-3 text-left transition-colors hover:bg-surface/80 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <ListChecks size={20} className="shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary">Nuova scheda</p>
                  <p className="mt-1 text-xs text-text-secondary">Crea un programma di allenamento</p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-text-secondary" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleCreate("/exercises/new")}
                className="flex min-h-17 w-full items-center gap-3 rounded-card bg-surface px-4 py-3 text-left transition-colors hover:bg-surface/80 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Dumbbell size={20} className="shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary">Nuovo esercizio</p>
                  <p className="mt-1 text-xs text-text-secondary">Aggiungi un esercizio al catalogo</p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-text-secondary" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-50 mx-auto mt-2 mb-[calc(0.75rem+env(safe-area-inset-bottom))] w-[calc(100%-32px)] max-w-99.5 shrink-0">
        <nav
          ref={navRef}
          aria-label="Navigazione principale"
          className="bottom-navigation relative grid grid-cols-[1fr_1fr_44px_1fr_1fr] items-center gap-0 px-2 py-1.5"
        >
          {bubble && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1.5 rounded-full bg-white/10 transition-[left,width] duration-300 ease-out motion-reduce:transition-none"
              style={{ left: bubble.left, width: bubble.width }}
            />
          )}
          {navigationItems.slice(0, 2).map((item) => (
            <NavigationLink key={item.to} {...item} active={activeItem === item.to} />
          ))}
          <button
            type="button"
            onClick={() => setIsCreateOpen((current) => !current)}
            aria-label={isCreateOpen ? "Chiudi menu creazione" : "Apri menu creazione"}
            aria-expanded={isCreateOpen}
            aria-haspopup="dialog"
            className="relative z-10 mx-auto flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_4px_12px_rgba(0,0,0,0.35),0_0_28px_rgba(198,255,0,0.18)] transition-transform duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Plus size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          {navigationItems.slice(2).map((item) => (
            <NavigationLink key={item.to} {...item} active={activeItem === item.to} />
          ))}
        </nav>
      </div>
    </>
  );
}
