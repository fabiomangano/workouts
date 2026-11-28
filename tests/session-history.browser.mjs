import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { preview } from "vite";

const screenshotDir = process.env.WORKOUTS_HISTORY_SCREENSHOTS;
const now = Date.parse("2026-11-28T17:00:00Z");
const stamp = new Date(now).toISOString();
const whole = { laterality: "bilateral" };
const noSide = { laterality: "none" };
const both = { laterality: "unilateral", sides: "both" };
const left = { laterality: "unilateral", sides: "left" };
const weight = (weightKg, reps = 10) => ({ mode: "reps_weight", reps, weightKg });
const reps = (reps) => ({ mode: "reps", reps });
const duration = (seconds) => ({ mode: "duration", durationMs: seconds * 1000 });
const timedWeight = (seconds, weightKg) => ({ mode: "duration_weight", durationMs: seconds * 1000, weightKg });
const draft = (actual) => ({ status: "pending", draft: actual });
const chest = { key: "chest", name: "Chest press", type: "strength", scope: whole,
  target: weight(30), equipment: "machine", muscleGroup: "chest" };
const cat = { key: "cat", name: "Cat-cow", type: "mobility", scope: noSide,
  target: reps(12), equipment: "bodyweight", muscleGroup: "back" };
const plank = { key: "plank", name: "Plank", type: "strength", scope: noSide,
  target: { mode: "duration", durationSeconds: 45 }, equipment: "bodyweight", muscleGroup: "core" };
const stretch = { key: "stretch", name: "Stretching ileopsoas in posizione seminginocchiata", type: "stretching", scope: both,
  target: { mode: "duration", durationSeconds: 45 }, equipment: "bodyweight", muscleGroup: "hips" };
const hold = { key: "hold", name: "Tenuta isometrica", type: "strength", scope: left,
  target: { mode: "duration_weight", durationSeconds: 120, weightKg: 12 }, equipment: "dumbbell", muscleGroup: "quadriceps" };
const breath = { key: "breath", name: "Respirazione diaframmatica", type: "breathing", scope: noSide,
  target: { mode: "duration", durationSeconds: 180 }, equipment: "bodyweight", muscleGroup: "core" };

let server;
let base;
before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  base = server.resolvedUrls.local[0];
  if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
});
after(async () => { await server?.close(); });

function bundle(id, title, rows, dayOffset = 0, minutes = 48) {
  const endedAt = new Date(now - dayOffset * 86_400_000).toISOString();
  const startedAt = new Date(Date.parse(endedAt) - minutes * 60_000).toISOString();
  const dates = { createdAt: startedAt, updatedAt: startedAt };
  const workoutId = `${id}-workout`;
  const sessionExercises = rows.map(([exercise, values, legacy = false], order) => {
    const { key, name, type, scope, target, equipment } = exercise;
    const rowId = `${id}-${key}`;
    const configurationId = `${rowId}-config`;
    const sides = scope.laterality !== "unilateral" ? ["single"] : scope.sides === "both" ? ["left", "right"] : [scope.sides];
    const plannedSets = values.map((_, index) => ({ id: `${rowId}-plan-${index + 1}`, target }));
    return {
      id: rowId, sessionId: id, exerciseId: `${rowId}-catalog`, exerciseName: name, exerciseType: legacy ? null : type,
      order, trackingMode: target.mode, scope, equipment, restSeconds: 0,
      programmed: legacy ? { source: "legacy_unknown" } : {
        source: "plan", configurationId, configurationUpdatedAt: startedAt, restSeconds: 0, sets: plannedSets,
      },
      sets: values.map((entry, index) => ({
        id: `${rowId}-set-${index + 1}`, ...(legacy ? {} : { plannedSetId: plannedSets[index].id }),
        executions: sides.map((side, sideIndex) => {
          const value = entry[sideIndex];
          return {
            side, sessionTarget: legacy ? { source: "legacy_unknown" } : { source: "selected", target },
            result: !value ? { status: "pending", draft: null } : value.status === "pending" ? value : { status: "completed", actual: value },
          };
        }),
      })),
    };
  });
  return {
    workoutSessions: [{ ...dates, id, workoutId, workoutName: title, startedAt, endedAt, status: "completed" }],
    sessionExercises,
    workouts: [{ ...dates, id: workoutId, planId: "history-plan", order: dayOffset, weekdays: [], name: title }],
    exerciseConfigurations: sessionExercises.flatMap((exercise) => exercise.programmed.source === "plan" ? [{
      ...dates, id: exercise.programmed.configurationId, workoutId, exerciseId: exercise.exerciseId, order: exercise.order,
      trackingMode: exercise.trackingMode, scope: exercise.scope, sets: exercise.programmed.sets, restSeconds: 0,
    }] : []),
    exercises: sessionExercises.map((exercise, index) => ({
      ...dates, id: exercise.exerciseId, name: exercise.exerciseName, type: rows[index][0].type, equipment: exercise.equipment,
      muscleGroup: rows[index][0].muscleGroup, source: "custom", defaultTrackingMode: exercise.trackingMode,
      defaultLaterality: exercise.scope.laterality,
    })),
  };
}

const historyFixtures = [
  bundle("history-strength", "Forza", [[chest, [[weight(30)], [weight(30)], [weight(30)]]]], 1),
  bundle("history-postural", "Posturale A", [
    [cat, [[reps(12)], [reps(12)]]], [stretch, [[duration(30), duration(30)], [duration(30), duration(30)]]], [breath, [[duration(180)]]],
  ], 2),
  bundle("history-mixed", "Allenamento misto", [
    [chest, [[weight(30)], [weight(null)], [weight(0)]]], [cat, [[reps(12)], [reps(12)]]],
    [plank, [[duration(45)]]], [stretch, [[duration(17), duration(25)], [duration(30), duration(30)]]],
    [hold, [[timedWeight(65, 12)]]], [breath, [[duration(180)]]],
  ]),
  bundle("history-partial", "Sessione breve", [
    [cat, [[reps(12)]]], [stretch, [[duration(17), draft(duration(40))]]], [hold, [[draft(timedWeight(92, 12))]]],
  ], 3),
  bundle("history-legacy", "Sessione migrata", [
    [{ ...chest, name: "Panca storica", equipment: "bodyweight" }, [[weight(null, 7)], [weight(0, 5)], [draft(weight(88, 99))]], true],
  ], 4),
  bundle("history-reps", "Ripetizioni", [[cat, [[reps(12)]]]], 5, 15),
  bundle("history-hold", "Durata con carico", [[hold, [[timedWeight(65, 12)]]]], 6, 20),
];

async function write(page, ...bundles) {
  const records = {};
  for (const bundle of bundles) {
    for (const [name, rows] of Object.entries(bundle)) {
      records[name] ??= [];
      records[name].push(...rows);
    }
  }
  await page.evaluate(async (tables) => {
    const db = await new Promise((resolve, reject) => {
      const open = indexedDB.open("Workouts");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(Object.keys(tables), "readwrite");
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
        for (const [name, rows] of Object.entries(tables)) {
          for (const row of rows) tx.objectStore(name).put(row);
        }
      });
    } finally {
      db.close();
    }
  }, records);
}

async function openApp(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(now));
  await page.goto(base);
  await page.getByRole("heading", { name: "Inizia qui" }).waitFor();
  return page;
}

const text = (page, name) => page.getByText(name, { exact: true });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const heading = (page, name) => page.getByRole("heading", { name, exact: true });
const performances = (page) => page.getByRole("region", { name: "Prestazioni" });

async function capture(engine, page, file) {
  if (!screenshotDir || engine !== chromium) return;
  await page.locator("#startup-feedback").waitFor({ state: "hidden" });
  await page.screenshot({ path: join(screenshotDir, `${file}-390x844.png`), animations: "disabled" });
}

async function summary(page, id, status = "Allenamento completato") {
  await page.goto(base + `sessions/${id}/summary`);
  await text(page, status).waitFor();
}

async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth
    && [...document.querySelectorAll("main table")].filter((table) => table.getClientRects().length > 0)
      .every((table) => table.getBoundingClientRect().right <= innerWidth)), true);
}

async function stageHomePlan(page) {
  const { weekdays, scheduledDate } = await page.evaluate(() => {
    const date = new Date();
    return { weekdays: [date.getDay() || 7], scheduledDate: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` };
  });
  const homeName = "Forza e mobilità";
  const data = bundle("home-result", homeName,
    [[chest, [[weight(30)]]], [stretch, [[duration(17), duration(25)]]], [cat, [[reps(12)]]]]);
  const [workout] = data.workouts;
  await write(page, {
    workouts: [{ ...workout, weekdays }],
    workoutPlans: [{ id: workout.planId, name: "Scheda mista", isActive: true, durationWeeks: null, createdAt: stamp, updatedAt: stamp }],
    exerciseConfigurations: data.exerciseConfigurations,
    exercises: data.exercises,
  });
  return { data, workout, homeName, scheduledDate };
}

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · riepiloghi, storico offline e snapshot indipendenti`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openApp(browser);
      await write(page, { workoutPlans: [{ id: "history-plan", name: "Scheda", isActive: false, durationWeeks: null, createdAt: stamp, updatedAt: stamp }] }, ...historyFixtures);
      await summary(page, "history-strength");
      await performances(page).getByText("900 kg", { exact: true }).waitFor();
      assert.equal(await text(page, "Esecuzione a tempo").count(), 0);
      await capture(engine, page, "riepilogo-forza");

      await summary(page, "history-postural");
      await performances(page).getByText("5 min", { exact: true }).waitFor();
      await text(page, "2 × 30 s per lato").waitFor();
      assert.equal(await text(page, "Volume di carico").count(), 0);
      await capture(engine, page, "riepilogo-posturale");

      await summary(page, "history-reps");
      await text(page, "1 × 12 rip.").waitFor();
      assert.equal(await performances(page).count(), 0);

      await summary(page, "history-hold");
      await text(page, "1 × 1 min 5 s · 12 kg · Solo sinistra").waitFor();
      assert.equal(await text(page, "Volume di carico").count(), 0);

      await summary(page, "history-mixed");
      await performances(page).getByText("6 min 32 s", { exact: true }).waitFor();
      await performances(page).getByText("300 kg", { exact: true }).waitFor();
      await text(page, "2/3 esecuzioni confermate con carico").waitFor();
      const exit = await page.getByRole("link", { name: "Torna alla Home", exact: true }).boundingBox();
      assert.ok(exit.height >= 44 && exit.y + exit.height <= page.viewportSize().height);
      await capture(engine, page, "riepilogo-misto");
      await button(page, "Espandi tutti").click();
      await text(page.locator("#summary-history-mixed-chest"), "0 kg").waitFor();
      await text(page.locator("#summary-history-mixed-chest"), "Non specificato").waitFor();
      const holdTable = page.locator("#summary-history-mixed-hold");
      await holdTable.getByRole("columnheader", { name: "Durata", exact: true }).waitFor();
      await holdTable.getByRole("columnheader", { name: "Carico", exact: true }).waitFor();
      await text(holdTable, "Solo sinistra").waitFor();
      assert.equal(await holdTable.getByText("Destra").count(), 0);

      await summary(page, "history-partial", "Sessione terminata");
      await performances(page).getByText("17 s", { exact: true }).waitFor();
      assert.equal(await performances(page).getByText("Volume di carico").count(), 0);
      const totals = page.locator('dl[aria-label="Risultati della sessione"]');
      assert.deepEqual(await totals.locator("dd").allTextContents(), ["48 min", "1/3", "1/3"]);
      await capture(engine, page, "sessione-parziale");

      const mixed = historyFixtures.find((item) => item.workoutSessions[0].id === "history-mixed");
      const [catalog] = mixed.exercises;
      const [configuration] = mixed.exerciseConfigurations;
      await write(page, {
        exercises: [{ ...catalog, name: "Panca rinominata nel catalogo", defaultTrackingMode: "duration" }],
        workouts: [{ ...mixed.workouts[0], name: "Scheda rinominata" }],
        exerciseConfigurations: [{ ...configuration, trackingMode: "duration", sets: [{ id: configuration.sets[0].id, target: { mode: "duration", durationSeconds: 99 } }] }],
      });
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await page.context().setOffline(true);
      await page.goto(base + "sessions");
      await heading(page, "Storico").waitFor();
      const mixedLink = page.getByRole("link", { name: /^Allenamento misto/ });
      assert.match(await mixedLink.innerText(), /48 min · 6\/6 esercizi completati.*Allenamento completato/s);
      const partialLink = page.getByRole("link", { name: /^Sessione breve/ });
      assert.match(await partialLink.innerText(), /1\/3 esercizi completati.*Sessione conclusa/s);
      await capture(engine, page, "lista-sessioni");

      await mixedLink.click();
      await heading(page, "Allenamento misto").waitFor();
      await page.getByRole("button", { name: /^Stretching ileopsoas/ }).click();
      const unilateral = page.locator("#summary-history-mixed-stretch");
      assert.deepEqual(await unilateral.getByRole("columnheader").allTextContents(), ["Serie", "Sinistra", "Destra"]);
      await unilateral.getByRole("cell", { name: "17 s Confermata", exact: true }).waitFor();
      await unilateral.getByRole("cell", { name: "25 s Confermata", exact: true }).waitFor();
      assert.equal(await page.getByText("Panca rinominata nel catalogo").count(), 0);
      await performances(page).getByText("300 kg", { exact: true }).waitFor();
      await unilateral.scrollIntoViewIfNeeded();
      await capture(engine, page, "storico-unilaterale");
      await page.setViewportSize({ width: 320, height: 568 });
      await noOverflow(page);
      await page.reload();
      await heading(page, "Allenamento misto").waitFor();
      await performances(page).getByText("6 min 32 s", { exact: true }).waitFor();
      await page.getByRole("link", { name: "Torna indietro" }).click();
      await page.waitForURL(base + "sessions");

      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("link", { name: /^Sessione migrata/ }).click();
      await heading(page, "Sessione migrata").waitFor();
      await button(page, "Espandi tutti").click();
      const migrated = page.locator("#summary-history-legacy-chest");
      await text(migrated, "Target storico non disponibile").waitFor();
      await text(migrated, "Sconosciuto").waitFor();
      await migrated.getByRole("cell", { name: "0 kg", exact: true }).waitFor();
      await migrated.getByRole("cell", { name: "Non confermata", exact: true }).waitFor();
      assert.equal(await migrated.getByText(/88 kg|99 rip\.|undefined|NaN/).count(), 0);
      await capture(engine, page, "dettaglio-legacy");
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · Home usa il completamento reale e preserva avvio, ripresa e riepilogo`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openApp(browser);
      const { homeName } = await stageHomePlan(page);
      await page.reload();
      await heading(page, homeName).waitFor();
      await text(page, "3 esercizi").waitFor();
      await button(page, "Inizia allenamento").click();
      await heading(page, "Chest press").waitFor();
      await button(page, "Serie 1 completata").click();
      await button(page, "Serie 1 completata").and(page.locator('[aria-pressed="true"]')).waitFor();
      await button(page, "Successivo").click();
      await heading(page, stretch.name).waitFor();
      await button(page, "Registra durata manualmente").click();
      await page.getByRole("textbox", { name: "Durata effettiva (s)", exact: true }).fill("17");
      await button(page, "Conferma lato").click();
      await button(page, "Sinistra, completata").waitFor();
      await button(page, "Successivo").click();
      await heading(page, "Cat-cow").waitFor();
      await page.getByRole("link", { name: "Torna indietro" }).click();
      const ring = page.getByRole("progressbar", { name: "Esercizi completati" });
      await ring.waitFor();
      assert.equal(await ring.getAttribute("aria-valuenow"), "1");
      assert.equal(await ring.getAttribute("aria-valuemax"), "3");
      assert.equal(await page.getByRole("timer").count(), 0);
      await capture(engine, page, "home-in-corso");

      await button(page, "Riprendi sessione").click();
      await heading(page, "Cat-cow").waitFor();
      await button(page, "Azioni allenamento").click();
      await page.getByRole("menuitem", { name: "Termina allenamento" }).click();
      await button(page, "Termina comunque").click();
      await text(page, "Sessione terminata").waitFor();
      await page.getByRole("link", { name: "Torna alla Home" }).click();
      await heading(page, "Risultati salvati").waitFor();
      await text(page, "Sessione conclusa").waitFor();
      await text(page, "1 di 3 completati").waitFor({ state: "attached" });
      const arcs = page.locator("main svg circle[stroke-dashoffset]");
      const arc = await arcs.first().evaluate((circle) => Number(circle.getAttribute("stroke-dashoffset")));
      assert.ok(arc > 0);
      await page.getByRole("link", { name: "Visualizza riepilogo" }).click();
      await text(page, "Sessione terminata").waitFor();

      const fullPage = await openApp(browser);
      const full = await stageHomePlan(fullPage);
      await write(fullPage, {
        workoutSessions: [{ ...full.data.workoutSessions[0], scheduledDate: full.scheduledDate }],
        sessionExercises: full.data.sessionExercises,
      });
      await fullPage.reload();
      await heading(fullPage, "Ottimo lavoro!").waitFor();
      await text(fullPage, "Allenamento completato").waitFor();
      await text(fullPage, "3 di 3 completati").waitFor({ state: "attached" });
      assert.equal(await fullPage.locator("main svg circle[stroke-dashoffset]").first().getAttribute("stroke-dashoffset"), "0");
      await capture(engine, fullPage, "home-conclusa");

      const [completed] = full.data.workoutSessions;
      const previousDay = (value) => new Date(Date.parse(value) - 86_400_000).toISOString();
      await write(fullPage, { workoutSessions: [{ ...completed, scheduledDate: full.scheduledDate,
        startedAt: previousDay(completed.startedAt), endedAt: previousDay(completed.endedAt) }] });
      await fullPage.reload();
      await text(fullPage, "Allenamento già anticipato").waitFor();

      await write(fullPage, { workouts: [{ ...full.workout, weekdays: [(full.workout.weekdays[0] % 7) + 1] }] });
      await fullPage.reload();
      await heading(fullPage, "Oggi si recupera").waitFor();
      await fullPage.getByRole("link", { name: "Allenati comunque", exact: true }).waitFor();
    } finally {
      await browser.close();
    }
  });
}
