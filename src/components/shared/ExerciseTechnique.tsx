import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ListOrdered, TriangleAlert, X } from "lucide-react";
import type { Technique } from "../../utils/exercise-technique";

function TechniqueDisclosure({ title, icon, defaultOpen = false, children }: {
  title: string;
  icon: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}
          className="flex min-h-11 w-full items-center gap-2 rounded-control text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary">
          {icon}
          {title}
          <ChevronDown size={15} className={`ml-auto shrink-0 text-text-secondary motion-safe:transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </h3>
      <div id={panelId} hidden={!open} className="pb-3 text-sm text-text-secondary">
        {children}
      </div>
    </div>
  );
}

export function ExerciseTechnique({ exercise, layout = "plain" }: { exercise: Technique; layout?: "plain" | "detail" }) {
  const description = exercise.description?.trim();
  const instructions = exercise.instructions?.map((item) => item.trim()).filter(Boolean) ?? [];
  const mistakes = exercise.commonMistakes?.map((item) => item.trim()).filter(Boolean) ?? [];

  if (layout === "detail") {
    return (
      <>
        {description && (
          <section className="space-y-2">
            <h2 className="text-base font-semibold">Panoramica</h2>
            <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-text-secondary">{description}</p>
          </section>
        )}
        {(instructions.length > 0 || mistakes.length > 0) && (
          <section className="space-y-2">
            <h2 className="text-base font-semibold">Tecnica di esecuzione</h2>
            <div className="divide-y divide-border-subtle rounded-card border border-border-subtle bg-surface px-3">
              {instructions.length > 0 && (
                <TechniqueDisclosure title="Come si esegue" defaultOpen
                  icon={<ListOrdered size={16} className="shrink-0 text-primary" aria-hidden="true" />}>
                  <ol role="list" className="space-y-2">
                    {instructions.map((item, index) => (
                      <li key={`${index}-${item}`} className="flex items-start gap-2">
                        <span aria-hidden="true" className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary/10 px-1 text-xs font-medium text-primary tabular-nums">
                          {index + 1}
                        </span>
                        <span className="min-w-0 wrap-anywhere whitespace-pre-wrap">{item}</span>
                      </li>
                    ))}
                  </ol>
                </TechniqueDisclosure>
              )}
              {mistakes.length > 0 && (
                <TechniqueDisclosure title="Errori comuni"
                  icon={<TriangleAlert size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />}>
                  <ul role="list" className="space-y-2">
                    {mistakes.map((item, index) => (
                      <li key={`${index}-${item}`} className="flex items-start gap-2">
                        <X size={13} className="mt-1 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 wrap-anywhere whitespace-pre-wrap">{item}</span>
                      </li>
                    ))}
                  </ul>
                </TechniqueDisclosure>
              )}
            </div>
          </section>
        )}
      </>
    );
  }

  return (
    <div className="space-y-3 text-sm text-text-secondary">
      {description && (
        <section className="space-y-1">
          <h3 className="font-semibold text-text-primary">Descrizione</h3>
          <p className="whitespace-pre-wrap">{description}</p>
        </section>
      )}
      {instructions.length > 0 && (
        <section className="space-y-1">
          <h3 className="font-semibold text-text-primary">Istruzioni di esecuzione</h3>
          <ol className="list-decimal space-y-1 ps-5">
            {instructions.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
          </ol>
        </section>
      )}
      {mistakes.length > 0 && (
        <section className="space-y-1">
          <h3 className="font-semibold text-text-primary">Errori comuni</h3>
          <ul className="list-disc space-y-1 ps-5">
            {mistakes.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
