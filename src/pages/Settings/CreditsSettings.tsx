import { ExternalLink, FileText } from "lucide-react";
import type { ReactNode } from "react";
import { photoCredits, resourceLicenses } from "../../data/credits";
import { settingsCard, settingsHeading } from "./SettingsRows";

const rowClass = "flex min-h-16 items-center gap-3 py-3";

function CreditRow({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return <div className={rowClass}>{children}</div>;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className={`${rowClass} rounded-control transition-colors hover:bg-surface-elevated/50 focus-visible:outline-2 focus-visible:outline-primary`}>
      {children}
      <ExternalLink size={16} aria-hidden="true" className="shrink-0 text-text-secondary" />
      <span className="sr-only">Collegamento esterno</span>
    </a>
  );
}

export function CreditsSettings() {
  return (
    <div className="space-y-5 px-4 pt-3 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
      <p className="text-sm text-text-secondary">Un ringraziamento agli autori delle risorse utilizzate in Workouts.</p>

      <section aria-labelledby="photo-credits-heading">
        <h2 id="photo-credits-heading" className={settingsHeading}>Fotografie</h2>
        <ul className={settingsCard}>
          {photoCredits.map(({ id, title, imageSrc, author, source, sourceUrl }) => (
            <li key={id}>
              <CreditRow href={sourceUrl}>
                <img src={imageSrc} alt="" width={52} height={52} decoding="async"
                  className="size-13 shrink-0 rounded-lg bg-surface-elevated object-cover" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-sm text-text-secondary">{author ?? "Attribuzione da verificare"}</p>
                  {source && <p className="text-xs text-primary">{source}</p>}
                </div>
              </CreditRow>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="licenses-heading">
        <h2 id="licenses-heading" className={settingsHeading}>Licenze</h2>
        <ul className={settingsCard}>
          {resourceLicenses.map(({ title, description, url }) => (
            <li key={url}>
              <CreditRow href={url}>
                <FileText size={18} aria-hidden="true" className="shrink-0 text-text-secondary" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{title}</p>
                  <p className="mt-1 text-sm text-text-secondary">{description}</p>
                </div>
              </CreditRow>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
