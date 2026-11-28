import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { test } from "node:test";
import { chromium, webkit } from "playwright";
import { build } from "vite";

const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };

async function waitForControl(page) {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

async function readSession(page) {
  return page.evaluate(async () => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open("Workouts");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const tx = database.transaction(["workoutSessions", "sessionExercises"]);
      const read = (store, id) => new Promise((resolve, reject) => {
        const query = tx.objectStore(store).get(id);
        query.onsuccess = () => resolve(query.result);
        query.onerror = () => reject(query.error);
      });
      const [session, exercise] = await Promise.all([read("workoutSessions", "paused-update"), read("sessionExercises", "paused-exercise")]);
      return { session, exercise };
    } finally { database.close(); }
  });
}

async function seedActiveSession(page) {
  await page.evaluate(async () => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open("Workouts");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const tx = database.transaction(["workoutSessions", "sessionExercises"], "readwrite");
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
        const now = new Date().toISOString();
        tx.objectStore("workoutSessions").add({ id: "paused-update", workoutName: "Sessione da preservare", startedAt: now,
          createdAt: now, updatedAt: now, status: "in_progress", lastSessionExerciseId: "paused-exercise" });
        const selected = { source: "selected", target: { mode: "duration", durationSeconds: 45 } };
        tx.objectStore("sessionExercises").add({ id: "paused-exercise", sessionId: "paused-update", exerciseId: "builtin-plank",
          exerciseName: "Plank salvato", exerciseType: "strength", order: 0, restSeconds: 0,
          scope: { laterality: "none" }, trackingMode: "duration", programmed: { source: "unplanned" }, sets: [
            { id: "confirmed-set", executions: [{ side: "single", sessionTarget: selected,
              result: { status: "completed", actual: { mode: "duration", durationMs: 17_000 } } }] },
            { id: "pending-set", executions: [{ side: "single", sessionTarget: selected, result: { status: "pending", draft: null } }] },
          ] });
      });
    } finally { database.close(); }
  });
}

test("prompt di aggiornamento fra due build di produzione", { timeout: 120_000 }, async (suite) => {
  const root = await mkdtemp(join(tmpdir(), "workouts-pwa-update-"));
  const first = join(root, "first");
  const second = join(root, "second");
  let release = first;
  const server = createServer(async (request, response) => {
    const name = new URL(request.url, "http://localhost").pathname;
    // Keep old hashed assets available while the previous page is open.
    const path = resolve(release, "." + (extname(name) ? name : "/index.html"));
    if (!path.startsWith(release + "/")) { response.writeHead(404).end(); return; }
    try {
      const content = await readFile(path).catch(() => {
        if (name.startsWith("/assets/") && release === second) return readFile(resolve(first, "." + name));
        throw new Error("Asset missing");
      });
      response.writeHead(200, { "Content-Type": mime[extname(path)] ?? "application/octet-stream", "Cache-Control": "no-store" }).end(content);
    } catch {
      response.writeHead(404).end();
    }
  });

  try {
    // Build the previous catalog from its unchanged v1–v4 migration modules.
    await build({ mode: "production", build: { outDir: first }, logLevel: "error", plugins: [{
      name: "previous-builtin-catalog",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/data/exercises/index.ts")) return;
        const previous = code.replace('import { v5 } from "./versions/v5";\n', "").replace(", v5]", "]");
        assert.notEqual(previous, code);
        return previous;
      },
    }] });
    await build({ mode: "production", define: { __APP_VERSION__: JSON.stringify("1.0.1") }, build: { outDir: second }, logLevel: "error" });
    const getEntry = async (directory) => (await readFile(join(directory, "index.html"), "utf8")).match(/<script type="module"[^>]*src="([^"]+)"/)[1];
    const [oldEntry, newEntry] = await Promise.all([getEntry(first), getEntry(second)]);
    assert.notEqual(oldEntry, newEntry);
    await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
    const base = `http://127.0.0.1:${server.address().port}`;

    for (const engine of [chromium, webkit]) {
      await suite.test(`${engine.name()} · preferenze, ripristino, più finestre e aggiornamento offline`, async () => {
        release = first;
        const browser = await engine.launch();
        try {
          const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
          await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
          const page = await context.newPage();
          page.setDefaultTimeout(12_000);
          await page.goto(base);
          await page.getByRole("heading", { name: "Inizia qui" }).waitFor();
          await waitForControl(page);
          assert.equal(await page.evaluate(async (entry) => !!await caches.match(entry), oldEntry), true);
          assert.equal(await page.getByRole("dialog", { name: "Aggiornamento disponibile" }).count(), 0);
          await page.goto(base + "/settings");
          await page.getByText("Versione 1.0.0", { exact: true }).waitFor();
          const increments = page.getByRole("button", { name: /^Incrementi/ });
          const defaults = page.getByRole("button", { name: /^Valori predefiniti/ });
          const incrementSheet = page.getByRole("dialog", { name: "Incrementi" });
          const defaultSheet = page.getByRole("dialog", { name: "Valori predefiniti" });
          await increments.click();
          await incrementSheet.waitFor();
          assert.equal(await incrementSheet.evaluate((sheet) => {
            const bounds = sheet.getBoundingClientRect();
            const footer = sheet.querySelector("footer").getBoundingClientRect();
            return bounds.top >= 0 && bounds.bottom <= innerHeight && footer.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth;
          }), true);
          await incrementSheet.getByRole("button", { name: "Aumenta peso" }).click();
          await incrementSheet.getByRole("button", { name: "Fine" }).click();
          await page.getByText("3 kg · 1 rep · 15 sec").waitFor();
          await defaults.click();
          await defaultSheet.getByRole("button", { name: "Aumenta serie" }).click();
          await defaultSheet.getByRole("button", { name: "Fine" }).click();
          await page.getByText("4 serie · 10 rep · 90 sec").waitFor();
          const resetPreferences = page.getByRole("dialog", { name: "Ripristinare i valori predefiniti?" });
          await increments.click();
          await incrementSheet.getByRole("button", { name: "Ripristina valori predefiniti" }).click();
          await resetPreferences.getByRole("button", { name: "Ripristina valori", exact: true }).click();
          await page.getByRole("status").getByText("Preferenze ripristinate.").waitFor();
          await page.getByText("2,5 kg · 1 rep · 15 sec").waitFor();
          await page.getByText("4 serie · 10 rep · 90 sec").waitFor();
          await increments.click();
          const weight = incrementSheet.getByRole("textbox", { name: "Peso", exact: true });
          await weight.fill("3");
          await incrementSheet.getByRole("button", { name: "Fine" }).click();
          await page.getByText("3 kg · 1 rep · 15 sec").waitFor();
          await defaults.click();
          await defaultSheet.getByRole("button", { name: "Ripristina valori predefiniti" }).click();
          await resetPreferences.getByRole("button", { name: "Ripristina valori", exact: true }).click();
          await page.getByRole("status").getByText("Preferenze ripristinate.").waitFor();
          await page.getByText("3 serie · 10 rep · 90 sec").waitFor();
          await page.getByText("3 kg · 1 rep · 15 sec").waitFor();
          await page.getByRole("link", { name: /^Dati e backup/ }).click();
          await page.getByRole("heading", { name: "Dati e backup" }).waitFor();
          const [download] = await Promise.all([
            page.waitForEvent("download"),
            page.getByRole("button", { name: /^Esporta backup/ }).click(),
          ]);
          const backup = await download.path();
          await page.locator("input[type=file]").setInputFiles(backup);
          await page.getByRole("dialog", { name: "Ripristinare il backup?" })
            .getByRole("button", { name: "Ripristina backup", exact: true }).click();
          await page.getByText(/^Backup ripristinato/).waitFor();
          await page.getByRole("link", { name: "Torna indietro" }).click();
          await page.getByRole("heading", { name: "Impostazioni" }).waitFor();
          await page.getByRole("button", { name: "Verifica aggiornamenti" }).click();
          await page.getByText("Workouts è aggiornata.").waitFor();
          await page.waitForFunction(async () => {
            const open = indexedDB.open("Workouts");
            const database = await new Promise((done) => { open.onsuccess = () => done(open.result); });
            const get = database.transaction("appSettings").objectStore("appSettings").get("app");
            const result = await new Promise((done) => { get.onsuccess = () => done(get.result); });
            database.close();
            return result.weightIncrementKg === 3 && result.builtinCatalogVersion === 4;
          });
          const other = await context.newPage();
          await other.goto(base + "/workout-plans/new");
          await other.getByRole("heading", { name: "Nuova scheda" }).waitFor();
          release = second;
          await page.getByRole("button", { name: "Verifica aggiornamenti" }).click();
          const sheet = page.getByRole("dialog", { name: "Aggiornamento disponibile" });
          await sheet.waitFor();
          assert.equal(await page.evaluate(async (entry) => !!await caches.match(entry), oldEntry), true);
          await sheet.getByRole("button", { name: "Più tardi" }).click();
          await sheet.waitFor({ state: "hidden" });
          assert.equal(await other.getByRole("dialog", { name: "Aggiornamento disponibile" }).count(), 0);
          await page.getByRole("button", { name: "Verifica aggiornamenti" }).click();
          await sheet.getByRole("button", { name: "Aggiorna ora" }).click();
          await sheet.getByText("Chiudi le altre finestre di Workouts e riprova.").waitFor();
          await page.getByText("Versione 1.0.0", { exact: true }).waitFor();
          await other.close();
          await sheet.getByRole("button", { name: "Aggiorna ora" }).click();
          await page.getByText("Versione 1.0.1", { exact: true }).waitFor();
          await page.waitForFunction(async ({ oldEntry, newEntry }) => !await caches.match(oldEntry) && !!await caches.match(newEntry),
            { oldEntry, newEntry });
          await context.setOffline(true);
          await page.reload();
          await page.getByText("Versione 1.0.1", { exact: true }).waitFor();
          await page.getByText("3 kg · 1 rep · 15 sec").waitFor();
          await page.getByRole("button", { name: "Verifica aggiornamenti" }).click();
          await page.getByText("Connessione non disponibile.").waitFor();
          await page.getByRole("button", { name: /^Informazioni/ }).click();
          const about = page.getByRole("dialog", { name: "Informazioni" });
          assert.equal(await about.locator("dt").filter({ hasText: "Versione catalogo" }).evaluate((node) => node.nextElementSibling.textContent), "5");
          assert.equal(await about.getByText("Diagnostica viewport attiva").count(), 0);
          const version = about.getByRole("button", { name: "Versione applicazione 1.0.1" });
          for (let tap = 0; tap < 5; tap += 1) await version.click();
          await about.getByText("Diagnostica viewport attiva").waitFor();
          await about.getByRole("button", { name: "Disattiva" }).click();
          await about.getByText("Diagnostica viewport attiva").waitFor({ state: "hidden" });
          await page.goto(base + "/exercise/builtin-band-row");
          await page.getByRole("heading", { name: "Rematore con elastico", exact: true }).waitFor();
          await page.getByText("Elastico", { exact: true }).waitFor();
        } finally {
          await browser.close();
        }
      });

      await suite.test(`${engine.name()} · sessione e timer durante il rilascio di una nuova build`, async () => {
        release = first;
        const browser = await engine.launch();
        try {
          const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
          await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
          let page = await context.newPage();
          await page.goto(base + "/settings");
          await page.getByText("Versione 1.0.0", { exact: true }).waitFor();
          await waitForControl(page);
          await seedActiveSession(page);
          const sessionUrl = base + "/sessions/paused-update";
          await page.goto(sessionUrl);
          await page.clock.setFixedTime(new Date());
          const button = (name) => page.getByRole("button", { name, exact: true });
          await button("Seleziona serie 2").click();
          await button("Avvia countdown").click();
          await button("Metti in pausa countdown").click();
          await button("Riprendi countdown").waitFor();
          const saved = await readSession(page);
          assert.equal(saved.session.timer.status, "paused");
          assert.equal(saved.session.timer.remainingMs, 45_000);
          assert.equal(saved.exercise.sets[0].executions[0].result.actual.durationMs, 17_000);

          release = second;
          await page.goto(base + "/settings");
          await button("Verifica aggiornamenti").click();
          await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
          assert.equal(await page.getByText("Versione 1.0.0", { exact: true }).count(), 1);
          assert.equal(await page.getByRole("dialog", { name: "Aggiornamento disponibile" }).count(), 0);
          await page.close();
          await context.setOffline(true);
          page = await context.newPage();
          await page.goto(sessionUrl);
          await button("Riprendi countdown").waitFor();
          const restored = await readSession(page);
          assert.equal(restored.session.status, "in_progress");
          assert.deepEqual(restored.session.timer, saved.session.timer);
          assert.deepEqual(restored.exercise, saved.exercise);
          await button("Azioni allenamento").click();
          await page.getByRole("menuitem", { name: "Termina allenamento" }).click();
          const end = page.getByRole("dialog", { name: "Terminare la sessione?" });
          await end.getByText(/Il timer sarà chiuso/).waitFor();
          await end.getByRole("button", { name: "Termina comunque" }).click();
          await page.getByRole("heading", { name: "Risultati salvati" }).waitFor();
          const completed = await readSession(page);
          assert.equal(completed.session.status, "completed");
          assert.equal(completed.session.timer, undefined);
          assert.deepEqual(completed.exercise, saved.exercise);

          await context.setOffline(false);
          await page.goto(base + "/settings");
          await page.getByText(/^Versione 1\.0\.[01]$/).waitFor();
          const update = page.getByRole("dialog", { name: "Aggiornamento disponibile" });
          if (await page.getByText("Versione 1.0.0", { exact: true }).isVisible()) {
            await button("Verifica aggiornamenti").click();
            await update.getByRole("button", { name: "Aggiorna ora" }).click();
          }
          await page.getByText("Versione 1.0.1", { exact: true }).waitFor();
          assert.deepEqual(await readSession(page), completed);
        } finally {
          await browser.close();
        }
      });
    }
  } finally {
    if (server.listening) await new Promise((done) => server.close(done));
    await rm(root, { recursive: true, force: true });
  }
});
