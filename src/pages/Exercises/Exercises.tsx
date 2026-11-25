
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import type { ExerciseFilters } from "../../apis/exercise";
import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_OPTIONS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";
import { useExercises } from "../../hooks";
import { ExerciseFilterChip } from "../../components/shared/ExerciseFilterChip";
import { ExerciseCard } from "../../components/shared/ExerciseCard";
import { ExerciseSearchBar } from "../../components/shared/ExerciseSearchBar";

const quickTypes = [{ label: "Tutti", value: undefined }, ...EXERCISE_TYPE_OPTIONS];

export function Exercises() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [type, setType] = useState<ExerciseFilters["type"]>();

  const [muscleGroup, setMuscleGroup] =
    useState<ExerciseFilters["muscleGroup"]>();

  const [equipment, setEquipment] =
    useState<ExerciseFilters["equipment"]>();

  const sentinelRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [search]);

  const {
    exercises,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    loadMore,
    refresh,
  } = useExercises({
    search: debouncedSearch,
    type,
    muscleGroup,
    equipment,
  });

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = resultsRef.current;

    if (!root || !sentinel || !hasMore || isLoading || isLoadingMore || error) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          void loadMore();
        }
      },
      {
        root,
        rootMargin: "0px 0px 200px",
      },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [exercises.length, hasMore, isLoading, isLoadingMore, error, loadMore]);

  return (
    <div className="mx-auto flex min-h-0 w-full min-w-0 flex-1 flex-col px-4 pt-4 text-text-primary">
      {/* Search and filters */}
      <section
        className="min-w-0 shrink-0 space-y-2 pb-2"
        aria-label="Ricerca e filtri"
      >
        <ExerciseSearchBar search={search} filters={{ type, muscleGroup, equipment }} onSearch={setSearch}
          onFilters={(value) => {
            setType(value.type);
            setMuscleGroup(value.muscleGroup);
            setEquipment(value.equipment);
          }} />

        {/* Exercise type quick filters */}
        <div
          className="scrollbar-hide flex min-w-0 items-center gap-2 overflow-x-auto py-1"
          role="group"
          aria-label="Filtra per tipologia"
        >
          {quickTypes.map((option) => (
            <ExerciseFilterChip key={option.label} onClick={() => setType(option.value)} aria-pressed={type === option.value}>
              {option.label}
            </ExerciseFilterChip>
          ))}
        </div>

        {/* Active secondary filters */}
        {(muscleGroup || equipment) && (
          <div
            className="flex flex-wrap gap-2"
            aria-label="Filtri attivi"
          >
            {muscleGroup && (
              <ExerciseFilterChip
                onClick={() => setMuscleGroup(undefined)}
                aria-label={`Rimuovi filtro ${MUSCLE_GROUP_LABELS[muscleGroup] ?? muscleGroup
                  }`}
              >
                {MUSCLE_GROUP_LABELS[muscleGroup] ?? muscleGroup}
                <X size={13} aria-hidden="true" />
              </ExerciseFilterChip>
            )}

            {equipment && (
              <ExerciseFilterChip
                onClick={() => setEquipment(undefined)}
                aria-label={`Rimuovi filtro ${EQUIPMENT_LABELS[equipment] ?? equipment
                  }`}
              >
                {EQUIPMENT_LABELS[equipment] ?? equipment}
                <X size={13} aria-hidden="true" />
              </ExerciseFilterChip>
            )}
          </div>
        )}
      </section>

      {/* Exercise list */}
      <section ref={resultsRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain pb-4" aria-label="Elenco esercizi">
        {isLoading ? (
          <p
            role="status"
            className="py-12 text-center text-sm text-text-secondary"
          >
            Caricamento esercizi...
          </p>
        ) : error && exercises.length === 0 ? (
          <div className="py-12 text-center">
            <p role="alert" className="mb-4 text-sm text-text-secondary">
              Impossibile caricare gli esercizi.
            </p>

            <button
              type="button"
              onClick={refresh}
              className="text-sm font-semibold text-primary"
            >
              Riprova
            </button>
          </div>
        ) : exercises.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-surface px-5 py-12 text-center">
            <h2 className="mb-2 text-base font-semibold text-text-primary">
              Nessun esercizio trovato
            </h2>

            <p className="text-sm text-text-secondary">
              Prova a modificare la ricerca o i filtri.
            </p>
          </div>
        ) : (
          <ul className="min-w-0 space-y-3">
            {exercises.map((exercise) => (
              <li key={exercise.id} className="min-w-0">
                <ExerciseCard exercise={exercise} />
              </li>
            ))}
          </ul>
        )}

        {/* Pagination error */}
        {error && exercises.length > 0 && (
          <div className="py-5 text-center">
            <p role="alert" className="mb-2 text-sm text-danger">
              Errore nel caricamento di altri esercizi.
            </p>

            <button
              type="button"
              onClick={() => void loadMore()}
              className="text-sm font-semibold text-primary"
            >
              Riprova
            </button>
          </div>
        )}

        {/* Loading next page */}
        {isLoadingMore && (
          <p
            role="status"
            className="py-6 text-center text-sm text-text-secondary"
          >
            Caricamento altri esercizi...
          </p>
        )}

        {/* Infinite scroll sentinel */}
        <div
          ref={sentinelRef}
          aria-hidden="true"
          className="h-1"
        />
      </section>

    </div>
  );
}
