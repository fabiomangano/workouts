import * as Dialog from "@radix-ui/react-dialog";
import { BottomSheetContent } from "../shared/BottomSheetContent";
import { CatalogCard } from "../shared/CatalogCard";
import { useLayoutEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Dumbbell,
  House,
  ListChecks,
  PlayCircle,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { Link, matchPath, useLocation } from "react-router-dom";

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

  return (
    <Dialog.Root open={isCreateOpen} onOpenChange={setIsCreateOpen}>
      <BottomSheetContent aria-describedby={undefined}>
        <div aria-hidden="true" className="mx-auto mb-3 h-1 w-9 rounded-full bg-text-secondary/40" />
        <Dialog.Title className="mb-3 text-base font-semibold">Cosa vuoi fare?</Dialog.Title>
        <div className="space-y-2">
          <CatalogCard to="/workouts/start" state={{ returnTo: pathname }} onNavigate={() => setIsCreateOpen(false)}
            icon={<PlayCircle size={18} className="text-primary" aria-hidden="true" />}
            title="Avvia allenamento" subtitle="Scegli un allenamento dalla tua scheda" />
          <CatalogCard to="/workout-plans/new" state={{ returnTo: pathname }} onNavigate={() => setIsCreateOpen(false)}
            icon={<ListChecks size={18} className="text-primary" aria-hidden="true" />}
            title="Crea scheda" subtitle="Organizza un nuovo programma" />
          <CatalogCard to="/exercises/new" state={{ returnTo: pathname }} onNavigate={() => setIsCreateOpen(false)}
            icon={<Dumbbell size={18} className="text-primary" aria-hidden="true" />}
            title="Crea esercizio" subtitle="Aggiungi un esercizio al catalogo" />
        </div>
      </BottomSheetContent>

      <div className="relative z-50 mx-auto mt-2 mb-[max(calc(0.75rem+env(safe-area-inset-bottom)),var(--app-viewport-overhang))] w-[calc(100%-32px)] max-w-99.5 shrink-0">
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
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label={isCreateOpen ? "Chiudi menu creazione" : "Apri menu creazione"}
              className="relative z-10 mx-auto flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_4px_12px_rgba(0,0,0,0.35),0_0_28px_rgba(198,255,0,0.18)] transition-transform duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Plus size={22} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </Dialog.Trigger>
          {navigationItems.slice(2).map((item) => (
            <NavigationLink key={item.to} {...item} active={activeItem === item.to} />
          ))}
        </nav>
      </div>
    </Dialog.Root>
  );
}
