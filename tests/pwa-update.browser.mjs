import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { test } from "node:test";
import { chromium, webkit } from "playwright";
import { build } from "vite";

const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };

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
    await build({ mode: "production", build: { outDir: first }, logLevel: "error" });
    await build({ mode: "production", define: { __APP_VERSION__: JSON.stringify("1.0.1") }, build: { outDir: second }, logLevel: "error" });
    await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
    const base = `http://127.0.0.1:${server.address().port}`;

    for (const engine of [chromium, webkit]) {
      await suite.test(engine.name(), async () => {
        release = first;
        const browser = await engine.launch();
        try {
          const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
          const page = await context.newPage();
          page.setDefaultTimeout(12_000);
          await page.goto(base);
          await page.getByRole("heading", { name: "Inizia qui" }).waitFor();
          await page.evaluate(async () => {
            await navigator.serviceWorker.ready;
            if (!navigator.serviceWorker.controller) {
              await new Promise((done) => navigator.serviceWorker.addEventListener("controllerchange", done, { once: true }));
            }
          });
          assert.equal(await page.getByRole("dialog", { name: "Aggiornamento disponibile" }).count(), 0);
          await page.goto(base + "/settings");
          await page.getByText("1.0.0", { exact: true }).waitFor();
          await page.getByRole("button", { name: "Aumenta peso" }).click();
          await page.waitForFunction(async () => {
            const open = indexedDB.open("Workouts");
            const database = await new Promise((done) => { open.onsuccess = () => done(open.result); });
            const get = database.transaction("appSettings").objectStore("appSettings").get("app");
            const result = await new Promise((done) => { get.onsuccess = () => done(get.result); });
            database.close();
            return result.weightIncrementKg === 3 && result.builtinCatalogVersion === 3;
          });
          const other = await context.newPage();
          await other.goto(base + "/workout-plans/new");
          await other.getByRole("heading", { name: "Nuova scheda" }).waitFor();
          release = second;
          await page.getByRole("button", { name: "Verifica aggiornamenti" }).click();
          const sheet = page.getByRole("dialog", { name: "Aggiornamento disponibile" });
          await sheet.waitFor();
          await sheet.getByRole("button", { name: "Più tardi" }).click();
          await sheet.waitFor({ state: "hidden" });
          assert.equal(await other.getByRole("dialog", { name: "Aggiornamento disponibile" }).count(), 0);
          await page.getByRole("button", { name: "Verifica aggiornamenti" }).click();
          await sheet.getByRole("button", { name: "Aggiorna ora" }).click();
          await sheet.getByText("Chiudi le altre finestre di Workouts e riprova.").waitFor();
          await page.getByText("1.0.0", { exact: true }).waitFor();
          await other.close();
          await sheet.getByRole("button", { name: "Aggiorna ora" }).click();
          await page.getByText("1.0.1", { exact: true }).waitFor();
          await context.setOffline(true);
          await page.reload();
          await page.getByText("1.0.1", { exact: true }).waitFor();
          assert.equal(await page.getByRole("textbox", { name: "Peso", exact: true }).inputValue(), "3");
          assert.equal(await page.locator("dt").filter({ hasText: "Versione catalogo" }).evaluate((node) => node.nextElementSibling.textContent), "3");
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
