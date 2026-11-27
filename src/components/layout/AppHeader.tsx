import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Plus, Settings, X } from "lucide-react";
import { AppLogo } from "./AppLogo";
import { Button } from "../shared/Button";

const backClassName = "-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const borderedActionClass = "inline-flex h-11 shrink-0 items-center justify-center rounded-control border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

interface AppHeaderProps {
  title: string;
  brand?: boolean;
  actions?: ReactNode;
  backTo?: string;
  closeTo?: string;
  onBack?: () => void;
  navigationDisabled?: boolean;
  overlay?: boolean;
  sticky?: boolean;
  showMenu?: boolean;
  createAction?: { to: string; returnTo: string; label: string };
  showSettings?: boolean;
  onMenuClick?: () => void;
}

export function AppHeader({
  title,
  brand = false,
  actions,
  backTo,
  closeTo,
  onBack,
  navigationDisabled = false,
  overlay = false,
  sticky = false,
  showMenu = false,
  createAction,
  showSettings = false,
  onMenuClick,
}: AppHeaderProps) {
  return (
    <header
      className={`z-20 flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-[calc(0px+env(safe-area-inset-top))] ${overlay
          ? "relative bg-transparent"
          : sticky
            ? "sticky top-0 bg-app-bg"
            : "relative bg-app-bg"
        }`}
    >
      <div className="flex min-w-0 items-center gap-1">
        {onBack ? (
          <button
            type="button"
            aria-label="Torna indietro"
            disabled={navigationDisabled}
            onClick={onBack}
            className={backClassName}
          >
            <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        ) : (
          backTo && (
            <Link
              to={backTo}
              aria-label="Torna indietro"
              className={backClassName}
            >
              <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
            </Link>
          )
        )}

        {brand && <AppLogo size={28} className="shrink-0" />}
        <h1 className="min-w-0 truncate text-lg font-bold tracking-tight text-text-primary">
          {title}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {actions}
        {closeTo && (
          <Link
            to={closeTo}
            replace
            aria-label="Chiudi"
            aria-disabled={navigationDisabled || undefined}
            onClick={navigationDisabled ? (event) => event.preventDefault() : undefined}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-white/10 hover:text-primary active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X size={23} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        )}
        {createAction && (
          <Button
            variant="header-action"
            to={createAction.to}
            state={{ returnTo: createAction.returnTo }}
          >
            <Plus aria-hidden="true" />
            {createAction.label}
          </Button>
        )}

        {showSettings && (
          <Link
            to="/settings"
            aria-label="Apri impostazioni"
            title="Impostazioni"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-white/10 hover:text-primary active:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:active:scale-95 motion-reduce:transition-none"
          >
            <Settings size={23} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        )}

        {showMenu && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Apri menu di navigazione"
            aria-haspopup="dialog"
            className={`${borderedActionClass} w-11 hover:text-primary`}
          >
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
