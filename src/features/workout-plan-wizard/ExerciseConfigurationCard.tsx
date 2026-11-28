import type { ReactNode } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import type { AppSettings } from "../../db";
import { ExerciseTypeIcon } from "../../components/shared/ExerciseTypeIcon";
import { workoutRowClass } from "../../components/shared/workout-plan-styles";
import { useExerciseImage } from "../../hooks/useExerciseImage";
import { formatExerciseDuration, formatPlannedSets } from "../../utils/format-exercise-sets";
import { configurationIconButton, ExerciseConfigurationFields } from "./ExerciseConfigurationFields";
import type { DraftExercise } from "./draft";

export function ExerciseConfigurationCard({ item, settings, expanded = true, onExpand, onChange, onRemove, reorderHandle }: {
  item: DraftExercise;
  settings: AppSettings;
  expanded?: boolean;
  onExpand?: () => void;
  onChange: (value: DraftExercise) => void;
  onRemove?: () => void;
  reorderHandle?: ReactNode;
}) {
  const image = useExerciseImage(item.exercise.imageId);
  const { sets, scope, restSeconds } = item.profile;
  const panelId = `configure-${item.exercise.id}`;
  const row = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-elevated text-text-primary">
        {image ? <img src={image} alt="" className="size-full object-cover" /> : <ExerciseTypeIcon type={item.exercise.type} size={18} />}
      </span>
      <span className="block min-w-0 flex-1">
        <span className="block break-words text-base font-semibold">{item.exercise.name}</span>
        {item.exercise.isArchived && <span className="block text-xs text-text-secondary">Non più nel catalogo</span>}
        <span className="block break-words text-xs text-text-secondary">
          {formatPlannedSets(sets, scope)} · recupero {formatExerciseDuration(restSeconds)}
        </span>
      </span>
    </>
  );

  return (
    <article className="rounded-card border border-border-subtle bg-surface">
      <div className="flex items-center pr-1">
        {!onExpand || reorderHandle ? (
          <div className={`${workoutRowClass} flex-1`}>{row}</div>
        ) : (
          <button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={onExpand} className={`${workoutRowClass} flex-1`}>
            {row}
            <ChevronDown size={18} aria-hidden="true" className={expanded ? "shrink-0 rotate-180 text-primary" : "shrink-0 text-text-secondary"} />
          </button>
        )}
        {reorderHandle ?? (onRemove && (
          <button type="button" aria-label={`Rimuovi ${item.exercise.name}`} onClick={onRemove}
            className={`${configurationIconButton} hover:text-danger`}>
            <Trash2 size={18} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div id={panelId} hidden={!expanded}>
        <ExerciseConfigurationFields item={item} settings={settings} active={expanded} onChange={onChange} />
      </div>
    </article>
  );
}
