import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { preview } from "vite";

let server;
let base;
const mobile = { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const screenshots = process.env.WORKOUTS_CATALOG_SCREENSHOTS;
const fields = [
  { type: "Forza", name: "Affondi controllati", muscle: "Quadricipiti", suggested: "Ripetizioni e carico", measurement: "Ripetizioni", side: "Bilaterale" },
  { type: "Mobilità", name: "Mobilità della schiena", muscle: "Schiena", suggested: "Ripetizioni", measurement: "Ripetizioni e carico", side: "Nessuna" },
  { type: "Stretching", name: "Stretching ileopsoas lento", muscle: "Anche", suggested: "Durata", measurement: "Durata e carico", side: "Unilaterale" },
  { type: "Respirazione", name: "Respirazione diaframmatica personale", muscle: "Nessuno", suggested: "Durata", measurement: "Durata", side: "Nessuna" },
];

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  base = server.resolvedUrls.local[0];
  if (screenshots) await mkdir(screenshots, { recursive: true });
});
after(async () => { await server?.close(); });

async function openMobile(browser) {
  const context = await browser.newContext(mobile);
  await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  return context.newPage();
}

async function capture(page, engine, file) {
  if (screenshots && engine === chromium) {
    await page.screenshot({ path: join(screenshots, file), animations: "disabled" });
  }
}

const measurement = (page, name) => page.getByRole("radio", { name, exact: true });
const segment = (page, name) => page.getByRole("group", { name: "Lateralità" }).getByText(name, { exact: true });
const category = (page, name) => page.getByRole("group", { name: "Tipologie di esercizio" }).getByRole("button", { name, exact: true });
const quickFilter = (page, name) => page.getByRole("group", { name: "Filtra per tipologia" }).getByRole("button", { name, exact: true });
const results = (page) => page.getByRole("region", { name: "Elenco esercizi" });

async function seedUsage(page, exerciseId) {
  await page.evaluate(async (id) => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open("Workouts");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(["workoutPlans", "workouts", "exerciseConfigurations", "workoutSessions", "sessionExercises"], "readwrite");
        transaction.oncomplete = resolve;
        transaction.onabort = () => reject(transaction.error);
        const table = (name) => transaction.objectStore(name);
        const dates = { createdAt: "2026-11-20T10:00:00Z", updatedAt: "2026-11-20T10:00:00Z" };
        const target = { mode: "reps_weight", reps: 10, weightKg: 0 };
        const sets = [{ id: "catalog-planned-set", target }];
        const scope = { laterality: "none" };
        table("workoutPlans").add({ ...dates, id: "catalog-plan", name: "Scheda", durationWeeks: null, isActive: false });
        table("workouts").add({ ...dates, id: "catalog-workout", planId: "catalog-plan", name: "Allenamento", weekdays: [1], order: 0 });
        table("exerciseConfigurations").add({
          ...dates, id: "catalog-config", workoutId: "catalog-workout", exerciseId: id, order: 0,
          trackingMode: "reps_weight", scope, restSeconds: 60, sets,
        });
        for (const [sessionId, status] of [["catalog-history", "completed"], ["catalog-active", "in_progress"]]) {
          const completed = status === "completed";
          table("workoutSessions").add({
            ...dates, id: sessionId, workoutId: "catalog-workout", workoutName: "Allenamento", startedAt: dates.createdAt, status,
            ...(completed ? { endedAt: dates.updatedAt } : {}),
          });
          table("sessionExercises").add({
            id: `${sessionId}-exercise`, sessionId, exerciseId: id, exerciseName: "Nome nello snapshot",
            exerciseType: "stretching", order: 0, trackingMode: "reps_weight", scope, restSeconds: 60,
            programmed: { source: "plan", configurationId: "catalog-config", configurationUpdatedAt: dates.updatedAt, restSeconds: 60, sets },
            sets: [{ id: `${sessionId}-set`, plannedSetId: sets[0].id, executions: [{
              side: "single", sessionTarget: { source: "selected", target },
              result: completed ? { status: "completed", actual: target } : { status: "pending", draft: null },
            }] }],
          });
        }
      });
    } finally {
      database.close();
    }
  }, exerciseId);
}

async function relatedData(page, exerciseId) {
  return page.evaluate(async (id) => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open("Workouts");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const transaction = database.transaction(["exercises", "exerciseConfigurations", "workoutSessions", "sessionExercises"]);
      const result = (request) => new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const [exercise, configurations, sessions, performances] = await Promise.all([
        result(transaction.objectStore("exercises").get(id)),
        result(transaction.objectStore("exerciseConfigurations").getAll()),
        result(transaction.objectStore("workoutSessions").getAll()),
        result(transaction.objectStore("sessionExercises").getAll()),
      ]);
      return { exercise, data: { configurations, sessions, performances } };
    } finally {
      database.close();
    }
  }, exerciseId);
}

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · tipi, default e filtri combinati nel catalogo mobile`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openMobile(browser);
      const save = page.getByRole("button", { name: "Salva esercizio", exact: true });
      for (const exercise of fields) {
        await page.goto(new URL("/exercises/new", base).href);
        await category(page, exercise.type).click();
        assert.equal(await measurement(page, exercise.suggested).isChecked(), true);
        if (exercise.type === "Forza") {
          await measurement(page, exercise.suggested).focus();
          await page.keyboard.press("ArrowDown");
          assert.equal(await measurement(page, exercise.measurement).isChecked(), true);
          assert.equal(await measurement(page, exercise.measurement).evaluate((input) => getComputedStyle(input).outlineStyle), "solid");
          const heights = await page.getByRole("group", { name: "Misurazione" }).locator("label")
            .evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect().height));
          assert.ok(heights.every((height) => height >= 44));
        } else {
          await measurement(page, exercise.measurement).click();
        }
        await segment(page, exercise.side).click();
        assert.equal(await page.getByRole("radio", { name: exercise.side, exact: true }).isChecked(), true);
        await page.getByLabel("Nome esercizio").fill(exercise.name);
        await page.getByRole("button", { name: /^Gruppo muscolare/ }).click();
        const muscles = page.getByRole("dialog", { name: "Gruppo muscolare" });
        await muscles.getByRole("button", { name: exercise.muscle, exact: true }).click();
        await muscles.getByRole("button", { name: "Fine" }).click();
        if (exercise.type === "Respirazione") {
          // Picking the currently suggested radio explicitly also pins it.
          await category(page, "Forza").click();
          assert.equal(await measurement(page, "Durata").isChecked(), true);
          await category(page, "Respirazione").click();
          await page.setViewportSize({ width: 390, height: 844 });
          await page.locator("main").evaluate((el) => { el.scrollTop = 0; });
          await capture(page, engine, "creazione-390x844.png");
          await page.setViewportSize(mobile.viewport);
          const segments = await page.getByRole("group", { name: "Lateralità" }).locator("label").evaluateAll((labels) =>
            labels.map((label) => ({ top: label.getBoundingClientRect().top, height: label.getBoundingClientRect().height })));
          assert.equal(new Set(segments.map(({ top }) => top)).size, 1);
          assert.ok(segments.every(({ height }) => height >= 44));
        }
        await save.click();
        await page.waitForURL(new URL("/exercises", base).href);
        await quickFilter(page, exercise.type).click();
        await page.getByRole("searchbox", { name: "Cerca esercizi" }).fill(exercise.name);
        await results(page).getByRole("link", { name: new RegExp(exercise.name) }).click();
        const profile = page.locator("dl[aria-label='Default di esecuzione']");
        await profile.getByText(exercise.type, { exact: true }).waitFor();
        await profile.getByText(exercise.measurement, { exact: true }).waitFor();
        await profile.getByText(exercise.side, { exact: true }).waitFor();
      }

      const breathingDetail = page.url();
      await page.getByRole("link", { name: "Modifica esercizio" }).click();
      await category(page, "Mobilità").click();
      assert.equal(await measurement(page, "Durata").isChecked(), true);
      assert.equal(await page.getByRole("radio", { name: "Nessuna", exact: true }).isChecked(), true);
      await category(page, "Respirazione").click();
      await segment(page, "Bilaterale").click();
      await page.getByRole("button", { name: "Salva modifiche" }).click();
      await page.waitForURL(breathingDetail);
      await page.reload();
      await page.locator("dl[aria-label='Default di esecuzione']").getByText("Bilaterale").waitFor();

      await page.goto(new URL("/exercises", base).href);
      await results(page).locator("a").first().waitFor();
      const quick = page.getByRole("group", { name: "Filtra per tipologia" });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      const dimensions = await quick.evaluate((group) => ({
        starts: [...group.querySelectorAll("button")].map((item) => item.getBoundingClientRect().top),
        heights: [...group.querySelectorAll("button")].map((item) => item.getBoundingClientRect().height),
        scrollable: group.scrollWidth > group.clientWidth,
      }));
      assert.ok(dimensions.scrollable);
      assert.equal(new Set(dimensions.starts).size, 1);
      assert.ok(dimensions.heights.every((height) => height >= 44));
      await quickFilter(page, "Respirazione").focus();
      await page.keyboard.press("Enter");
      assert.equal(await quickFilter(page, "Respirazione").getAttribute("aria-pressed"), "true");
      assert.equal(await quickFilter(page, "Respirazione").evaluate((el) => getComputedStyle(el).outlineStyle), "solid");
      await results(page).getByRole("link", { name: /Respirazione diaframmatica personale/ }).waitFor();
      await capture(page, engine, "filtro-respirazione-320x568.png");

      const search = page.getByRole("searchbox", { name: "Cerca esercizi" });
      await search.fill("  DIAFRAMMATICA  ");
      await page.getByRole("button", { name: "Filtri, 1 attivi" }).click();
      const filters = page.getByRole("dialog", { name: "Filtri" });
      assert.equal(await filters.getByRole("button", { name: "Respirazione", exact: true }).getAttribute("aria-pressed"), "true");
      await filters.getByRole("button", { name: "Schiena", exact: true }).click();
      await filters.getByRole("button", { name: "Mostra esercizi" }).click();
      await results(page).getByRole("heading", { name: "Nessun esercizio per i filtri" }).waitFor();
      await page.getByRole("button", { name: "Rimuovi filtro Schiena" }).click();
      await results(page).getByRole("link", { name: /Respirazione diaframmatica personale/ }).waitFor();
      await page.getByRole("button", { name: "Filtri, 1 attivi" }).click();
      await filters.getByRole("button", { name: "Macchina", exact: true }).click();
      await filters.getByRole("button", { name: "Mostra esercizi" }).click();
      await results(page).getByRole("heading", { name: "Nessun esercizio per i filtri" }).waitFor();
      await page.getByRole("button", { name: "Rimuovi filtro Macchina" }).click();
      await quickFilter(page, "Stretching").click();
      await results(page).getByRole("heading", { name: "Nessun esercizio per i filtri" }).waitFor();
      await page.getByRole("button", { name: "Azzera filtri" }).click();
      assert.equal(await search.inputValue(), "");
      assert.equal(await quickFilter(page, "Tutti").getAttribute("aria-pressed"), "true");
      await search.fill("rematore");
      await page.getByRole("button", { name: "Filtri", exact: true }).click();
      await filters.getByRole("button", { name: "Elastico", exact: true }).click();
      await filters.getByRole("button", { name: "Mostra esercizi" }).click();
      await results(page).getByRole("link", { name: /Rematore con elastico/ }).waitFor();
      await results(page).getByRole("link").nth(1).waitFor({ state: "hidden" });
      assert.equal(await results(page).getByRole("link").count(), 1);
      await page.getByRole("button", { name: "Rimuovi filtro Elastico" }).click();
      await search.fill("adduzione");
      await page.getByRole("button", { name: "Filtri", exact: true }).click();
      await filters.getByRole("button", { name: "Adduttori", exact: true }).click();
      await filters.getByRole("button", { name: "Mostra esercizi" }).click();
      await results(page).getByRole("link", { name: /Adduzione dell.anca alla macchina/ }).waitFor();
      await results(page).getByRole("link").nth(1).waitFor({ state: "hidden" });
      assert.equal(await results(page).getByRole("link").count(), 1);
      await page.getByRole("button", { name: "Rimuovi filtro Adduttori" }).click();
      await search.fill("ricerca senza corrispondenza");
      await results(page).getByRole("heading", { name: "Nessun risultato per la ricerca" }).waitFor();
      await page.getByRole("button", { name: "Cancella ricerca" }).click();
      await results(page).locator("a").first().waitFor();
      await page.setViewportSize({ width: 430, height: 932 });
      await quick.evaluate((el) => { el.scrollLeft = 0; });
      await capture(page, engine, "catalogo-430x932.png");
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · override builtin e snapshot indipendenti dal catalogo`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openMobile(browser);
      const id = "builtin-hip-flexor-stretch";
      const detail = new URL(`/exercise/${id}`, base).href;
      const profile = page.locator("dl[aria-label='Default di esecuzione']");
      await page.goto(detail);
      await profile.getByText("Stretching", { exact: true }).waitFor();
      await profile.getByText("Durata", { exact: true }).waitFor();
      await profile.getByText("Unilaterale", { exact: true }).waitFor();
      await page.setViewportSize({ width: 390, height: 844 });
      await capture(page, engine, "dettaglio-390x844.png");
      await seedUsage(page, id);
      const before = await relatedData(page, id);

      await page.getByRole("link", { name: "Modifica esercizio" }).click();
      await measurement(page, "Durata").waitFor();
      await page.getByRole("region", { name: "Modalità di esecuzione" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
      await capture(page, engine, "modifica-esecuzione-390x844.png");
      await page.getByRole("region", { name: "Descrizione e media" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
      await capture(page, engine, "descrizione-media-390x844.png");
      await page.setViewportSize(mobile.viewport);
      await category(page, "Mobilità").click();
      assert.equal(await measurement(page, "Durata").isChecked(), true);
      assert.equal(await page.getByRole("radio", { name: "Unilaterale", exact: true }).isChecked(), true);
      await measurement(page, "Durata e carico").click();
      await segment(page, "Bilaterale").click();
      await page.getByText("Le modifiche alla modalità di esecuzione non aggiornano gli allenamenti già configurati.").waitFor();
      await page.getByRole("button", { name: "Salva modifiche" }).click();
      await page.waitForURL(detail);
      await page.reload();
      await profile.getByText("Mobilità", { exact: true }).waitFor();
      await profile.getByText("Durata e carico", { exact: true }).waitFor();
      const saved = await relatedData(page, id);
      assert.deepEqual(saved.data, before.data);
      assert.deepEqual(saved.exercise.overrides, { type: "mobility", defaultTrackingMode: "duration_weight", defaultLaterality: "bilateral" });
      assert.equal(saved.exercise.defaultTrackingMode, before.exercise.defaultTrackingMode);

      await page.getByRole("link", { name: "Modifica esercizio" }).click();
      await page.getByRole("button", { name: "Ripristina dati originali" }).click();
      await page.getByRole("dialog", { name: "Ripristinare i dati originali?" }).getByRole("button", { name: "Ripristina dati", exact: true }).click();
      assert.equal(await measurement(page, "Durata").isChecked(), true);
      await page.getByRole("button", { name: "Salva modifiche" }).click();
      await page.waitForURL(detail);
      await profile.getByText("Unilaterale", { exact: true }).waitFor();
      const restored = await relatedData(page, id);
      assert.deepEqual(restored.data, before.data);
      assert.equal(restored.exercise.overrides, undefined);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · catalogo vuoto e visualizzazione di dati realmente migrati da v1`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openMobile(browser);
      await page.route("**/__legacy_catalog_fixture", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
      await page.goto(new URL("/__legacy_catalog_fixture", base).href);
      await page.evaluate(() => new Promise((resolve, reject) => {
        // Dexie v1 uses IndexedDB version 10. The v2 app upgrades these stores on entry.
        const request = indexedDB.open("Workouts", 10);
        request.onerror = () => reject(request.error);
        request.onupgradeneeded = () => {
          const indexes = {
            workoutPlans: ["createdAt"],
            workouts: ["planId", "[planId+order]", "*weekdays"],
            exercises: ["name", "muscleGroup", "equipment", "imageId", "type"],
            exerciseConfigurations: ["workoutId", "exerciseId", "[workoutId+order]"],
            workoutSessions: ["workoutId", "status", "startedAt", "scheduledDate"],
            sessionExercises: ["sessionId", "[sessionId+order]"],
            appSettings: [],
            exerciseImages: [],
          };
          for (const [name, keys] of Object.entries(indexes)) {
            const store = request.result.createObjectStore(name, { keyPath: "id" });
            for (const key of keys) {
              if (key.startsWith("[")) store.createIndex(key, key.slice(1, -1).split("+"));
              else if (key.startsWith("*")) store.createIndex(key.slice(1), key.slice(1), { multiEntry: true });
              else store.createIndex(key, key);
            }
          }
          const stamp = "2026-11-20T10:00:00Z";
          request.transaction.objectStore("exercises").add({
            id: "legacy-catalog", name: "Plank laterale personale", type: "mobility", source: "custom", muscleGroup: "core",
            equipment: "bodyweight", createdAt: stamp, updatedAt: stamp,
          });
          request.transaction.objectStore("appSettings").add({ id: "app", builtinCatalogVersion: 3, updatedAt: stamp,
            weightIncrementKg: 2.5, repsIncrement: 1, restIncrementSeconds: 15, defaultSets: 3, defaultReps: 10, defaultRestSeconds: 90 });
        };
        request.onsuccess = () => { request.result.close(); resolve(); };
      }));
      await page.goto(new URL("/exercises", base).href);
      await quickFilter(page, "Mobilità").click();
      await results(page).getByRole("link", { name: /Plank laterale personale/ }).click();
      const profile = page.locator("dl[aria-label='Default di esecuzione']");
      await profile.getByText("Ripetizioni e carico", { exact: true }).waitFor();
      await profile.getByText("Nessuna", { exact: true }).waitFor();
      await page.evaluate(() => new Promise((resolve, reject) => {
        const request = indexedDB.open("Workouts");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const tx = database.transaction("exercises", "readwrite");
          tx.oncomplete = () => { database.close(); resolve(); };
          tx.onabort = () => { database.close(); reject(tx.error); };
          const query = tx.objectStore("exercises").openCursor();
          query.onsuccess = () => {
            const cursor = query.result;
            if (!cursor) return;
            if (cursor.value.source === "builtin") cursor.update({ ...cursor.value, isArchived: true });
            cursor.continue();
          };
        };
      }));
      await page.getByRole("button", { name: "Elimina esercizio" }).click();
      await page.getByRole("dialog", { name: "Eliminare l’esercizio «Plank laterale personale»?" })
        .getByRole("button", { name: "Elimina esercizio" }).click();
      await results(page).getByRole("heading", { name: "Catalogo vuoto" }).waitFor();
      await results(page).getByRole("link", { name: "Nuovo esercizio" }).click();
      await page.getByLabel("Nome esercizio").waitFor();
    } finally {
      await browser.close();
    }
  });
}
