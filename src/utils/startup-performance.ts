const prefix = "workouts.startup.";
// The HTML bootstrap opts in before the module graph evaluates.
const enabled = typeof window !== "undefined" &&
  performance.getEntriesByName(prefix + "html-inline", "mark").length > 0;
const firstMarks = new Map<string, number>();

export function startupMark(name: string): number | undefined {
  if (!enabled) return;
  return performance.mark(prefix + name).startTime;
}

export function startupFirstMark(name: string): number | undefined {
  if (!enabled) return;
  if (!firstMarks.has(name)) firstMarks.set(name, performance.mark(prefix + name).startTime);
  return firstMarks.get(name);
}

export function startupMeasure(name: string, start: number | undefined, end?: number) {
  if (enabled && start !== undefined) {
    performance.measure(prefix + name, { start, end: end ?? performance.now() });
  }
}

export function startupMeasureFrom(name: string, mark: string) {
  if (!enabled) return;
  const start = performance.getEntriesByName(prefix + mark, "mark")[0]?.startTime;
  startupMeasure(name, start);
}
