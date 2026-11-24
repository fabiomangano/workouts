import { useEffect, useRef, useState } from "react";
import { Check, Dumbbell, Search } from "lucide-react";
import type { Exercise } from "../../db";
import { MUSCLE_GROUP_LABELS } from "../../constants/exercise";
import { useExercises } from "../../hooks/useEsercises";
import { useExerciseImage } from "../../hooks/useExerciseImage";
import { planFieldClass, workoutRowClass } from "../../components/shared/workout-plan-styles";

function ExerciseOption({ exercise, selected, onSelect }: {
  exercise: Exercise;
  selected: boolean;
  onSelect: () => void;
}) {
  const image = useExerciseImage(exercise.imageId);
  return (
    <button type="button" aria-pressed={selected} onClick={onSelect}
      className={`${workoutRowClass} w-full border border-border-subtle bg-surface`}>
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-elevated">
        {image ? <img src={image} alt="" className="size-full object-cover" /> : <Dumbbell size={18} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{exercise.name}</span>
        <span className="block text-xs text-text-secondary">{MUSCLE_GROUP_LABELS[exercise.muscleGroup] ?? exercise.muscleGroup}</span>
      </span>
      <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${selected ? "border-primary bg-primary text-app-bg" : "border-text-secondary"}`}>
        {selected && <Check size={16} />}
      </span>
    </button>
  );
}

export function ExerciseSelectionStep({ selected, onSelect }: {
  selected: Exercise[];
  onSelect: (exercise: Exercise) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>();
  const resultsRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const selectedOnly = filter === "selected";
  const { exercises, isLoading, hasMore, loadMore } = useExercises({ search, muscleGroup: selectedOnly ? undefined : filter });
  const query = search.trim().toLocaleLowerCase();
  const visible = selectedOnly
    ? selected.filter((exercise) => exercise.name.toLocaleLowerCase().includes(query))
    : exercises;

  useEffect(() => {
    const root = resultsRef.current;
    const sentinel = sentinelRef.current;
    if (selectedOnly || isLoading || !hasMore || !root || !sentinel) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void loadMore();
    }, { root, rootMargin: "0px 0px 200px" });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [exercises.length, filter, hasMore, isLoading, loadMore, search, selectedOnly]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 space-y-2 pb-2">
        <label className="relative block">
          <span className="sr-only">Cerca esercizio</span>
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input type="search" placeholder="Cerca esercizio" value={search} onChange={(event) => setSearch(event.target.value)} className={`${planFieldClass} pl-10`} />
        </label>
        <div aria-label="Filtri esercizi" role="group" className="scrollbar-hide flex gap-2 overflow-x-auto px-1 py-1">
          {[[undefined, "Tutti"] as const, ["selected", "Selezionati"], ...Object.entries(MUSCLE_GROUP_LABELS)].map(([key, label]) => (
            <button key={label} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
              className={`min-h-10 shrink-0 rounded-full border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary ${filter === key ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-secondary"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div ref={resultsRef} data-form-scroll className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-2">
        {!selectedOnly && isLoading ? <p role="status" className="text-sm text-text-secondary">Caricamento esercizi…</p> : (
          <>
            {visible.map((exercise) => <ExerciseOption key={exercise.id} exercise={exercise} selected={selected.some((item) => item.id === exercise.id)} onSelect={() => onSelect(exercise)} />)}
            {visible.length === 0 && <p className="text-sm text-text-secondary">Nessun esercizio trovato.</p>}
            {!selectedOnly && hasMore && <div ref={sentinelRef} aria-hidden="true" className="h-px" />}
          </>
        )}
      </div>
    </div>
  );
}
