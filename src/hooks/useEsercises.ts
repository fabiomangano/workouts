
import { useCallback, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { exerciseApi, type ExerciseFilters } from "../apis/exercise";
import type { Exercise } from "../db";

const PAGE_SIZE = 20;

interface UseExercisesResult {
  exercises: Exercise[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  hasExercises: boolean;
  error: Error | null;
  loadMore: () => Promise<void>;
  refresh: () => void;
}

interface PaginationState {
  filterKey: string;
  limit: number;
}

export function useExercises(
  filters: ExerciseFilters = {},
): UseExercisesResult {
  const { search, type, muscleGroup, equipment } = filters;

  const filterKey = JSON.stringify([
    search?.trim().toLocaleLowerCase() ?? "",
    type ?? "",
    muscleGroup ?? "",
    equipment ?? "",
  ]);

  const [pagination, setPagination] = useState<PaginationState>({
    filterKey,
    limit: PAGE_SIZE,
  });

  const [revision, setRevision] = useState(0);

  // When filters change, use the initial page size immediately.
  // No effect or additional render is required.
  const limit =
    pagination.filterKey === filterKey
      ? pagination.limit
      : PAGE_SIZE;

  const page = useLiveQuery(
    () =>
      exerciseApi.getPage({
        filters: { search, type, muscleGroup, equipment },
        offset: 0,
        limit,
      }),
    [filterKey, limit, revision],
  );

  const loadMore = useCallback(async () => {
    if (!page?.hasMore) {
      return;
    }

    setPagination((current) => ({
      filterKey,
      limit:
        current.filterKey === filterKey
          ? current.limit + PAGE_SIZE
          : PAGE_SIZE * 2,
    }));
  }, [filterKey, page?.hasMore]);

  const refresh = useCallback(() => {
    setRevision((current) => current + 1);
  }, []);

  return {
    exercises: page?.items ?? [],
    isLoading: page === undefined,
    isLoadingMore: false,
    hasMore: page?.hasMore ?? false,
    hasExercises: page?.hasExercises ?? false,
    error: null,
    loadMore,
    refresh,
  };
}
