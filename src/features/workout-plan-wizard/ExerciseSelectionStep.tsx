import { useEffect, useRef, useState } from "react";
import type { Exercise } from "../../db";
import { matchesExerciseFilters, type ExerciseFilters } from "../../apis/exercise";
import { useExercises } from "../../hooks/useEsercises";
import { ExerciseCard } from "../../components/shared/ExerciseCard";
import { ExerciseSearchBar } from "../../components/shared/ExerciseSearchBar";

export function ExerciseSelectionStep({ selected, onSelect }: {
  selected: Exercise[];
  onSelect: (exercise: Exercise) => void;
}) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Omit<ExerciseFilters, "search">>({});
  const [selectedOnly, setSelectedOnly] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const query = { search, ...filters };
  const { exercises, isLoading, hasMore, loadMore } = useExercises(query);
  const visible = selectedOnly ? selected.filter(matchesExerciseFilters(query)) : exercises;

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
  }, [exercises.length, hasMore, isLoading, loadMore, selectedOnly]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 space-y-2 pb-2">
        <ExerciseSearchBar search={search} filters={filters} onSearch={setSearch} onFilters={setFilters} />
        <div aria-label="Vista esercizi" role="group" className="flex items-center gap-2 py-1">
          {[false, true].map((only) => (
            <button key={String(only)} type="button" aria-pressed={selectedOnly === only} onClick={() => setSelectedOnly(only)}
              className={`min-h-9 rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary ${selectedOnly === only ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-secondary"}`}>
              {only ? `Selezionati (${selected.length})` : "Tutti"}
            </button>
          ))}
        </div>
      </div>
      <div ref={resultsRef} data-form-scroll className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-2">
        {!selectedOnly && isLoading ? <p role="status" className="text-sm text-text-secondary">Caricamento esercizi…</p> : (
          <>
            {visible.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} selected={selected.some((item) => item.id === exercise.id)} onSelect={() => onSelect(exercise)} />)}
            {visible.length === 0 && <p className="text-sm text-text-secondary">Nessun esercizio trovato.</p>}
            {!selectedOnly && hasMore && <div ref={sentinelRef} aria-hidden="true" className="h-px" />}
          </>
        )}
      </div>
    </div>
  );
}
