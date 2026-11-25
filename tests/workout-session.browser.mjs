import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { preview } from "vite";

let server;
let base;

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  base = server.resolvedUrls.local[0];
});
after(() => server?.close());

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · sessione mobile, ripresa e storico offline`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true });
      const page = await context.newPage();
      await page.route("https://i.ytimg.com/**", (route) => route.abort());
      await page.goto(base);
      await page.getByRole("heading", { name: "Inizia qui" }).waitFor();
      await page.evaluate(async () => {
        const open = indexedDB.open("Workouts");
        const db = await new Promise((resolve, reject) => {
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        const now = new Date().toISOString();
        const tx = db.transaction(["exercises", "exerciseImages", "workoutSessions", "sessionExercises"], "readwrite");
        const completed = new Promise((resolve, reject) => {
          tx.oncomplete = resolve;
          tx.onabort = () => reject(tx.error);
          tx.onerror = () => reject(tx.error);
        });
        const row = { sessionId: "session-check", restSeconds: 60, equipment: "dumbbell" };
        const sets = [{ id: "set-1", reps: 10, weightKg: null, completed: false }];
        tx.objectStore("workoutSessions").put({ id: row.sessionId, workoutName: "Allenamento prova", status: "in_progress", startedAt: now, updatedAt: now });
        tx.objectStore("workoutSessions").put({ id: "session-cancel", workoutName: "Allenamento da annullare", status: "in_progress", startedAt: now, updatedAt: now });
        tx.objectStore("sessionExercises").put({ ...row, id: "row-1", exerciseId: "catalog-1", exerciseName: "Affondi prova", order: 0, notes: "Nota originale", sets });
        tx.objectStore("sessionExercises").put({ ...row, id: "row-2", exerciseId: "catalog-2", exerciseName: "Plank prova", order: 1, equipment: "bodyweight", sets });
        tx.objectStore("sessionExercises").put({ ...row, id: "row-cancel", sessionId: "session-cancel", exerciseId: "catalog-2", exerciseName: "Plank prova", order: 0, sets });
        tx.objectStore("exercises").put({ id: "catalog-1", name: "Affondi prova", type: "strength", source: "custom", muscleGroup: "quadriceps", equipment: "dumbbell", description: "Tecnica di prova", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", imageId: "session-image", createdAt: now, updatedAt: now });
        tx.objectStore("exerciseImages").put({ id: "session-image", mimeType: "image/png", data: Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg=="), (char) => char.charCodeAt(0)) });
        await completed;
        db.close();
      });
      await page.goto(new URL("/sessions/session-check", base).href);
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();
      assert.equal(await page.getByRole("button", { name: "Rimuovi serie 1" }).count(), 0);
      for (const width of [320, 375, 390, 430]) {
        await page.setViewportSize({ width, height: 568 });
        const layout = await page.evaluate(() => {
          const footer = document.querySelector("[data-form-footer]");
          const position = footer.querySelector("[data-session-position]").getBoundingClientRect();
          const bounds = footer.getBoundingClientRect();
          const right = footer.lastElementChild.getBoundingClientRect();
          const scroll = document.querySelector("[data-form-scroll]").getBoundingClientRect();
          const progress = document.querySelector("[data-form-scroll]").previousElementSibling.getBoundingClientRect();
          const controls = [...document.querySelectorAll('button[aria-label$="completata"], button[aria-label^="Aumenta carico"], button[aria-label^="Diminuisci ripetizioni"]')].filter((button) => button.getClientRects().length);
          const horizontal = controls.filter((button) => !button.hasAttribute("aria-pressed")).every((button) => {
            const input = button.parentElement.querySelector("input");
            return Math.abs(input.getBoundingClientRect().top - button.getBoundingClientRect().top) < 1;
          });
          return {
            fits: document.documentElement.scrollWidth <= innerWidth,
            centered: Math.abs(position.left + position.width / 2 - bounds.left - bounds.width / 2) < 1,
            clear: position.right <= right.left,
            bounded: scroll.top >= progress.bottom - 1 && scroll.bottom <= bounds.top + 1,
            horizontal,
            touch: controls.every((control) => {
              const hit = control.getBoundingClientRect();
              return hit.width >= 44 && hit.height >= 44;
            }),
          };
        });
        assert.deepEqual(layout, { fits: true, centered: true, clear: true, bounded: true, horizontal: true, touch: true }, `viewport ${width}`);
      }
      await page.setViewportSize({ width: 320, height: 568 });
      await page.getByRole("button", { name: "Riproduci video dimostrativo" }).waitFor();
      await page.getByText("Descrizione e tecnica").click();
      await page.getByText("Tecnica di prova").waitFor();
      await page.getByText("Nota originale").waitFor();
      const weight = page.getByRole("textbox", { name: "Carico in kg serie 1" });
      await weight.fill("12,5");
      await weight.press("Enter");
      await page.getByRole("button", { name: "Serie 1 completata" }).click();
      await page.getByText("1/2 serie", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Serie 1 completata" }).click();
      await page.getByText("0/2 serie", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Serie 1 completata" }).click();
      await page.getByRole("button", { name: "Aggiungi serie" }).click();
      await page.getByText("1/3 serie", { exact: true }).waitFor();
      const row = page.getByRole("button", { name: "Serie 1 completata" }).locator("..");
      const beforeEdit = await row.boundingBox();
      await page.getByRole("button", { name: "Modifica", exact: true }).click();
      assert.equal(await page.getByRole("button", { name: "Serie 1 completata" }).count(), 0);
      const remove = page.getByRole("button", { name: "Rimuovi serie 1" });
      const afterEdit = await remove.locator("..").boundingBox();
      assert.deepEqual([afterEdit.width, afterEdit.height], [beforeEdit.width, beforeEdit.height]);
      const removeTarget = await remove.boundingBox();
      assert.ok(removeTarget.width >= 44 && removeTarget.height >= 44);
      page.once("dialog", (dialog) => dialog.dismiss());
      await remove.click();
      await page.getByText("1/3 serie", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Rimuovi serie 2" }).click();
      await page.getByText("1/2 serie", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Aggiungi nota" }).click();
      await page.getByRole("textbox", { name: "Nota della sessione" }).fill("Nota registrata");
      await page.getByRole("button", { name: "Successivo" }).click();
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      assert.equal(await page.getByRole("button", { name: "Riproduci video dimostrativo" }).count(), 0);
      await page.getByRole("button", { name: "Riepilogo", exact: true }).click();
      await page.getByRole("dialog").getByRole("button", { name: /Affondi prova/ }).click();
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();
      assert.equal(await page.getByRole("button", { name: "Rimuovi serie 1" }).count(), 0);
      assert.equal(await weight.inputValue(), "12,5");
      const scroll = page.locator("[data-form-scroll]");
      await scroll.evaluate((target) => {
        function dispatch(type, x) {
          const touch = { clientX: x, clientY: 160, identifier: 1 };
          const event = new Event(type, { bubbles: true });
          Object.defineProperties(event, { touches: { value: type === "touchstart" ? [touch] : [] }, changedTouches: { value: [touch] } });
          target.dispatchEvent(event);
        }
        dispatch("touchstart", 240);
        dispatch("touchend", 100);
      });
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      await page.waitForFunction(async () => {
        const req = indexedDB.open("Workouts");
        const db = await new Promise((resolve) => { req.onsuccess = () => resolve(req.result); });
        const row = db.transaction("workoutSessions").objectStore("workoutSessions").get("session-check");
        const result = await new Promise((resolve) => { row.onsuccess = () => resolve(row.result); });
        db.close();
        return result.lastSessionExerciseId === "row-2";
      });
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
          await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
        }
      });
      await context.setOffline(true);
      await page.reload();
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      await page.getByRole("button", { name: "Precedente" }).click();
      await page.getByText("Video non disponibile offline.").waitFor();
      await page.getByRole("img", { name: "Dimostrazione di Affondi prova" }).waitFor();
      await page.getByRole("button", { name: "Riepilogo esercizi" }).click();
      await page.getByRole("button", { name: "Termina allenamento" }).click();
      await page.getByRole("dialog", { name: "Terminare la sessione?" }).getByRole("button", { name: "Termina comunque" }).click();
      await page.getByText("Sessione terminata").waitFor();
      await page.getByRole("button", { name: "Espandi tutti" }).click();
      await page.getByText("Nota registrata").waitFor();
      await page.getByText("Corpo libero", { exact: true }).waitFor();
      await page.getByText("125 kg", { exact: true }).waitFor();
      await page.goto(new URL("/sessions", base).href);
      await page.getByRole("link", { name: /Allenamento prova/ }).click();
      await page.getByText("Sessione terminata").waitFor();
      await page.goto(new URL("/sessions/session-cancel", base).href);
      await page.getByRole("button", { name: "Azioni allenamento" }).click();
      await page.getByRole("menuitem", { name: "Annulla allenamento" }).click();
      await page.getByRole("dialog", { name: "Annullare l’allenamento?" }).getByRole("button", { name: "Annulla allenamento" }).click();
      await page.waitForURL(base);
    } finally {
      await browser.close();
    }
  });
}
