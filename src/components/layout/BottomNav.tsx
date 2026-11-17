
import {
  Dumbbell,
  House,
  ListChecks,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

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
    icon: ListChecks,
  },
  {
    to: "/workout-plans",
    label: "Schede",
    icon: Dumbbell,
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

  return (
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
          onClick={() => navigate("/workout-plans/new")}
          aria-label="Crea una nuova scheda"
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
  );
}
