import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer, preview } from "vite";

const screenshots = process.env.WORKOUTS_CONFIGURATION_SCREENSHOTS;
const scenarios = [
  { name: "Chest press con maniglie", type: "strength", mode: "reps_weight", laterality: "bilateral", fields: ["Ripetizioni", "Carico (kg)"] },
  { name: "Cat-cow controllato", type: "mobility", mode: "reps", laterality: "none", fields: ["Ripetizioni"] },
  { name: "Stretching ileopsoas in affondo", type: "stretching", mode: "duration", laterality: "unilateral", fields: ["Durata (s)"] },
  { name: "Tenuta isometrica con carico", type: "strength", mode: "duration_weight", laterality: "none", fields: ["Durata (s)", "Carico (kg)"] },
];
let server;
let base;

before(async () => {
  server = await createServer({ server: { host: "127.0.0.1", port: 0, hmr: false } });
  await server.listen();
  base = server.resolvedUrls.local[0];
  if (screenshots) await mkdir(screenshots, { recursive: true });
});
after(async () => { await server?.close(); });

async function openMobile(browser, origin = base) {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(origin + "workout-plans");
  await page.getByRole("heading", { name: "Nessuna scheda" }).waitFor();
  return page;
}

const button = (page, name) => page.getByRole("button", { name, exact: true });
const field = (page, name) => page.getByRole("textbox", { name, exact: true });
const card = (page, name) => page.locator("article").filter({ hasText: name });
const expand = (page, name) => card(page, name).locator("button[aria-controls^=configure-]").click();
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const loadRecords = (page, workoutId) => page.evaluate(async (id) => {
  const { exerciseConfigurationApi } = await import("/src/apis/exercise-configuration.ts");
  return exerciseConfigurationApi.getRecordsForWorkout(id);
}, workoutId);

async function seedCatalog(page) {
  return page.evaluate(async (items) => {
    const { exerciseApi } = await import("/src/apis/exercise.ts");
    return Promise.all(items.map(({ name, type, mode, laterality }) => exerciseApi.create({
      name, type, defaultTrackingMode: mode, defaultLaterality: laterality, equipment: "", muscleGroup: "",
    })));
  }, scenarios);
}

async function enter(page, label, value) {
  await field(page, label).fill(value);
  await field(page, label).press("Enter");
}

async function capture(page, engine, name) {
  if (!screenshots || engine !== chromium) return;
  const viewport = page.viewportSize();
  await page.locator("#startup-feedback").waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    document.activeElement?.blur();
    document.querySelector("[data-form-scroll]")?.scrollTo(0, 0);
  });
  await page.screenshot({ path: join(screenshots, `${name}-390x844.png`), animations: "disabled" });
  await page.setViewportSize(viewport);
}

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · configurazione mista, dettagli, ripristino e copie`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openMobile(browser);
      const catalog = await seedCatalog(page);
      await page.getByRole("link", { name: "Crea scheda", exact: true }).click();
      await field(page, "Nome scheda").fill("Scheda mista");
      await button(page, "Continua").click();
      await button(page, "Continua").click();
      for (const { name } of scenarios) {
        await page.getByRole("searchbox").fill(name);
        await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
      }
      await button(page, "Configura esercizi").click();

      for (const { name, mode, laterality, fields } of scenarios) {
        await expand(page, name);
        for (const label of ["Ripetizioni", "Durata (s)", "Carico (kg)"]) {
          assert.equal(await field(page, label).count(), Number(fields.includes(label)));
        }
        assert.equal(await button(page, "Entrambi").count(), Number(laterality === "unilateral"));
        assert.equal(await noOverflow(page), true);
        assert.equal(await field(page, "Serie").inputValue(), "3");
        await button(page, "Personalizzate").click();
        const columns = page.getByRole("table").getByRole("columnheader");
        assert.deepEqual((await columns.allTextContents()).slice(1, -1), fields);
        for (const label of fields) assert.equal(await field(page, label).count(), 0);
        assert.equal(await field(page, "Recupero (s)").inputValue(), "90");
        await button(page, "Uniformi").click();
        assert.equal(await page.getByRole("dialog").count(), 0);
        if (mode === "duration_weight") {
          await button(page, "Aumenta durata (s)").click();
          assert.equal(await field(page, "Durata (s)").inputValue(), "35");
          await button(page, "Diminuisci durata (s)").click();
          await enter(page, "Durata (s)", "300");
          await enter(page, "Carico (kg)", "10");
        }
        if (mode === "duration") {
          assert.equal(await button(page, "Entrambi").getAttribute("aria-pressed"), "true");
          await enter(page, "Durata (s)", "0");
          assert.equal(await field(page, "Durata (s)").getAttribute("aria-invalid"), "true");
          assert.equal(await field(page, "Durata (s)").inputValue(), "30");
          await button(page, "Sinistra").click();
          assert.equal(await button(page, "Sinistra").getAttribute("aria-pressed"), "true");
          await button(page, "Destra").click();
          await enter(page, "Durata (s)", "65");
          await enter(page, "Recupero (s)", "0");
        }
        if (mode === "reps_weight") {
          await enter(page, "Carico (kg)", "0");
          await enter(page, "Carico (kg)", "");
        }
      }
      await expand(page, scenarios[1].name);
      await button(page, "Personalizzate").click();
      await button(page, "Uniformi").click();
      assert.equal(await page.getByRole("dialog").count(), 0);
      await button(page, "Personalizzate").click();
      assert.equal(await field(page, "Ripetizioni").count(), 0);
      await enter(page, "Ripetizioni serie 2", "12");
      await button(page, "Aggiungi serie").click();
      assert.equal(await field(page, "Serie").inputValue(), "4");
      await button(page, "Rimuovi serie 4").click();
      await button(page, "Uniformi").click();
      const confirm = page.getByRole("dialog", { name: "Uniformare le serie?" });
      await confirm.getByText(/prima serie \(10 rip\.\)/).waitFor();
      await confirm.getByRole("button", { name: "Annulla" }).click();
      assert.equal(await field(page, "Ripetizioni serie 2").inputValue(), "12");

      await button(page, "Completa allenamento").click();
      await button(page, "Salva scheda").click();
      await button(page, "Non ora").click();
      await button(page, "Apri allenamento Allenamento 1").click();
      await page.waitForURL(/\/configure$/);
      const persistedUrl = page.url();
      const workoutId = persistedUrl.split("/").at(-2);
      const workoutUrl = persistedUrl.replace(/\/configure$/, "");
      const records = await loadRecords(page, workoutId);
      assert.deepEqual(records.map(({ trackingMode }) => trackingMode), scenarios.map(({ mode }) => mode));
      assert.equal(records[0].sets[0].target.weightKg, null);
      assert.deepEqual(records[1].sets.map(({ target }) => target.reps), [10, 12, 10]);
      assert.deepEqual(records[2].scope, { laterality: "unilateral", sides: "right" });
      assert.equal(records[2].restSeconds, 0);
      assert.equal(records[3].sets[0].target.durationSeconds, 300);

      await page.goto(workoutUrl);
      await page.getByText("3 × 5 min · 10 kg · recupero 1 min 30 s", { exact: true }).waitFor();
      await page.getByText("3 × 1 min 5 s · Solo destra · recupero 0 s", { exact: true }).waitFor();
      await page.getByText(/3 × 10–12 rip\./).waitFor();
      for (let index = 0; index < scenarios.length; index++) {
        const { mode, name } = scenarios[index];
        await page.goto(`${workoutUrl}/exercises/${records[index].id}/edit`);
        await card(page, name).waitFor();
        if (mode === "reps") {
          await button(page, "Uniformi").click();
          await confirm.getByRole("button", { name: "Uniforma serie" }).click();
          assert.equal(await field(page, "Ripetizioni").inputValue(), "10");
        }
        if (mode === "duration") {
          assert.equal(await button(page, "Destra").getAttribute("aria-pressed"), "true");
          await capture(page, engine, mode);
          await button(page, "Entrambi").click();
          await capture(page, engine, "unilaterale");
        } else {
          if (mode === "reps_weight") await enter(page, "Carico (kg)", "20");
          await capture(page, engine, mode);
        }
        assert.equal(await noOverflow(page), true);
      }

      await page.goto(persistedUrl);
      await button(page, "Duplica allenamento").click();
      await page.waitForURL((url) => url.pathname.endsWith("/configure") && url.href !== persistedUrl);
      const copyId = page.url().split("/").at(-2);
      const copy = await loadRecords(page, copyId);
      assert.deepEqual(copy.map(({ sets, scope, restSeconds }) => [sets.map(({ target }) => target), scope, restSeconds]),
        records.map(({ sets, scope, restSeconds }) => [sets.map(({ target }) => target), scope, restSeconds]));
      assert.ok(copy.every(({ id }, index) => id !== records[index].id));
      assert.ok(copy.every(({ sets }, index) => sets.every(({ id }, position) => id !== records[index].sets[position].id)));
      await button(page, "Torna indietro").click();
      await button(page, "Duplica scheda").click();
      await page.getByRole("heading", { name: "Scheda mista (copia)" }).waitFor();
      await button(page, "Apri allenamento Allenamento 1").click();
      await page.waitForURL(/\/configure$/);
      await page.reload();
      await expand(page, catalog[3].name);
      assert.equal(await field(page, "Durata (s)").inputValue(), "300");
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · aggiunta, riconfigurazione esplicita e snapshot indipendente`, async () => {
    const browser = await engine.launch();
    try {
      const page = await openMobile(browser);
      const [exercise] = await seedCatalog(page);
      const planId = await page.evaluate(async () => {
        const { db } = await import("/src/db/database.ts");
        await db.workoutPlans.add({ id: "piano-locale", name: "Scheda locale", durationWeeks: null, isActive: false,
          createdAt: "2026-11-27T09:00:00Z", updatedAt: "2026-11-27T09:00:00Z" });
        return "piano-locale";
      });
      await page.goto(base + `workout-plans/${planId}`);
      await page.getByRole("link", { name: "Aggiungi allenamento" }).click();
      await field(page, "Nome allenamento").fill("Secondo allenamento");
      await button(page, "Salva allenamento").click();
      await page.waitForURL(base + `workout-plans/${planId}`);
      await button(page, "Apri allenamento Secondo allenamento").click();
      await page.waitForURL(/\/configure$/);
      const editorUrl = page.url();
      const workoutUrl = editorUrl.replace(/\/configure$/, "");
      const workoutId = workoutUrl.split("/").at(-1);
      await page.goto(`${workoutUrl}/exercises/new`);
      await page.getByRole("searchbox").fill(exercise.name);
      await page.getByRole("button", { name: new RegExp(`^${exercise.name}`) }).click();
      await enter(page, "Carico (kg)", "0");
      await button(page, "Aggiungi all’allenamento").click();
      await page.waitForURL(workoutUrl);
      const [original] = await loadRecords(page, workoutId);
      const before = await page.evaluate(async ({ workoutId, exerciseId }) => {
        const { workoutSessionApi } = await import("/src/apis/workout-session.ts");
        const { exerciseApi } = await import("/src/apis/exercise.ts");
        const session = await workoutSessionApi.start({ workoutId });
        await exerciseApi.update(exerciseId, { defaultTrackingMode: "duration", defaultLaterality: "none" });
        return { id: session.id, snapshots: await workoutSessionApi.getExerciseRecords(session.id) };
      }, { workoutId, exerciseId: exercise.id });

      const url = `${workoutUrl}/exercises/${original.id}/edit`;
      await page.goto(url);
      assert.equal(await field(page, "Carico (kg)").inputValue(), "0");
      await button(page, "Modifica profilo di esecuzione").click();
      const measurement = page.getByLabel("Misurazione", { exact: true });
      const laterality = page.getByLabel("Lateralità", { exact: true });
      assert.equal(await measurement.inputValue(), "reps_weight");
      assert.equal(await laterality.inputValue(), "bilateral");
      await measurement.selectOption("duration_weight");
      const confirm = page.getByRole("dialog", { name: "Cambiare misurazione?" });
      await confirm.getByText("La durata iniziale sarà di 30 s per serie.").waitFor();
      await confirm.getByRole("button", { name: "Annulla" }).click();
      assert.equal(await measurement.inputValue(), "reps_weight");
      await measurement.selectOption("duration_weight");
      await confirm.getByRole("button", { name: "Cambia misurazione" }).click();
      assert.equal(await field(page, "Carico (kg)").inputValue(), "0");
      assert.equal(await field(page, "Ripetizioni").count(), 0);
      assert.equal(await field(page, "Durata (s)").inputValue(), "30");
      await laterality.selectOption("unilateral");
      await button(page, "Sinistra").click();
      await field(page, "Durata (s)").fill("125");
      await button(page, "Salva modifiche").click();
      await page.waitForURL(workoutUrl);
      const [updated] = await loadRecords(page, workoutId);
      assert.equal(updated.id, original.id);
      assert.deepEqual(updated.sets.map(({ id }) => id), original.sets.map(({ id }) => id));
      assert.deepEqual(updated.sets[0].target, { mode: "duration_weight", durationSeconds: 125, weightKg: 0 });
      assert.deepEqual(updated.scope, { laterality: "unilateral", sides: "left" });
      assert.deepEqual(await page.evaluate(async (id) => {
        const { workoutSessionApi } = await import("/src/apis/workout-session.ts");
        return workoutSessionApi.getExerciseRecords(id);
      }, before.id), before.snapshots);
      await page.goto(url);
      await page.reload();
      assert.equal(await field(page, "Durata (s)").inputValue(), "125");
      assert.equal(await button(page, "Sinistra").getAttribute("aria-pressed"), "true");
      assert.equal(await noOverflow(page), true);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · configurazione a tempo offline dalla build`, async () => {
    const production = await preview({ preview: { host: "127.0.0.1", port: 0 } });
    const browser = await engine.launch();
    try {
      const page = await openMobile(browser, production.resolvedUrls.local[0]);
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await page.context().setOffline(true);
      await page.getByRole("link", { name: "Crea scheda", exact: true }).click();
      await field(page, "Nome scheda").fill("Scheda offline");
      await button(page, "Continua").click();
      await button(page, "Continua").click();
      await page.getByRole("searchbox").fill("Plank");
      await page.getByRole("button", { name: /^Plank Core/ }).click();
      await button(page, "Configura esercizi").click();
      await expand(page, "Plank");
      assert.equal(await field(page, "Durata (s)").inputValue(), "30");
      await enter(page, "Durata (s)", "150");
      await button(page, "Completa allenamento").click();
      await button(page, "Salva scheda").click();
      await button(page, "Non ora").click();
      await button(page, "Apri allenamento Allenamento 1").click();
      await page.waitForURL(/\/configure$/);
      await page.reload();
      await expand(page, "Plank");
      assert.equal(await field(page, "Durata (s)").inputValue(), "150");
      await card(page, "Plank").getByText(/3 × 2 min 30 s/).waitFor();
    } finally {
      await browser.close();
      await production.close();
    }
  });
}
