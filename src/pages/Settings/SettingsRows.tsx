import { ChevronRight, type LucideIcon } from "lucide-react";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { Link } from "react-router-dom";

export const settingsCard = "divide-y divide-border-subtle rounded-card border border-border-subtle bg-surface px-3";
export const settingsHeading = "mb-2 text-sm font-medium text-text-secondary";

type RowContent = { icon: LucideIcon; title: string; subtitle?: string; chevron?: boolean; bareIcon?: boolean };
const rowClass = "flex min-h-16 w-full items-center gap-3 rounded-control py-3 text-left transition-colors hover:bg-surface-elevated/50 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";

function RowContent({ icon: Icon, title, subtitle, chevron = true, bareIcon }: RowContent) {
  return (
    <>
      <span className={`grid shrink-0 place-items-center text-primary ${bareIcon ? "size-5" : "size-11 rounded-control bg-surface-elevated"}`}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium">{title}</span>
        {subtitle && <span className="mt-1 block text-sm text-text-secondary">{subtitle}</span>}
      </span>
      {chevron && <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-text-secondary" />}
    </>
  );
}

export const SettingsAction = forwardRef<HTMLButtonElement, RowContent & ComponentPropsWithoutRef<"button">>(
  function SettingsAction({ icon, title, subtitle, chevron, bareIcon, ...props }, ref) {
    return <button {...props} ref={ref} type="button" className={rowClass}>
      <RowContent {...{ icon, title, subtitle, chevron, bareIcon }} />
    </button>;
  },
);

export function SettingsLink({ to, ...content }: RowContent & { to: string }) {
  return <Link to={to} className={rowClass}><RowContent {...content} /></Link>;
}
