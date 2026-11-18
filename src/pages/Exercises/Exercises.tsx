
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { SlidersHorizontal, X } from "lucide-react";

import type { ExerciseFilters } from "../../apis/exercise";
import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_LABELS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";
import { useExercises } from "../../hooks";
import { ExerciseFiltersSheet } from "./ExerciseFiltersSheet";




const EXERCISE_TYPES = [
  { label: "Tutti", value: undefined },
  { label: "Forza", value: "strength" },
  { label: "Mobilità", value: "mobility" },
  { label: "Stretching", value: "stretching" },
] as const;

export function Exercises() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [type, setType] = useState<ExerciseFilters["type"]>();

  const [muscleGroup, setMuscleGroup] =
    useState<ExerciseFilters["muscleGroup"]>();

  const [equipment, setEquipment] =
    useState<ExerciseFilters["equipment"]>();

  const [filtersOpen, setFiltersOpen] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);

  const activeSecondaryFiltersCount =
    Number(muscleGroup !== undefined) +
    Number(equipment !== undefined);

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
        {/* Search and filter button */}
        <div className="flex min-w-0 items-stretch gap-2">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Cerca esercizi</span>

            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cerca un esercizio..."
              className="block w-full min-w-0 rounded-control border border-border-subtle bg-surface py-3 pl-11 pr-4 text-base font-normal text-text-primary outline-none transition-colors placeholder:font-normal placeholder:text-text-secondary/70 focus:border-primary"
            />
          </label>

          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-haspopup="dialog"
            aria-label={
              activeSecondaryFiltersCount > 0
                ? `Filtri, ${activeSecondaryFiltersCount} attivi`
                : "Filtri"
            }
            className={`flex shrink-0 items-center justify-center gap-1.5 rounded-control border px-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              activeSecondaryFiltersCount > 0
                ? "border-primary text-primary"
                : "border-border-subtle bg-surface text-text-secondary hover:text-text-primary"
            }`}
          >
            <SlidersHorizontal size={19} aria-hidden="true" />

            {activeSecondaryFiltersCount > 0 && (
              <span className="text-xs font-semibold">
                {activeSecondaryFiltersCount}
              </span>
            )}
          </button>
        </div>

        {/* Exercise type quick filters */}
        <div
          className="scrollbar-hide flex min-w-0 gap-2 overflow-x-auto"
          role="group"
          aria-label="Filtra per tipologia"
        >
          {EXERCISE_TYPES.map((option) => {
            const selected = type === option.value;

            return (
              <button
                key={option.label}
                type="button"
                onClick={() => setType(option.value)}
                aria-pressed={selected}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  selected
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
                aria-label={`Rimuovi filtro ${
                  MUSCLE_GROUP_LABELS[muscleGroup] ?? muscleGroup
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
                aria-label={`Rimuovi filtro ${
                  EQUIPMENT_LABELS[equipment] ?? equipment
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
                <Link
                  to={`/exercises/${exercise.id}`}
                  className="group flex w-full min-w-0 items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface px-4 py-4 transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold text-text-primary">
                      {exercise.name}
                    </h2>

                    <p className="mt-1.5 truncate text-xs text-text-secondary">
                      {MUSCLE_GROUP_LABELS[exercise.muscleGroup] ??
                        exercise.muscleGroup}
                      {exercise.equipment
                        ? ` · ${
                            EQUIPMENT_LABELS[exercise.equipment] ??
                            exercise.equipment
                          }`
                        : ""}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden text-xs font-semibold tracking-wide text-text-secondary min-[360px]:inline">
                      {EXERCISE_TYPE_LABELS[exercise.type]}
                    </span>

                    <svg
                      aria-hidden="true"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-text-secondary transition-colors group-hover:text-primary"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </div>
                </Link>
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

      {/* Bottom sheet */}
      <ExerciseFiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        type={type}
        onTypeChange={setType}
        muscleGroup={muscleGroup}
        onMuscleGroupChange={setMuscleGroup}
        equipment={equipment}
        onEquipmentChange={setEquipment}
      />
    </div>
  );
}
