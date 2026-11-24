import { useRef, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { ExerciseFilters } from "../../apis/exercise";
import { ExerciseFiltersSheet } from "./ExerciseFiltersSheet";

type CatalogFilters = Omit<ExerciseFilters, "search">;

export function ExerciseSearchBar({ search, filters, onSearch, onFilters }: {
  search: string;
  filters: CatalogFilters;
  onSearch: (value: string) => void;
  onFilters: (value: CatalogFilters) => void;
}) {
  const filterButton = useRef<HTMLButtonElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const count = Number(Boolean(filters.type)) + Number(Boolean(filters.muscleGroup)) + Number(Boolean(filters.equipment));

  return (
    <div className="flex min-w-0 items-stretch gap-2">
      <label className="relative block min-w-0 flex-1">
        <span className="sr-only">Cerca esercizi</span>
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
        <input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Cerca esercizio..."
          className="block min-h-12 w-full min-w-0 rounded-control border border-border-subtle bg-surface py-2 pl-11 pr-4 text-base text-text-primary outline-none placeholder:text-text-secondary/70 focus:border-primary" />
      </label>
      <button ref={filterButton} type="button" aria-haspopup="dialog" aria-expanded={filtersOpen}
        aria-label={count ? `Filtri, ${count} attivi` : "Filtri"}
        onClick={(event) => {
          // Dismiss the iOS keyboard before the bottom sheet takes focus.
          if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
          event.currentTarget.focus({ preventScroll: true });
          setFiltersOpen(true);
        }}
        className={`flex min-w-12 shrink-0 items-center justify-center gap-1 rounded-control border bg-surface px-3 focus-visible:outline-2 focus-visible:outline-primary ${count ? "border-primary text-primary" : "border-border-subtle text-text-secondary"}`}>
        <SlidersHorizontal size={19} aria-hidden="true" />
        {count > 0 && <span aria-hidden="true" className="text-xs font-semibold">{count}</span>}
      </button>
      {filtersOpen && <ExerciseFiltersSheet filters={filters} onClose={() => setFiltersOpen(false)} onFocusReturn={() => filterButton.current?.focus({ preventScroll: true })} onApply={(value) => {
        onFilters(value);
        setFiltersOpen(false);
      }} />}
    </div>
  );
}
