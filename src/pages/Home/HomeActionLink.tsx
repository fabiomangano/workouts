import { ChevronRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

export function HomeActionLink({ to, icon: Icon, children }: { to: string; icon: LucideIcon; children: string }) {
  return (
    <Link to={to}
      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-control px-3 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary active:bg-white/10 active:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
      <Icon size={16} aria-hidden="true" />
      {children}
      <ChevronRight size={14} className="opacity-75" aria-hidden="true" />
    </Link>
  );
}
