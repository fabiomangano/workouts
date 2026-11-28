import { useId, useState } from "react";
import { ChevronDown, NotebookPen, Pencil, Plus, Trash2, TriangleAlert } from "lucide-react";
import type { AppSettings } from "../../db";
import { Button } from "../../components/shared/Button";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { NumericStepper, NumericValueInput, numericInputClass } from "../../components/shared/NumericStepper";
import { planFieldClass } from "../../components/shared/workout-plan-styles";
import {
  areSetsUniform, changeTrackingMode, createPlannedSet, makeSetsUniform,
  removePlannedSet, updatePlannedTarget, withPlannedSets,
} from "../../domain/exercise-series";
import { lateralities, trackingModes, type PlannedSet, type SetTarget, type TrackingMode } from "../../domain/exercises";
import {
  fieldsByTrackingMode, formatExerciseDuration, formatSetTarget, getTrackingFieldStep,
  lateralityLabels, trackingFieldLabels, trackingModeLabels,
} from "../../utils/format-exercise-sets";
import type { DraftExercise } from "./draft";

type TargetField = (typeof fieldsByTrackingMode)[TrackingMode][number];

export const configurationIconButton = "flex size-11 shrink-0 items-center justify-center rounded-control text-text-secondary focus-visible:outline-2 focus-visible:outline-primary";

const segmentedClass = "grid rounded-control bg-app-bg/80 p-1 text-xs";
function segmentClass(active: boolean) {
  return `min-h-11 min-w-0 rounded-control px-1 font-medium transition-colors motion-reduce:transition-none ${active ? "bg-surface-elevated text-text-primary" : "text-text-secondary hover:text-text-primary"} focus-visible:outline-2 focus-visible:outline-primary`;
}

const sideOptions = { both: "Entrambi", left: "Sinistra", right: "Destra" } as const;
const sides = ["both", "left", "right"] as const;

function fieldValue(target: SetTarget, field: TargetField): number | null {
  if (field === "weightKg") return "weightKg" in target ? target.weightKg : null;
  if (field === "reps" && "reps" in target) return target.reps;
  if (field === "durationSeconds" && "durationSeconds" in target) return target.durationSeconds;
  throw new Error("Campo non disponibile per questa modalità.");
}

function changeField(target: SetTarget, field: TargetField, value: number | null): SetTarget {
  if (field === "weightKg" && "weightKg" in target) return { ...target, weightKg: value };
  if (field === "reps" && "reps" in target && value !== null) return { ...target, reps: value };
  if (field === "durationSeconds" && "durationSeconds" in target && value !== null) return { ...target, durationSeconds: value };
  return target;
}

function fieldLabel(field: TargetField) {
  const { label, unit } = trackingFieldLabels[field];
  return field === "reps" ? label : `${label} (${unit})`;
}

export function ExerciseConfigurationFields({ item, settings, active, onChange }: {
  item: DraftExercise;
  settings: AppSettings;
  active: boolean;
  onChange: (item: DraftExercise) => void;
}) {
  const panelId = useId();
  const { profile } = item;
  const { sets, scope, trackingMode, restSeconds } = profile;
  const first = sets[0].target;
  const fields = fieldsByTrackingMode[trackingMode];
  const uniform = areSetsUniform(sets);
  const [custom, setCustom] = useState(false);
  const personalized = custom || !uniform;
  const [editingProfile, setEditingProfile] = useState(false);
  const [notesOpen, setNotesOpen] = useState(Boolean(item.notes.trim()));
  const [pending, setPending] = useState<"uniform" | TrackingMode>();
  if (!active) return null;
  const conversion = pending && pending !== "uniform" ? changeTrackingMode(profile, pending, settings.defaultReps) : undefined;
  const removed = conversion && (["reps", "durationSeconds", "weightKg"] as const)
    .filter((field) => conversion.removed[field])
    .map((field) => trackingFieldLabels[field].label.toLowerCase());

  function replaceSets(next: readonly PlannedSet[]) {
    onChange({ ...item, profile: withPlannedSets(profile, next) });
  }

  function resizeSets(count: number) {
    const next = [...sets.slice(0, count), ...Array.from(
      { length: Math.max(0, count - sets.length) }, () => createPlannedSet(first),
    )];
    replaceSets(next);
  }

  function selectMode(mode: TrackingMode) {
    if (mode === trackingMode) return;
    const next = changeTrackingMode(profile, mode, settings.defaultReps);
    if (Object.values(next.removed).some(Boolean)) setPending(mode);
    else onChange({ ...item, profile: next.profile });
  }

  function selectUniform(confirmed = false) {
    if (!uniform && !confirmed) {
      setPending("uniform");
      return;
    }
    if (!uniform) replaceSets(makeSetsUniform(sets, first, confirmed).sets);
    setCustom(false);
    setPending(undefined);
  }

  const isUnilateral = scope.laterality === "unilateral";
  const keepTarget = formatSetTarget(first);

  return (
    <div className="@container space-y-4 px-3 pb-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="min-w-0 text-text-secondary">{trackingModeLabels[trackingMode]} · {lateralityLabels[scope.laterality]}</span>
          <button type="button" aria-label="Modifica profilo di esecuzione" aria-controls={`${panelId}-profile`} aria-expanded={editingProfile}
            onClick={() => setEditingProfile(!editingProfile)} className={configurationIconButton}>
            <Pencil size={16} aria-hidden="true" />
          </button>
        </div>
        {editingProfile && (
          <div id={`${panelId}-profile`} className="grid gap-2">
            <div className="grid min-w-0 gap-1 text-xs">
              <label htmlFor={`${panelId}-tracking`}>Misurazione</label>
              <select id={`${panelId}-tracking`} value={trackingMode} className={`${planFieldClass} min-h-11 pr-2`}
                onChange={(event) => selectMode(event.target.value as TrackingMode)}>
                {trackingModes.map((mode) => <option key={mode} value={mode}>{trackingModeLabels[mode]}</option>)}
              </select>
            </div>
            <div className="grid min-w-0 gap-1 text-xs">
              <label htmlFor={`${panelId}-laterality`}>Lateralità</label>
              <select id={`${panelId}-laterality`} value={scope.laterality} className={`${planFieldClass} min-h-11`}
                onChange={(event) => {
                  const laterality = lateralities.find((option) => option === event.target.value);
                  if (!laterality || laterality === scope.laterality) return;
                  onChange({ ...item, profile: { ...profile, scope: laterality === "unilateral" ? { laterality, sides: "both" } : { laterality } } });
                }}>
                {lateralities.map((option) => <option key={option} value={option}>{lateralityLabels[option]}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {isUnilateral && (
        <div className="space-y-1">
          <p id={`${panelId}-sides`} className="text-xs text-text-secondary">Lati da eseguire</p>
          <div role="group" aria-labelledby={`${panelId}-sides`} className={`${segmentedClass} grid-cols-3`}>
            {sides.map((side) => <button key={side} type="button" aria-pressed={scope.sides === side} className={segmentClass(scope.sides === side)}
              onClick={() => onChange({ ...item, profile: { ...profile, scope: { laterality: "unilateral", sides: side } } })}>
              {sideOptions[side]}
            </button>)}
          </div>
        </div>
      )}

      <div role="group" aria-label={`Modalità serie per ${item.exercise.name}`} className={`${segmentedClass} grid-cols-2`}>
        <button type="button" aria-pressed={!personalized} className={segmentClass(!personalized)} onClick={() => selectUniform()}>Uniformi</button>
        <button type="button" aria-pressed={personalized} className={segmentClass(personalized)} onClick={() => setCustom(true)}>Personalizzate</button>
      </div>

      <div className="grid grid-cols-1 gap-3 @min-[17rem]:grid-cols-2">
        <NumericStepper label="Serie" value={sets.length} minimum={1} maximum={999} accentPlus
          onCommit={(count) => { if (count !== null) resizeSets(count); }}
          onMinus={() => resizeSets(sets.length - 1)} onPlus={() => resizeSets(sets.length + 1)} />
        {!personalized && fields.map((field) => {
          const value = fieldValue(first, field);
          const min = field === "durationSeconds" ? 1 : 0;
          const step = getTrackingFieldStep(field, settings);
          const update = (next: number | null) => replaceSets(
            makeSetsUniform(sets, changeField(first, field, next)).sets,
          );
          return <NumericStepper key={field} label={fieldLabel(field)} value={value} minimum={min} decimal={field === "weightKg"} accentPlus
            onCommit={update} onMinus={() => update(field === "weightKg" && value === 0 ? null : Math.max(min, (value ?? 0) - step))}
            onPlus={() => update((value ?? 0) + step)} />;
        })}
        <div className={!personalized && fields.length === 1 ? "@min-[17rem]:col-span-2" : undefined}>
          <NumericStepper label="Recupero (s)" value={restSeconds} accentPlus
            onCommit={(value) => { if (value !== null) onChange({ ...item, profile: { ...profile, restSeconds: value } }); }}
            onMinus={() => onChange({ ...item, profile: { ...profile, restSeconds: Math.max(0, restSeconds - getTrackingFieldStep("restSeconds", settings)) } })}
            onPlus={() => onChange({ ...item, profile: { ...profile, restSeconds: restSeconds + getTrackingFieldStep("restSeconds", settings) } })} />
        </div>
      </div>

      {personalized && (
        <div className="space-y-1">
          <table className="w-full table-fixed border-separate border-spacing-y-2 text-center">
            <colgroup><col className="w-7" />{fields.map((field) => <col key={field} />)}<col className="w-11" /></colgroup>
            <thead className="text-xs text-text-secondary"><tr>
              <th scope="col">#</th>
              {fields.map((field) => <th key={field} scope="col" className="break-words">{fieldLabel(field)}</th>)}
              <th scope="col"><span className="sr-only">Azioni</span></th>
            </tr></thead>
            <tbody>{sets.map(({ id, target }, index) => (
              <tr key={id}>
                <th scope="row" className="text-sm font-medium">{index + 1}</th>
                {fields.map((field) => <td key={field} className="px-1">
                  <NumericValueInput label={`${trackingFieldLabels[field].label} serie ${index + 1}`}
                    value={fieldValue(target, field)} minimum={field === "durationSeconds" ? 1 : 0} decimal={field === "weightKg"}
                    onCommit={(value) => replaceSets(updatePlannedTarget(sets, id, changeField(target, field, value)))}
                    className={`${numericInputClass} rounded-control bg-surface-elevated`} />
                </td>)}
                <td><button type="button" disabled={sets.length === 1} aria-label={`Rimuovi serie ${index + 1}`}
                  className={`${configurationIconButton} hover:text-danger disabled:opacity-30`}
                  onClick={() => replaceSets(removePlannedSet(sets, id))}><Trash2 size={16} aria-hidden="true" /></button></td>
              </tr>
            ))}</tbody>
          </table>
          <Button variant="header-action" className="min-h-11" disabled={sets.length >= 999} onClick={() => resizeSets(sets.length + 1)}>
            <Plus aria-hidden="true" />Aggiungi serie
          </Button>
        </div>
      )}

      {isUnilateral && scope.sides === "both" && <p className="text-xs text-text-secondary">
        I target valgono per ciascun lato.{restSeconds > 0 && " Il recupero è previsto dopo entrambi i lati."}
      </p>}

      <div className="border-t border-border-subtle pt-1">
        <button type="button" aria-expanded={notesOpen} aria-controls={`${panelId}-notes`} onClick={() => setNotesOpen(!notesOpen)}
          className="flex min-h-11 w-full items-center gap-2 rounded-control text-left text-sm text-text-secondary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-primary">
          <NotebookPen size={16} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1">{item.notes.trim() ? "Modifica note" : "Aggiungi note"}
            {item.notes.trim() && !notesOpen && <span className="line-clamp-2 block text-xs">{item.notes}</span>}
          </span>
          {notesOpen ? <ChevronDown size={16} aria-hidden="true" className="rotate-180" /> : <Plus size={16} aria-hidden="true" />}
        </button>
        {notesOpen && <div id={`${panelId}-notes`} className="grid gap-2 pt-2 text-xs">
          <label htmlFor={`${panelId}-note-field`}>Note</label>
          <textarea id={`${panelId}-note-field`} className={planFieldClass} rows={2} value={item.notes}
            onChange={(event) => onChange({ ...item, notes: event.target.value })} />
        </div>}
      </div>

      <ConfirmationSheet open={pending !== undefined} variant="warning" icon={TriangleAlert}
        title={conversion ? "Cambiare misurazione?" : "Uniformare le serie?"}
        description={conversion
          ? `Verranno rimossi dalle serie i valori di ${removed?.join(", ")}.`
          : `Tutte le serie useranno il target della prima serie (${keepTarget}). I valori personalizzati verranno sostituiti.`}
        information={conversion && (
          conversion.removed.reps && "durationSeconds" in conversion.defaults ? `La durata iniziale sarà di ${formatExerciseDuration(conversion.defaults.durationSeconds)} per serie.`
            : conversion.removed.durationSeconds && "reps" in conversion.defaults ? `Ogni serie partirà da ${conversion.defaults.reps} ripetizioni.`
              : "Gli altri valori rimarranno disponibili."
        )}
        confirmLabel={conversion ? "Cambia misurazione" : "Uniforma serie"} cancelLabel="Annulla"
        onCancel={() => setPending(undefined)}
        onConfirm={() => {
          if (conversion) { onChange({ ...item, profile: conversion.profile }); setPending(undefined); }
          else selectUniform(true);
        }} />
    </div>
  );
}
