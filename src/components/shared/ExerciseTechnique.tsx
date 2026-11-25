import type { Technique } from "../../utils/exercise-technique";

export function ExerciseTechnique({ exercise }: { exercise: Technique }) {
  const description = exercise.description?.trim();
  const instructions = exercise.instructions?.map((item) => item.trim()).filter(Boolean) ?? [];
  const mistakes = exercise.commonMistakes?.map((item) => item.trim()).filter(Boolean) ?? [];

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
