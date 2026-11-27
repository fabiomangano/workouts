import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import type { Exercise } from "../../db";
import { matchesExerciseFilters, type ExerciseFilters } from "../../apis/exercise";
import { useExercises } from "../../hooks/useEsercises";
import { ExerciseFilterChip } from "../../components/shared/ExerciseFilterChip";
import { ExerciseCard } from "../../components/shared/ExerciseCard";
import { EmptyState } from "../../components/shared/EmptyState";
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
            <ExerciseFilterChip key={String(only)} aria-pressed={selectedOnly === only} onClick={() => setSelectedOnly(only)}>
              {only ? `Selezionati (${selected.length})` : "Tutti"}
            </ExerciseFilterChip>
          ))}
        </div>
      </div>
      <div ref={resultsRef} data-form-scroll className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-2">
        {!selectedOnly && isLoading ? <p role="status" className="text-sm text-text-secondary">Caricamento esercizi…</p> : (
          <>
            {visible.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} selected={selected.some((item) => item.id === exercise.id)} onSelect={() => onSelect(exercise)} />)}
            {visible.length === 0 && <EmptyState layout="inline" icon={<Search aria-hidden="true" />}
              title={selectedOnly ? "Nessun esercizio selezionato" : "Nessun risultato"}
              description={selectedOnly ? "Seleziona un esercizio dalla lista completa." : "Prova a modificare la ricerca o i filtri."} />}
            {!selectedOnly && hasMore && <div ref={sentinelRef} aria-hidden="true" className="h-px" />}
          </>
        )}
      </div>
    </div>
  );
}
