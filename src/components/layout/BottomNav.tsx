
import { useEffect, useState } from "react";
import {
  ChevronRight,
  Dumbbell,
  House,
  ListChecks,
  Plus,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

interface NavigationItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const navigationItems: NavigationItem[] = [
  {
    to: "/",
    label: "Home",
    icon: House,
    end: true,
  },
  {
    to: "/exercises",
    label: "Esercizi",
    icon: Dumbbell,
  },
  {
    to: "/workout-plans",
    label: "Schede",
    icon: ListChecks,
  },
  {
    to: "/settings",
    label: "Impostazioni",
    icon: Settings,
  },
];

function NavigationLink({
  to,
  label,
  icon: Icon,
  end,
}: NavigationItem) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "flex min-h-11 min-w-0 w-full flex-col",
          "items-center justify-center gap-0.75 rounded-xl",
          "transition-colors duration-200",
          "focus-visible:outline-2 focus-visible:outline-primary",
          isActive
            ? "text-primary"
            : "text-text-secondary hover:text-text-primary",
        ].join(" ")
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={17}
            strokeWidth={isActive ? 2.2 : 1.8}
            aria-hidden="true"
          />

          <span className="whitespace-nowrap text-[9px] font-medium leading-tight">
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

export function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Close the sheet when the route changes.
  useEffect(() => {
    setIsCreateOpen(false);
  }, [pathname]);

  // Close with Escape and prevent background scrolling.
  useEffect(() => {
    if (!isCreateOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCreateOpen(false);
      }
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
    navigate(to);
  }

  return (
    <>
      {/* Overlay */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-60 bg-black/65"
          onClick={() => setIsCreateOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Create bottom sheet */}
      {isCreateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-sheet-title"
          className="
            fixed
            inset-x-0
            bottom-0
            z-70
            rounded-t-3xl
            border-t
            border-border-subtle
            bg-app-bg
            px-4
            pt-3
            pb-[calc(24px+env(safe-area-inset-bottom))]
            shadow-2xl
          "
        >
          <div className="mx-auto w-full max-w-99.5">
            {/* Drag indicator */}
            <div
              className="mx-auto mb-5 h-1 w-10 rounded-full bg-text-secondary/40"
              aria-hidden="true"
            />

            <div className="mb-4 flex items-center justify-between">
              <h2
                id="create-sheet-title"
                className="text-base font-semibold text-text-primary"
              >
                Crea nuovo
              </h2>

              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Chiudi"
                className="
                  flex
                  size-9
                  items-center
                  justify-center
                  rounded-full
                  text-text-secondary
                  hover:bg-surface
                  focus-visible:outline-2
                  focus-visible:outline-primary
                "
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              {/* New workout plan */}
              <button
                type="button"
                onClick={() =>
                  handleCreate("/workout-plans/new")
                }
                className="
                  flex
                  min-h-17
                  w-full
                  items-center
                  gap-3
                  rounded-card
                  bg-surface
                  px-4
                  py-3
                  text-left
                  transition-colors
                  hover:bg-surface/80
                  focus-visible:outline-2
                  focus-visible:outline-primary
                "
              >
                <ListChecks
                  size={20}
                  className="shrink-0 text-primary"
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary">
                    Nuova scheda
                  </p>

                  <p className="mt-1 text-xs text-text-secondary">
                    Crea un programma di allenamento
                  </p>
                </div>

                <ChevronRight
                  size={18}
                  className="shrink-0 text-text-secondary"
                  aria-hidden="true"
                />
              </button>

              {/* New exercise */}
              <button
                type="button"
                onClick={() =>
                  handleCreate("/exercises/new")
                }
                className="
                  flex
                  min-h-17
                  w-full
                  items-center
                  gap-3
                  rounded-card
                  bg-surface
                  px-4
                  py-3
                  text-left
                  transition-colors
                  hover:bg-surface/80
                  focus-visible:outline-2
                  focus-visible:outline-primary
                "
              >
                <Dumbbell
                  size={20}
                  className="shrink-0 text-primary"
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary">
                    Nuovo esercizio
                  </p>

                  <p className="mt-1 text-xs text-text-secondary">
                    Aggiungi un esercizio al catalogo
                  </p>
                </div>

                <ChevronRight
                  size={18}
                  className="shrink-0 text-text-secondary"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom navigation */}
      <div
        className="
          fixed
          bottom-[calc(12px+env(safe-area-inset-bottom))]
          left-1/2
          z-50
          w-[calc(100%-32px)]
          max-w-99.5
          -translate-x-1/2
        "
      >
        <nav
          aria-label="Navigazione principale"
          className="
            bottom-navigation
            grid
            grid-cols-[1fr_1fr_44px_1fr_1.25fr]
            items-center
            gap-0
            px-2
            py-1.5
          "
        >
          {navigationItems.slice(0, 2).map((item) => (
            <NavigationLink key={item.to} {...item} />
          ))}

          <button
            type="button"
            onClick={() =>
              setIsCreateOpen((current) => !current)
            }
            aria-label={
              isCreateOpen
                ? "Chiudi menu creazione"
                : "Apri menu creazione"
            }
            aria-expanded={isCreateOpen}
            aria-haspopup="dialog"
            className="
              mx-auto
              flex
              size-11
              shrink-0
              items-center
              justify-center
              rounded-full
              bg-primary
              text-app-bg
              transition-transform
              duration-200
              active:scale-95
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-primary
            "
          >
            <Plus
              size={22}
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </button>

          {navigationItems.slice(2).map((item) => (
            <NavigationLink key={item.to} {...item} />
          ))}
        </nav>
      </div>
    </>
  );
}
