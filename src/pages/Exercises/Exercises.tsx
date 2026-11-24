
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import type { ExerciseFilters } from "../../apis/exercise";
import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_OPTIONS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";
import { useExercises } from "../../hooks";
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

    if (!sentinel || !hasMore || isLoading || isLoadingMore || error) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void loadMore();
        }
      },
      {
        rootMargin: "200px",
      },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, error, loadMore]);

  return (
    <div className="mx-auto box-border w-full min-w-0 px-4 pb-36 pt-4 text-text-primary">
      {/* Search and filters */}
      <section
        className="mb-6 min-w-0 space-y-4"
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
          className="scrollbar-hide flex min-w-0 gap-2 overflow-x-auto"
          role="group"
          aria-label="Filtra per tipologia"
        >
          {quickTypes.map((option) => {
            const selected = type === option.value;

            return (
              <button
                key={option.label}
                type="button"
                onClick={() => setType(option.value)}
                aria-pressed={selected}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected
                  ? "bg-primary text-app-bg"
                  : "bg-surface text-text-secondary hover:text-text-primary"
                  }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Active secondary filters */}
        {(muscleGroup || equipment) && (
          <div
            className="flex flex-wrap gap-2"
            aria-label="Filtri attivi"
          >
            {muscleGroup && (
              <button
                type="button"
                onClick={() => setMuscleGroup(undefined)}
                aria-label={`Rimuovi filtro ${MUSCLE_GROUP_LABELS[muscleGroup] ?? muscleGroup
                  }`}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {MUSCLE_GROUP_LABELS[muscleGroup] ?? muscleGroup}
                <X size={13} aria-hidden="true" />
              </button>
            )}

            {equipment && (
              <button
                type="button"
                onClick={() => setEquipment(undefined)}
                aria-label={`Rimuovi filtro ${EQUIPMENT_LABELS[equipment] ?? equipment
                  }`}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {EQUIPMENT_LABELS[equipment] ?? equipment}
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Exercise list */}
      <section className="min-w-0" aria-label="Elenco esercizi">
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
