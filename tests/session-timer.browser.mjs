import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer } from "vite";

let server;
let origin;
const startedAt = Date.parse("2026-11-28T09:00:00Z");

before(async () => {
  server = await createServer({ server: { host: "127.0.0.1", port: 0, hmr: false } });
  await server.listen();
  origin = server.resolvedUrls.local[0];
});
after(async () => { await server?.close(); });

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · ripristina lo stesso countdown dopo reload e riconcilia una scadenza sospesa`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      page.setDefaultTimeout(8000);
      await page.goto(origin + "workout-plans");
      await page.getByRole("heading", { name: "Nessuna scheda" }).waitFor();
      assert.equal(await page.evaluate(async (now) => {
        const { db } = await import("/src/db/database.ts");
        const { createSessionTimerEngine } = await import("/src/features/session-timer/engine.ts");
        const timestamp = new Date(now).toISOString();
        await db.transaction("rw", db.workoutSessions, db.sessionExercises, async () => {
          await db.workoutSessions.add({
            id: "timer-session", workoutName: "Timer", startedAt: timestamp, status: "in_progress", createdAt: timestamp, updatedAt: timestamp,
          });
          await db.sessionExercises.add({
            id: "timer-exercise", sessionId: "timer-session", exerciseId: "catalog", exerciseName: "Plank", exerciseType: "strength",
            order: 0, restSeconds: 60, scope: { laterality: "none" }, trackingMode: "duration", programmed: { source: "unplanned" },
            sets: [{ id: "set", executions: [{
              side: "single", sessionTarget: { source: "selected", target: { mode: "duration", durationSeconds: 30 } },
              result: { status: "pending", draft: null },
            }] }],
          });
        });
        const countdown = createSessionTimerEngine("timer-session", undefined, () => now);
        const result = await countdown.dispatch(0, { kind: "start", address: {
          kind: "exercise", sessionExerciseId: "timer-exercise", setId: "set", side: "single",
        } });
        return result.type;
      }, startedAt), "applied");

      const run = (at, command) => page.evaluate(async ({ now, command }) => {
        const { createSessionTimerEngine } = await import("/src/features/session-timer/engine.ts");
        const { getTimerReading } = await import("/src/domain/session-timer.ts");
        const countdown = createSessionTimerEngine("timer-session", undefined, () => now);
        const restored = await countdown.restore();
        const result = command ? await countdown.dispatch(restored.state.revision, { kind: command }) : restored;
        const { timer, revision } = result.state;
        return { revision, status: timer.status, remaining: getTimerReading(timer, now).remainingMs, event: result.event };
      }, { now: startedAt + at, command });

      await page.reload();
      assert.deepEqual(await run(10_000), { revision: 1, status: "running", remaining: 20_000, event: undefined });
      assert.deepEqual(await run(10_000, "pause"), { revision: 2, status: "paused", remaining: 20_000, event: "paused" });
      await page.reload();
      assert.deepEqual(await run(70_000), { revision: 2, status: "paused", remaining: 20_000, event: undefined });
      await run(70_000, "resume");
      await page.reload();
      assert.deepEqual(await run(95_000), { revision: 4, status: "finished", remaining: 0, event: "expired" });
      assert.deepEqual(await run(110_000), { revision: 4, status: "finished", remaining: 0, event: undefined });
      assert.equal(await page.evaluate(async () => {
        const { workoutSessionApi } = await import("/src/apis/workout-session.ts");
        const [exercise] = await workoutSessionApi.getExerciseRecords("timer-session");
        return exercise.sets[0].executions[0].result.status;
      }), "pending");
    } finally {
      await browser.close();
    }
  });
}
