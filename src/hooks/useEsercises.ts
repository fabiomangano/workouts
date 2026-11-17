import { useCallback, useEffect, useRef, useState } from "react";
import { exerciseApi, type ExerciseFilters } from "../apis/exercise";
import type { Exercise } from "../db";

const PAGE_SIZE = 20;

type LoadingStatus = "initial" | "more" | "idle";

interface ExercisesState {
  exercises: Exercise[];
  status: LoadingStatus;
  hasMore: boolean;
  error: Error | null;
}

interface UseExercisesResult {
  exercises: Exercise[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: Error | null;
  loadMore: () => Promise<void>;
  refresh: () => void;
}

const INITIAL_STATE: ExercisesState = {
  exercises: [],
  status: "initial",
  hasMore: true,
  error: null,
};

export function useExercises(
  filters: ExerciseFilters = {},
): UseExercisesResult {
  const { search, type, muscleGroup, equipment } = filters;

  const [state, setState] = useState<ExercisesState>(INITIAL_STATE);
  const [revision, setRevision] = useState(0);

  const offsetRef = useRef(0);
  const requestIdRef = useRef(0);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);

  const fetchPage = useCallback(
    async (reset: boolean) => {
      if (!reset && (loadingRef.current || !hasMoreRef.current)) {
        return;
      }

      const requestId = ++requestIdRef.current;
      const offset = reset ? 0 : offsetRef.current;

      loadingRef.current = true;

      if (reset) {
        offsetRef.current = 0;
        hasMoreRef.current = true;

        setState(INITIAL_STATE);
      } else {
        setState((current) => ({
          ...current,
          status: "more",
          error: null,
        }));
      }

      try {
        const page = await exerciseApi.getPage({
          filters: { search, type, muscleGroup, equipment },
          offset,
          limit: PAGE_SIZE,
        });

        if (requestId !== requestIdRef.current) {
          return;
        }

        offsetRef.current = offset + page.items.length;
        hasMoreRef.current = page.hasMore;

        setState((current) => ({
          exercises: reset ? page.items : [...current.exercises, ...page.items],
          status: "idle",
          hasMore: page.hasMore,
          error: null,
        }));
      } catch (cause) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setState((current) => ({
          ...current,
          status: "idle",
          error:
            cause instanceof Error
              ? cause
              : new Error("Failed to load exercises"),
        }));
      } finally {
        if (requestId === requestIdRef.current) {
          loadingRef.current = false;
        }
      }
    },
    [search, type, muscleGroup, equipment],
  );

  useEffect(() => {
    void fetchPage(true);

    return () => {
      requestIdRef.current += 1;
      loadingRef.current = false;
    };
  }, [fetchPage, revision]);

  const loadMore = useCallback(async () => {
    await fetchPage(false);
  }, [fetchPage]);

  const refresh = useCallback(() => {
    setRevision((current) => current + 1);
  }, []);

  return {
    exercises: state.exercises,
    isLoading: state.status === "initial",
    isLoadingMore: state.status === "more",
    hasMore: state.hasMore,
    error: state.error,
    loadMore,
    refresh,
  };
}
