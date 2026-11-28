import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { preview } from "vite";

const screenshots = process.env.WORKOUTS_SESSION_SCREENSHOTS;
const sessionId = "phase8-session";
const title = "Allenamento misto";
const start = Date.parse("2026-11-28T17:00:00Z");
const fixtures = [
  { id: "press", name: "Chest press", type: "strength", muscleGroup: "chest", target: { mode: "reps_weight", reps: 10, weightKg: 30 }, scope: { laterality: "bilateral" }, restSeconds: 60 },
  { id: "cat", name: "Cat-cow", type: "mobility", muscleGroup: "back", target: { mode: "reps", reps: 12 }, scope: { laterality: "none" }, restSeconds: 0 },
  { id: "plank", name: "Plank", type: "strength", muscleGroup: "core", target: { mode: "duration", durationSeconds: 45 }, scope: { laterality: "none" }, restSeconds: 30 },
  { id: "stretch", name: "Stretching ileopsoas", type: "stretching", muscleGroup: "hips", target: { mode: "duration", durationSeconds: 30 }, scope: { laterality: "unilateral", sides: "both" }, restSeconds: 45 },
  { id: "hold", name: "Tenuta isometrica", type: "strength", muscleGroup: "quadriceps", target: { mode: "duration_weight", durationSeconds: 120, weightKg: null }, scope: { laterality: "unilateral", sides: "left" }, restSeconds: 0 },
  { id: "curl", name: "Curl alternato", type: "strength", muscleGroup: "biceps", target: { mode: "reps_weight", reps: 8, weightKg: 8 }, scope: { laterality: "unilateral", sides: "both" }, restSeconds: 15 },
  { id: "rotation", name: "Rotazione toracica", type: "mobility", muscleGroup: "back", target: { mode: "reps", reps: 6 }, scope: { laterality: "unilateral", sides: "right" }, restSeconds: 15, count: 1 },
];
let server;
let base;

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  base = server.resolvedUrls.local[0];
  if (screenshots) await mkdir(screenshots, { recursive: true });
});
after(async () => { await server?.close(); });

const button = (page, name) => page.getByRole("button", { name, exact: true });
const field = (page, name) => page.getByRole("textbox", { name, exact: true });
const rest = (page) => page.getByRole("region", { name: "Timer di recupero" });
const countdown = (page) => page.getByRole("timer", { name: "Tempo residuo" });
const survey = (page) => page.getByRole("dialog", { name: title });
const heading = (page, name) => page.getByRole("heading", { name, exact: true });
const setTime = (page, seconds) => page.clock.setFixedTime(new Date(start + seconds * 1000));

async function openSession(browser, viewport = { width: 390, height: 844 }, items = fixtures) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await setTime(page, 0);
  await page.goto(base + "workout-plans");
  await heading(page, "Nessuna scheda").waitFor();
  await page.evaluate(async ({ items, sessionId, title, timestamp }) => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("Workouts");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const tables = ["exercises", "workoutPlans", "workouts", "exerciseConfigurations", "workoutSessions", "sessionExercises"];
        const tx = db.transaction(tables, "readwrite");
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
        const stamp = { createdAt: timestamp, updatedAt: timestamp };
        tx.objectStore("workoutPlans").add({ ...stamp, id: "phase8-plan", name: "Scheda prova", isActive: true, durationWeeks: null });
        tx.objectStore("workouts").add({ ...stamp, id: "phase8-workout", planId: "phase8-plan", name: title, weekdays: [6], order: 0 });
        tx.objectStore("workoutSessions").add({ ...stamp, id: sessionId, workoutId: "phase8-workout", workoutName: title, startedAt: timestamp, status: "in_progress" });
        items.forEach(({ id, name, type, muscleGroup, target, scope, restSeconds, count = 3 }, order) => {
          const exerciseId = `fixture-${id}`;
          const configurationId = `configuration-${id}`;
          const trackingMode = target.mode;
          const equipment = target.mode.endsWith("weight") ? "dumbbell" : "bodyweight";
          const planSets = Array.from({ length: count }, (_, index) => ({ id: `${id}-plan-${index + 1}`, target }));
          const sides = scope.laterality !== "unilateral" ? ["single"] : scope.sides === "both" ? ["left", "right"] : [scope.sides];
          tx.objectStore("exercises").add({ ...stamp, id: exerciseId, name, type, muscleGroup, equipment, source: "custom",
            defaultTrackingMode: trackingMode, defaultLaterality: scope.laterality });
          tx.objectStore("exerciseConfigurations").add({ ...stamp, id: configurationId, workoutId: "phase8-workout",
            exerciseId, trackingMode, scope, restSeconds, order, sets: planSets });
          tx.objectStore("sessionExercises").add({ id, sessionId, exerciseId, exerciseName: name, exerciseType: type,
            equipment, trackingMode, scope, restSeconds, order,
            programmed: { source: "plan", configurationId, configurationUpdatedAt: timestamp, restSeconds, sets: planSets },
            sets: planSets.map((plannedSet, index) => ({
              id: `${id}-${index + 1}`, plannedSetId: plannedSet.id,
              executions: sides.map((side) => ({ side, sessionTarget: { source: "selected", target },
                result: { status: "pending", draft: null } })),
            })),
          });
        });
      });
    } finally {
      db.close();
    }
  }, { items, sessionId, title, timestamp: new Date(start).toISOString() });
  await page.goto(base + `sessions/${sessionId}`);
  await heading(page, items[0].name).waitFor();
  return page;
}

async function stored(page, table, key) {
  return page.evaluate(async ({ table, key }) => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open("Workouts");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const request = database.transaction(table).objectStore(table).get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }, { table, key });
}

async function enter(page, label, value) {
  const input = field(page, label);
  await input.fill(value);
  await input.press("Enter");
}

async function selectExercise(page, name) {
  await button(page, "Riepilogo esercizi").click();
  await survey(page).getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await heading(page, name).waitFor();
}

async function capture(page, engine, file) {
  if (!screenshots || engine !== chromium) return;
  await page.locator("#startup-feedback").waitFor({ state: "hidden" });
  await page.evaluate(() => document.querySelector("[data-form-scroll]")?.scrollTo(0, 0));
  await page.screenshot({ path: join(screenshots, `${file}-390x844.png`), animations: "disabled" });
}

async function expectLayout(page, toolbar) {
  assert.equal(await page.evaluate(() => {
    const footer = document.querySelector("[data-form-footer]").getBoundingClientRect();
    const scroll = document.querySelector("[data-form-scroll]").getBoundingClientRect();
    const position = document.querySelector("[data-session-position]").getBoundingClientRect();
    return document.documentElement.scrollWidth <= innerWidth && scroll.bottom <= footer.top + 1 && position.bottom <= innerHeight;
  }), true);
  if (toolbar) {
    const buttons = await toolbar.getByRole("button").all();
    for (const control of buttons) {
      const hit = await control.boundingBox();
      assert.ok(hit.width >= 44 && hit.height >= 44);
    }
  }
}

async function expectKeyboardLayout(page, input) {
  await input.focus();
  await page.evaluate(() => {
    const viewport = window.visualViewport;
    Object.defineProperties(viewport, {
      height: { value: 320, configurable: true },
      offsetTop: { value: 12, configurable: true },
    });
    viewport.dispatchEvent(new Event("resize"));
  });
  await page.locator("[data-form-keyboard-open]").waitFor();
  await page.locator("[data-form-footer]").waitFor({ state: "hidden" });
  await page.waitForFunction(() => {
    const scroll = document.querySelector("[data-form-scroll]").getBoundingClientRect();
    const field = document.activeElement.getBoundingClientRect();
    return field.top >= scroll.top - 1 && field.bottom <= scroll.bottom + 1;
  });
  await page.evaluate(() => {
    const viewport = window.visualViewport;
    delete viewport.height;
    delete viewport.offsetTop;
    viewport.dispatchEvent(new Event("resize"));
    document.activeElement.blur();
  });
  await page.locator("[data-form-footer]").waitFor({ state: "visible" });
}

async function swipe(locator, forward = true) {
  await locator.evaluate((target, direction) => {
    for (const [type, x] of [["touchstart", direction ? 240 : 100], ["touchend", direction ? 100 : 240]]) {
      const touch = { clientX: x, clientY: 160, identifier: 1 };
      const event = new Event(type, { bubbles: true });
      Object.defineProperties(event, {
        touches: { value: type === "touchstart" ? [touch] : [] },
        changedTouches: { value: [touch] },
      });
      target.dispatchEvent(event);
    }
  }, forward);
}

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · sessione mista, timer condivisi e riepilogo in corso`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openSession(browser);
      await field(page, "Carico in kg serie 1").waitFor();
      await capture(page, engine, "ripetizioni-carico");
      await enter(page, "Carico in kg serie 1", "0");
      await button(page, "Serie 1 completata").click();
      await rest(page).getByText("01:00").waitFor();
      assert.equal((await stored(page, "sessionExercises", "press")).sets[0].executions[0].result.actual.weightKg, 0);
      await capture(page, engine, "recupero-attivo");

      await button(page, "Successivo").click();
      await heading(page, "Cat-cow").waitFor();
      await rest(page).getByText("Chest press").waitFor();
      await button(page, "Metti in pausa recupero").click();
      await button(page, "Riprendi recupero").waitFor();
      await button(page, "Aggiungi 15 secondi").click();
      await rest(page).getByText("01:15").waitFor();
      await button(page, "Sottrai 15 secondi").click();
      await rest(page).getByText("01:00").waitFor();
      await button(page, "Riprendi recupero").click();
      await button(page, "Metti in pausa recupero").waitFor();
      await button(page, "Salta recupero").click();
      await rest(page).waitFor({ state: "hidden" });
      assert.equal((await stored(page, "exerciseConfigurations", "configuration-press")).restSeconds, 60);
      assert.equal((await stored(page, "sessionExercises", "press")).restSeconds, 60);
      assert.equal(await field(page, "Carico in kg serie 1").count(), 0);
      await button(page, "Serie 1 completata").click();
      await button(page, "Serie 1 completata").and(page.locator('[aria-pressed="true"]')).waitFor();
      assert.equal(await rest(page).count(), 0);
      await capture(page, engine, "solo-ripetizioni");

      await button(page, "Successivo").click();
      await heading(page, "Plank").waitFor();
      await countdown(page).getByText("00:45").waitFor();
      await capture(page, engine, "durata-prima");
      await button(page, "Aumenta target durata (s)").click();
      await countdown(page).getByText("00:50").waitFor();
      await enter(page, "Target durata (s)", "45");
      await countdown(page).getByText("00:45").waitFor();
      await button(page, "Avvia countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 10);
      await countdown(page).getByText("00:35").waitFor();
      assert.equal(await field(page, "Target durata (s)").count(), 0);
      await capture(page, engine, "durata-in-corso");
      await button(page, "Metti in pausa countdown").click();
      await button(page, "Riprendi countdown").waitFor();
      await setTime(page, 30);
      await page.reload();
      await heading(page, "Plank").waitFor();
      await countdown(page).getByText("00:35").waitFor();
      await button(page, "Riprendi countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 37);
      await countdown(page).getByText("00:28").waitFor();
      await button(page, "Interrompi esecuzione").click();
      await page.getByText("Esecuzione interrotta", { exact: true }).waitFor();
      assert.equal(await field(page, "Durata effettiva (s)").inputValue(), "17");
      await button(page, "Conferma serie").click();
      await button(page, "Seleziona serie 1, completata").waitFor();
      assert.deepEqual((await stored(page, "sessionExercises", "plank")).sets[0].executions[0].result,
        { status: "completed", actual: { mode: "duration", durationMs: 17000 } });
      assert.equal((await stored(page, "exerciseConfigurations", "configuration-plank")).sets[0].target.durationSeconds, 45);
      await rest(page).getByText("00:30").waitFor();
      const restRevision = (await stored(page, "workoutSessions", sessionId)).timer.revision;
      await button(page, "Seleziona serie 1, completata").click();
      await enter(page, "Durata effettiva (s)", "16,5");
      await page.waitForFunction(async () => {
        const request = indexedDB.open("Workouts");
        const db = await new Promise((resolve) => { request.onsuccess = () => resolve(request.result); });
        const read = db.transaction("sessionExercises").objectStore("sessionExercises").get("plank");
        const exercise = await new Promise((resolve) => { read.onsuccess = () => resolve(read.result); });
        db.close();
        return exercise.sets[0].executions[0].result.actual.durationMs === 16500;
      });
      assert.equal((await stored(page, "workoutSessions", sessionId)).timer.revision, restRevision);

      await selectExercise(page, "Stretching ileopsoas");
      await rest(page).getByText("Plank").waitFor();
      await button(page, "Avvia countdown").click();
      const conflict = page.getByRole("dialog", { name: "Sostituire il timer?" });
      await conflict.getByText(/Recupero · Plank · serie 1/).waitFor();
      await conflict.getByRole("button", { name: "Mantieni timer" }).click();
      await rest(page).getByText("00:30").waitFor();
      await button(page, "Avvia countdown").click();
      await conflict.getByRole("button", { name: "Sostituisci timer" }).click();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 46);
      await countdown(page).getByText("00:21").waitFor();
      await capture(page, engine, "unilaterale");
      await setTime(page, 68);
      await page.getByText("Tempo scaduto", { exact: true }).waitFor();
      assert.equal((await stored(page, "sessionExercises", "stretch")).sets[0].executions[0].result.status, "pending");
      assert.equal(await rest(page).count(), 0);
      await capture(page, engine, "durata-terminata");
      await button(page, "Conferma lato").click();
      await button(page, "Sinistra, completata").waitFor();
      assert.equal(await button(page, "Destra").getAttribute("aria-pressed"), "true");
      assert.equal(await button(page, "Metti in pausa countdown").count(), 0);
      assert.equal(await rest(page).count(), 0);
      await button(page, "Registra durata manualmente").click();
      await field(page, "Durata effettiva (s)").fill("25");
      await button(page, "Conferma lato").click();
      await button(page, "Seleziona serie 1, completata").waitFor();
      await rest(page).getByText("00:45").waitFor();
      const sides = (await stored(page, "sessionExercises", "stretch")).sets[0].executions;
      assert.deepEqual(sides.map(({ result }) => result.actual.durationMs), [30000, 25000]);
      await button(page, "Salta recupero").click();
      await rest(page).waitFor({ state: "hidden" });

      await selectExercise(page, "Tenuta isometrica");
      await page.getByText("Solo sinistra", { exact: true }).waitFor();
      assert.equal(await page.getByRole("group", { name: "Lato della serie" }).count(), 0);
      await countdown(page).getByText("02:00").waitFor();
      await enter(page, "Carico effettivo (kg)", "6");
      await capture(page, engine, "durata-carico");
      await button(page, "Registra durata manualmente").click();
      await enter(page, "Durata effettiva (s)", "75");
      await button(page, "Conferma lato").click();
      await button(page, "Seleziona serie 1, completata").waitFor();
      assert.deepEqual((await stored(page, "sessionExercises", "hold")).sets[0].executions[0].result.actual,
        { mode: "duration_weight", durationMs: 75000, weightKg: 6 });
      assert.equal(await rest(page).count(), 0);

      await button(page, "Riepilogo esercizi").click();
      await survey(page).getByText("3 × 30 s per lato", { exact: true }).waitFor();
      await survey(page).getByText("5/19 serie", { exact: true }).waitFor();
      await capture(page, engine, "riepilogo-in-corso");
      await survey(page).getByRole("button", { name: "Chiudi riepilogo" }).click();
      await button(page, "Avvia countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await button(page, "Azioni allenamento").click();
      await page.getByRole("menuitem", { name: "Annulla allenamento" }).click();
      const cancel = page.getByRole("dialog", { name: "Annullare l’allenamento?" });
      await cancel.getByText(/Tenuta isometrica · serie 2 · sinistra/).waitFor();
      await cancel.getByRole("button", { name: "Annulla allenamento" }).click();
      await page.waitForURL(base);
      const cancelled = await stored(page, "workoutSessions", sessionId);
      assert.equal(cancelled.status, "cancelled");
      assert.equal(cancelled.timer, undefined);
      assert.equal((await stored(page, "sessionExercises", "hold")).sets[1].executions[0].result.status, "pending");
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · restore offline, navigazione libera e conferma delle sessioni parziali`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openSession(browser, { width: 320, height: 568 });
      await button(page, "Modifica").click();
      await button(page, "Regola serie 1").click();
      await button(page, "Aumenta regola carico in kg serie 1").click();
      await field(page, "Carico in kg serie 1").and(page.locator('[value="32,5"]')).waitFor();
      await button(page, "Fine").click();
      await selectExercise(page, "Curl alternato");
      const sides = page.getByRole("group", { name: "Lato della serie" });
      await swipe(sides);
      await heading(page, "Curl alternato").waitFor();
      await enter(page, "Carico in kg serie 1", "");
      await button(page, "Sinistra, serie 1 completata").click();
      await button(page, "Sinistra, completata").waitFor();
      assert.equal(await button(page, "Destra").getAttribute("aria-pressed"), "true");
      assert.equal(await rest(page).count(), 0);
      await enter(page, "Ripetizioni serie 1", "9");
      await button(page, "Destra, serie 1 completata").click();
      await rest(page).getByText("00:15").waitFor();
      await expectLayout(page, rest(page));
      const first = (await stored(page, "sessionExercises", "curl")).sets[0];
      assert.deepEqual(first.executions.map(({ result }) => result.actual), [
        { mode: "reps_weight", reps: 8, weightKg: null }, { mode: "reps_weight", reps: 9, weightKg: 8 },
      ]);
      await button(page, "Seleziona serie 1, completata").click();
      await button(page, "Destra, completata").click();
      await button(page, "Destra, serie 1 completata").click();
      await rest(page).waitFor({ state: "hidden" });
      assert.equal((await stored(page, "sessionExercises", "curl")).sets[0].executions[1].result.status, "pending");
      await button(page, "Destra, serie 1 completata").click();
      await rest(page).getByText("00:15").waitFor();
      await setTime(page, 16);
      await page.getByText("Recupero terminato", { exact: true }).waitFor();
      assert.equal((await stored(page, "sessionExercises", "curl")).sets[1].executions[0].result.status, "pending");
      await swipe(page.locator("[data-form-scroll]"));
      await heading(page, "Rotazione toracica").waitFor();
      await page.getByText("Solo destra", { exact: true }).waitFor();
      await button(page, "Destra, serie 1 completata").click();
      await button(page, "Destra, serie 1 completata").and(page.locator('[aria-pressed="true"]')).waitFor();
      assert.equal(await rest(page).count(), 0);

      await selectExercise(page, "Stretching ileopsoas");
      await expectKeyboardLayout(page, field(page, "Target durata (s)"));
      await button(page, "Seleziona serie 2").click();
      await button(page, "Destra").click();
      await button(page, "Precedente").click();
      await heading(page, "Plank").waitFor();
      await button(page, "Successivo").click();
      await heading(page, "Stretching ileopsoas").waitFor();
      assert.equal(await button(page, "Seleziona serie 2").getAttribute("aria-pressed"), "true");
      assert.equal(await button(page, "Destra").getAttribute("aria-pressed"), "true");
      await button(page, "Avvia countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 22);
      await countdown(page).getByText("00:24").waitFor();
      await button(page, "Azzera countdown").click();
      await button(page, "Riprendi countdown").waitFor();
      await countdown(page).getByText("00:30").waitFor();
      await button(page, "Riprendi countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await page.context().setOffline(true);
      await page.getByRole("link", { name: "Torna indietro" }).click();
      await button(page, "Riprendi sessione").click();
      await heading(page, "Stretching ileopsoas").waitFor();
      await button(page, "Metti in pausa countdown").waitFor();
      assert.equal(await button(page, "Destra").getAttribute("aria-pressed"), "true");
      assert.equal(await button(page, "Seleziona serie 2").getAttribute("aria-pressed"), "true");
      await page.reload();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 55);
      await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
      await page.getByText("Tempo scaduto", { exact: true }).waitFor();
      assert.equal((await stored(page, "workoutSessions", sessionId)).timer.status, "finished");
      assert.equal((await stored(page, "sessionExercises", "stretch")).sets[1].executions[1].result.status, "pending");
      await expectLayout(page);
      await button(page, "Azioni allenamento").click();
      await page.getByRole("menuitem", { name: "Termina allenamento" }).click();
      const ending = page.getByRole("dialog", { name: "Terminare la sessione?" });
      await ending.getByText(/Stretching ileopsoas · serie 2 · destra/).waitFor();
      await ending.getByRole("button", { name: "Termina comunque" }).click();
      await page.getByText("Sessione terminata", { exact: true }).waitFor();
      await button(page, "Espandi tutti").click();
      const stretchResults = page.locator("#summary-stretch");
      await stretchResults.getByRole("columnheader", { name: "Destra", exact: true }).waitFor();
      const secondSet = stretchResults.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "2", exact: true }) });
      await secondSet.getByRole("cell").nth(1).getByText("Non confermata", { exact: true }).waitFor();
      assert.equal((await stored(page, "workoutSessions", sessionId)).timer, undefined);
      assert.equal((await stored(page, "sessionExercises", "stretch")).sets[1].executions[1].result.status, "pending");
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · mobilità a tempo e respirazione prolungata in modalità offline`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openSession(browser, { width: 320, height: 568 }, [
        { id: "mobility", name: "Mobilità della colonna", type: "mobility", muscleGroup: "back", count: 2,
          target: { mode: "duration", durationSeconds: 1 }, scope: { laterality: "none" }, restSeconds: 0 },
        { id: "breathing", name: "Respirazione diaframmatica", type: "breathing", muscleGroup: "core", count: 2,
          target: { mode: "duration", durationSeconds: 240 }, scope: { laterality: "none" }, restSeconds: 0 },
      ]);
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await page.context().setOffline(true);
      await page.reload();
      await button(page, "Avvia countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 1);
      await page.getByText("Tempo scaduto", { exact: true }).waitFor();
      assert.equal((await stored(page, "sessionExercises", "mobility")).sets[0].executions[0].result.status, "pending");
      await button(page, "Conferma serie").click();
      await button(page, "Seleziona serie 1, completata").waitFor();
      assert.equal(await rest(page).count(), 0);

      await button(page, "Successivo").click();
      await heading(page, "Respirazione diaframmatica").waitFor();
      await countdown(page).getByText("04:00").waitFor();
      await button(page, "Avvia countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 11);
      await countdown(page).getByText("03:50").waitFor();
      await button(page, "Metti in pausa countdown").click();
      await button(page, "Riprendi countdown").waitFor();
      const beforeReload = await stored(page, "workoutSessions", sessionId);
      await setTime(page, 90);
      await page.reload();
      await button(page, "Riprendi countdown").waitFor();
      assert.deepEqual((await stored(page, "workoutSessions", sessionId)).timer, beforeReload.timer);
      await button(page, "Riprendi countdown").click();
      await button(page, "Metti in pausa countdown").waitFor();
      await setTime(page, 97);
      await button(page, "Interrompi esecuzione").click();
      await page.getByText("Esecuzione interrotta", { exact: true }).waitFor();
      assert.equal(await field(page, "Durata effettiva (s)").inputValue(), "17");
      await button(page, "Conferma serie").click();
      await button(page, "Seleziona serie 1, completata").waitFor();
      await button(page, "Seleziona serie 2").click();
      await button(page, "Registra durata manualmente").click();
      await field(page, "Durata effettiva (s)").fill("195");
      await button(page, "Conferma serie").click();
      await button(page, "Seleziona serie 2, completata").waitFor();
      const confirmed = await stored(page, "sessionExercises", "breathing");
      assert.deepEqual(confirmed.sets.map(({ executions }) => executions[0].result.actual.durationMs), [17_000, 195_000]);
      assert.equal((await stored(page, "exerciseConfigurations", "configuration-breathing")).sets[0].target.durationSeconds, 240);
      await button(page, "Azioni allenamento").click();
      await page.getByRole("menuitem", { name: "Termina allenamento" }).click();
      await page.getByRole("dialog", { name: "Terminare la sessione?" }).getByRole("button", { name: "Termina comunque" }).click();
      await page.getByText("3 min 33 s", { exact: true }).waitFor();
      assert.equal(await page.getByText("Volume di carico", { exact: true }).count(), 0);
      await page.context().setOffline(false);
      await page.reload();
      await page.getByText("3 min 33 s", { exact: true }).waitFor();
      assert.deepEqual(await stored(page, "sessionExercises", "breathing"), confirmed);
    } finally {
      await browser.close();
    }
  });
}
