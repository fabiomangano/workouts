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

async function homeActionsLayout(page, action, details) {
  await action.waitFor();
  const circle = await action.locator(":scope > span").first().boundingBox();
  const label = await action.getByText(/^(Inizia allenamento|Riprendi sessione)$/).boundingBox();
  const header = await page.locator("header").boundingBox();
  const navigation = await page.getByRole("navigation", { name: "Navigazione principale" }).boundingBox();
  const viewport = page.viewportSize();
  const heading = page.getByRole("heading", { name: "Allenamento A" });
  const composition = heading.locator("..");
  const group = await composition.boundingBox();
  const status = composition.locator(":scope > p").first();
  const statusBox = await status.boundingBox();
  const title = await heading.boundingBox();
  const metadata = heading.locator("+ p");
  const metadataBox = await metadata.boundingBox();
  const main = await page.locator("main").boundingBox();
  const photo = page.locator('[data-home-backdrop] img[src="/images/man-pullup.jpg"]');
  await photo.waitFor();
  assert.deepEqual(await photo.boundingBox(), { x: 0, y: 0, ...viewport });
  const { objectFit, objectPosition, maskImage } = await photo.evaluate((image) => {
    const style = getComputedStyle(image);
    return { objectFit: style.objectFit, objectPosition: style.objectPosition, maskImage: style.maskImage };
  });
  assert.equal(objectFit, "cover");
  assert.equal(objectPosition, "50% calc(50% + 48px)");
  assert.equal(maskImage, "none");
  const shade = page.locator(".app-viewport-backdrop-shade");
  const topFade = await shade.evaluate((layer) => getComputedStyle(layer, "::after").backgroundImage);
  assert.match(topFade, /^linear-gradient\(.*48px.*148px/);
  assert.equal(circle.width, 72);
  assert.equal(circle.height, circle.width);
  assert.equal(title.y - statusBox.y - statusBox.height, 16);
  assert.equal(metadataBox.y - title.y - title.height, 10);
  assert.equal(circle.y - metadataBox.y - metadataBox.height, 32);
  assert.equal(label.y - circle.y - circle.height, 10);
  assert.ok(Math.abs(group.y + group.height / 2 - (main.y + main.height / 2)) < 1);
  const progress = page.getByRole("progressbar", { name: "Esercizi completati" });
  if (await progress.count()) {
    const bar = await progress.boundingBox();
    const progressText = await page.getByText("Esercizi completati", { exact: true }).boundingBox();
    const progressCount = await page.getByText(/^\d+\/\d+$/).boundingBox();
    const chip = await status.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.paddingBlock, style.paddingInline, style.columnGap, style.alignItems];
    });
    assert.deepEqual(chip, ["6px", "16px", "8px", "center"]);
    const metadataIcons = await metadata.locator("svg").all();
    assert.equal(metadataIcons.length, 2);
    for (const icon of metadataIcons) {
      const bounds = await icon.boundingBox();
      assert.equal(bounds.width, 13);
      assert.equal(bounds.height, 13);
      assert.equal(bounds.y + bounds.height / 2, metadataBox.y + metadataBox.height / 2);
    }
    assert.equal(await page.getByText("Vedi allenamento", { exact: true }).count(), 0);
    assert.equal(bar.width, 200);
    assert.equal(bar.height, 5);
    assert.equal(bar.x, progressText.x);
    assert.equal(bar.x + bar.width, progressCount.x + progressCount.width);
    assert.equal(progressText.y - label.y - label.height, 24);
    assert.equal(bar.y - progressText.y - progressText.height, 8);
    assert.equal(bar.y + bar.height, group.y + group.height);
  } else {
    const secondary = await details.boundingBox();
    assert.equal(secondary.y - label.y - label.height, 32);
    assert.equal(secondary.height, 44);
  }
  assert.ok(group.y > header.y + header.height);
  assert.ok(group.y + group.height < navigation.y);
  assert.ok(navigation.y + navigation.height <= viewport.height);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await action.locator("svg").getAttribute("fill"), "currentColor");

  if (details) {
    const contrast = await details.evaluate((button) => {
      const context = document.createElement("canvas").getContext("2d");
      const style = getComputedStyle(button);
      const luminance = ([red, green, blue]) => [red, green, blue].map((component) => component / 255)
        .map((component) => component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4)
        .reduce((value, component, index) => value + component * [0.2126, 0.7152, 0.0722][index], 0);
      context.fillStyle = "white";
      context.fillRect(0, 0, 1, 1);
      context.fillStyle = style.backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const background = luminance(context.getImageData(0, 0, 1, 1).data);
      context.fillStyle = style.color;
      context.fillRect(0, 0, 1, 1);
      const foreground = luminance(context.getImageData(0, 0, 1, 1).data);
      return (foreground + 0.05) / (background + 0.05);
    });
    assert.ok(contrast >= 4.5, `contrasto della CTA secondaria: ${contrast}`);
  }
  return { circle, navigation };
}

async function savedSessionState(page) {
  return page.evaluate(async () => {
    const request = indexedDB.open("Workouts");
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = db.transaction(["workoutSessions", "sessionExercises"]);
    try {
      return await Promise.all(["workoutSessions", "sessionExercises"].map((table) => new Promise((resolve, reject) => {
        const rows = transaction.objectStore(table).getAll();
        rows.onsuccess = () => resolve(rows.result);
        rows.onerror = () => reject(rows.error);
      })));
    } finally {
      db.close();
    }
  });
}

async function dragBottomSheet(page, sheet, distance) {
  const handle = sheet.locator("[data-sheet-drag-handle]");
  const grip = await handle.boundingBox();
  const top = (await sheet.boundingBox()).y;
  const point = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
  assert.equal(await handle.evaluate((element) => getComputedStyle(element).touchAction), "none");

  const touch = page.context().browser().browserType().name() === "chromium" ? await page.context().newCDPSession(page) : null;
  if (touch) {
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  } else {
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
  }
  try {
    if (touch) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ ...point, y: point.y + distance }] });
    } else {
      await page.mouse.move(point.x, point.y + distance, { steps: 4 });
    }
    await page.waitForFunction((expectedTop) => Math.abs(document.querySelector('[role="dialog"][data-dragging]')?.getBoundingClientRect().y - expectedTop) < 1, top + distance);
  } finally {
    if (touch) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await touch.detach();
    } else {
      await page.mouse.up();
    }
  }
  return top;
}

function bottomSheetColors(sheet) {
  return sheet.evaluate((element) => {
    const surface = getComputedStyle(element);
    const card = element.querySelector("a");
    return [surface.backgroundColor, surface.borderTopColor, surface.color,
      getComputedStyle(card).backgroundColor, getComputedStyle(card.querySelector("svg")).color];
  });
}

function databaseSnapshot(page) {
  return page.evaluate(async () => {
    const open = indexedDB.open("Workouts");
    const database = await new Promise((resolve, reject) => {
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const names = Array.from(database.objectStoreNames);
      const transaction = database.transaction(names);
      const entries = await Promise.all(names.map(async (name) => {
        const request = transaction.objectStore(name).getAll();
        const rows = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        return [name, rows.map((row) => {
          delete row.createdAt;
          delete row.updatedAt;
          return row;
        })];
      }));
      return Object.fromEntries(entries);
    } finally {
      database.close();
    }
  });
}

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · ripristino del database iniziale dalle informazioni offline`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.goto(new URL("/settings", base).href);
      await page.getByRole("heading", { name: "Impostazioni" }).waitFor();
      const initial = await databaseSnapshot(page);
      assert.ok(initial.exercises.length > 0);
      assert.equal(initial.appSettings[0].weightIncrementKg, 2.5);
      await page.evaluate(async (builtinId) => {
        const open = indexedDB.open("Workouts");
        const database = await new Promise((resolve, reject) => {
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        const transaction = database.transaction(Array.from(database.objectStoreNames), "readwrite");
        const now = new Date().toISOString();
        const timestamp = { createdAt: now, updatedAt: now };
        const sets = [{ id: "reset-set", reps: 10, weightKg: null }];
        await new Promise((resolve, reject) => {
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
          const preferences = transaction.objectStore("appSettings").get("app");
          preferences.onsuccess = () => transaction.objectStore("appSettings").put({ ...preferences.result, weightIncrementKg: 6 });
          transaction.objectStore("workoutPlans").put({ id: "reset-plan", name: "Scheda da eliminare", isActive: true, durationWeeks: null, ...timestamp });
          transaction.objectStore("workouts").put({ id: "reset-workout", planId: "reset-plan", name: "Allenamento da eliminare", weekdays: [1], order: 0, ...timestamp });
          transaction.objectStore("exercises").delete(builtinId);
          transaction.objectStore("exercises").put({ id: "reset-exercise", name: "Esercizio da eliminare", source: "custom", type: "strength", equipment: "bodyweight", muscleGroup: "quadriceps", imageId: "reset-image", ...timestamp });
          transaction.objectStore("exerciseConfigurations").put({ id: "reset-config", workoutId: "reset-workout", exerciseId: "reset-exercise", restSeconds: 60, order: 0, sets, ...timestamp });
          transaction.objectStore("workoutSessions").put({ id: "reset-session", workoutId: "reset-workout", workoutName: "Allenamento da eliminare", status: "in_progress", startedAt: now, ...timestamp });
          transaction.objectStore("sessionExercises").put({ id: "reset-session-exercise", sessionId: "reset-session", exerciseId: "reset-exercise", exerciseName: "Esercizio da eliminare", restSeconds: 60, order: 0, sets: [{ ...sets[0], completed: false }] });
          const pixel = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jfR8AAAAASUVORK5CYII="), (character) => character.charCodeAt(0));
          transaction.objectStore("exerciseImages").put({ id: "reset-image", mimeType: "image/png", data: pixel });
        });
        database.close();
      }, initial.exercises[0].id);
      const modified = await databaseSnapshot(page);
      assert.notDeepEqual(modified, initial);
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);

      const about = page.getByRole("dialog", { name: "Informazioni" });
      const reset = about.getByRole("button", { name: "Ripristina database" });
      await page.getByRole("button", { name: /^Informazioni/ }).click();
      assert.equal(await reset.count(), 0);
      const version = about.getByRole("button", { name: /^Versione applicazione/ });
      for (let tap = 0; tap < 5; tap += 1) await version.click();
      await about.getByText("Diagnostica viewport attiva").waitFor();
      assert.ok((await reset.boundingBox()).y > (await about.getByRole("button", { name: "Disattiva" }).boundingBox()).y);

      page.once("dialog", (dialog) => dialog.dismiss());
      await reset.click();
      assert.deepEqual(await databaseSnapshot(page), modified);

      const reloaded = page.waitForEvent("domcontentloaded");
      page.once("dialog", (dialog) => dialog.accept());
      await reset.click();
      await reloaded;
      await page.getByRole("heading", { name: "Impostazioni" }).waitFor();
      assert.deepEqual(await databaseSnapshot(page), initial);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · crediti e miniature offline dalle impostazioni`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.goto(new URL("/settings", base).href);
      await page.getByRole("heading", { name: "Impostazioni" }).waitFor();
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);

      const application = page.getByRole("region", { name: "Applicazione" });
      const information = application.getByRole("button", { name: /^Informazioni/ });
      const credits = application.getByRole("link", { name: /^Crediti e licenze/ });
      assert.ok((await credits.boundingBox()).y > (await information.boundingBox()).y);
      await information.click();
      const about = page.getByRole("dialog", { name: "Informazioni" });
      assert.equal(await about.getByRole("link", { name: /^Crediti e licenze/ }).count(), 0);
      await about.getByRole("button", { name: "Fine" }).click();
      await credits.click();
      await page.getByRole("heading", { name: "Crediti e licenze" }).waitFor();
      await page.reload();
      await page.getByRole("heading", { name: "Crediti e licenze" }).waitFor();

      const photos = page.getByRole("region", { name: "Fotografie" }).locator("img");
      await page.waitForFunction(() => {
        const images = [...document.querySelectorAll("section[aria-labelledby='photo-credits-heading'] img")];
        return images.length === 3 && images.every((image) => image.complete && image.naturalWidth > 0);
      });
      assert.deepEqual(await photos.evaluateAll((images) => images.map((image) => [image.getAttribute("src"), image.clientWidth, image.clientHeight])), [
        ["/images/woman-squat.jpg", 52, 52],
        ["/images/man-pullup.jpg", 52, 52],
        ["/images/man-sitting.jpg", 52, 52],
      ]);
      const restPhoto = page.getByRole("link", { name: /Giorno di riposo.*Alekon pictures.*Unsplash/ });
      await restPhoto.waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);

      await page.goBack();
      await credits.waitFor();
      await credits.click();
      await page.getByRole("link", { name: "Torna indietro" }).click();
      await credits.click();

      await context.setOffline(false);
      await context.route("https://unsplash.com/**", (route) => route.fulfill({ body: "Fonte esterna" }));
      const externalLinks = [
        [page.getByRole("link", { name: /Squat con bilanciere.*Sushil Ghimire/ }), "https://unsplash.com/photos/greyscale-photo-of-woman-in-bralette-inside-room-5UbIqV58CW8"],
        [page.getByRole("link", { name: /Trazioni alla sbarra.*Edgar Chaparro/ }), "https://unsplash.com/photos/grayscale-photo-of-man-working-out-sHfo3WOgGTU"],
        [restPhoto, "https://unsplash.com/photos/young-man-in-black-athletic-wear-sits-on-striped-pavement--1sBIOYbPj4"],
        [page.getByRole("link", { name: /Unsplash License/ }), "https://unsplash.com/it/licenza"],
      ];
      for (const [link, url] of externalLinks) {
        assert.equal(await link.getAttribute("href"), url);
        const opened = context.waitForEvent("page");
        await link.click();
        const external = await opened;
        await external.waitForURL(url);
        assert.equal(await external.evaluate(() => window.opener), null);
        await external.close();
      }
      await page.getByRole("heading", { name: "Crediti e licenze" }).waitFor();
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · azioni Home standalone e avanzamento della sessione`, async () => {
    const browser = await engine.launch();
    try {
      const viewport = { width: 393, height: 852 };
      const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.goto(base);
      await page.getByRole("heading", { name: "Inizia qui" }).waitFor();
      const defaultPhoto = page.locator('[data-home-backdrop] img[src="/images/woman-squat.jpg"]');
      assert.equal(await defaultPhoto.evaluate((image) => getComputedStyle(image).objectPosition), "50% 50%");
      assert.equal(await defaultPhoto.evaluate((image) => getComputedStyle(image).maskImage), "none");
      assert.equal(await page.locator(".app-viewport-backdrop-shade").evaluate((layer) => getComputedStyle(layer, "::after").backgroundImage), "none");
      await page.evaluate(async () => {
        const request = indexedDB.open("Workouts");
        const db = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const date = new Date();
        const timestamps = { createdAt: date.toISOString(), updatedAt: date.toISOString() };
        const transaction = db.transaction(["workoutPlans", "workouts", "exercises", "exerciseConfigurations"], "readwrite");
        await new Promise((resolve, reject) => {
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
          transaction.objectStore("workoutPlans").add({ id: "home-plan", name: "Scheda di prova", durationWeeks: null, isActive: true, ...timestamps });
          transaction.objectStore("workouts").add({ id: "home-workout", planId: "home-plan", name: "Allenamento A", weekdays: [date.getDay() || 7], order: 0, ...timestamps });
          for (const [order, name] of ["Affondi prova", "Plank prova"].entries()) {
            const exerciseId = `home-exercise-${order}`;
            transaction.objectStore("exercises").add({ id: exerciseId, name, type: "strength", source: "custom", muscleGroup: "quadriceps", equipment: "bodyweight", ...timestamps });
            transaction.objectStore("exerciseConfigurations").add({ id: `home-config-${order}`, workoutId: "home-workout", exerciseId, order, restSeconds: 60, sets: [{ id: `home-set-${order}`, reps: 10, weightKg: null }], ...timestamps });
          }
        });
        db.close();
      });
      await page.reload();

      const start = page.getByRole("button", { name: "Inizia allenamento" });
      const scheduledDetails = page.getByRole("link", { name: "Vedi allenamento" });
      const progress = page.getByRole("progressbar", { name: "Esercizi completati" });
      await page.getByText("Allenamento di oggi").waitFor();
      assert.equal(await progress.count(), 0);
      const scheduledLayout = await homeActionsLayout(page, start, scheduledDetails);
      assert.equal(await start.locator("svg path").count(), 1);
      await page.setViewportSize({ width: 320, height: 568 });
      await homeActionsLayout(page, start, scheduledDetails);
      await page.setViewportSize(viewport);
      await scheduledDetails.click();
      await page.getByRole("heading", { name: "Dettaglio allenamento" }).waitFor();
      await page.getByText("Affondi prova", { exact: true }).waitFor();
      assert.deepEqual(await savedSessionState(page), [[], []]);
      await page.getByRole("link", { name: "Home", exact: true }).click();
      await start.getByText("Inizia allenamento").click();
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();
      const sessionUrl = page.url();
      const home = page.getByRole("link", { name: "Torna indietro" });
      await home.click();

      const resume = page.getByRole("button", { name: "Riprendi sessione" });
      await page.getByText("In corso", { exact: true }).waitFor();
      await page.getByText("<1 min", { exact: true }).waitFor();
      await page.getByText("2 esercizi", { exact: true }).waitFor();
      await page.getByText("0/2", { exact: true }).waitFor();
      assert.equal(await progress.getAttribute("aria-valuenow"), "0");
      assert.equal(await progress.getAttribute("aria-valuemax"), "2");
      assert.equal(await progress.getAttribute("aria-valuetext"), "0 di 2 esercizi completati");
      const runningLayout = await homeActionsLayout(page, resume);
      assert.deepEqual(runningLayout.navigation, scheduledLayout.navigation);
      assert.equal(runningLayout.circle.x, scheduledLayout.circle.x);
      assert.ok(Math.abs(runningLayout.circle.y - scheduledLayout.circle.y) <= 28);
      assert.equal(await resume.locator("svg path").count(), 2);
      await page.setViewportSize({ width: 320, height: 568 });
      await homeActionsLayout(page, resume);
      await page.setViewportSize(viewport);
      await resume.click();
      await page.waitForURL(sessionUrl);
      await page.getByRole("button", { name: "Successivo" }).click();
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      await home.click();
      await page.getByText("0/2", { exact: true }).waitFor();
      await resume.click();
      await page.getByRole("button", { name: "Precedente" }).click();
      await page.getByRole("button", { name: "Serie 1 completata" }).click();
      await page.getByText("1/2 serie", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Successivo" }).click();
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      await home.click();
      await page.getByText("1/2", { exact: true }).waitFor();
      assert.equal(await progress.getAttribute("aria-valuenow"), "1");
      await page.waitForFunction(() => {
        const bar = document.querySelector('[aria-label="Esercizi completati"]');
        return bar?.firstElementChild.getBoundingClientRect().width === 100;
      });

      const saved = await savedSessionState(page);
      assert.equal(saved[0].length, 1);
      assert.equal(saved[0][0].status, "in_progress");

      await resume.click();
      await page.waitForURL(sessionUrl);
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      assert.deepEqual(await savedSessionState(page), saved);

      await page.evaluate(async () => {
        const request = indexedDB.open("Workouts");
        const db = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const transaction = db.transaction("sessionExercises", "readwrite");
        await new Promise((resolve, reject) => {
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
          transaction.objectStore("sessionExercises").clear();
        });
        db.close();
      });
      await home.click();
      await page.getByText("0/0", { exact: true }).waitFor();
      assert.equal(await progress.getAttribute("aria-valuetext"), "0 di 0 esercizi completati");
      assert.equal(await progress.locator(":scope > div").evaluate((element) => element.getBoundingClientRect().width), 0);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · recupero e anticipo dalla Home nel giorno di riposo`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, timezoneId: "Europe/Rome" });
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.clock.setFixedTime(new Date("2026-11-25T12:00:00+01:00"));
      await page.goto(base);
      await page.getByRole("heading", { name: "Inizia qui" }).waitFor();
      await page.evaluate(async () => {
        const request = indexedDB.open("Workouts");
        const db = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const timestamp = "2026-11-23T08:00:00.000Z";
        const dates = { createdAt: timestamp, updatedAt: timestamp };
        const transaction = db.transaction(["workoutPlans", "workouts", "exercises", "exerciseConfigurations", "workoutSessions"], "readwrite");
        await new Promise((resolve, reject) => {
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
          transaction.objectStore("workoutPlans").add({ id: "rest-plan", name: "Scheda riposo", durationWeeks: 1, startDate: "2026-11-23", isActive: true, ...dates });
          transaction.objectStore("workouts").add({ id: "rest-workout", name: "Allenamento A", planId: "rest-plan", weekdays: [1, 2, 4], order: 0, ...dates });
          transaction.objectStore("workouts").add({ id: "empty-workout", name: "Senza esercizi", planId: "rest-plan", weekdays: [5], order: 1, ...dates });
          transaction.objectStore("exercises").add({ id: "rest-exercise", name: "Affondi prova", type: "strength", source: "custom", muscleGroup: "quadriceps", equipment: "bodyweight", ...dates });
          transaction.objectStore("exerciseConfigurations").add({ id: "rest-configuration", workoutId: "rest-workout", exerciseId: "rest-exercise", order: 0, restSeconds: 60, sets: [{ id: "rest-set", reps: 10, weightKg: null }], ...dates });
          transaction.objectStore("workoutSessions").add({ id: "assigned-day", workoutId: "rest-workout", workoutName: "Allenamento A", scheduledDate: "2026-11-24", startedAt: "2026-11-24T08:00:00.000Z", endedAt: "2026-11-24T08:30:00.000Z", status: "completed", ...dates });
        });
        db.close();
      });
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await page.context().setOffline(true);
      await page.reload();

      const title = page.getByRole("heading", { name: "Oggi si recupera" });
      await title.waitFor();
      assert.equal(await title.innerText(), "Oggi si\nrecupera");
      await page.locator('[data-home-backdrop] img[src="/images/man-sitting.jpg"]').waitFor();
      const subtitle = await page.getByText("Il recupero è parte dell'allenamento.", { exact: true }).boundingBox();
      const restAction = page.getByRole("button", { name: "Allenati comunque" });
      const actionBox = await restAction.boundingBox();
      assert.equal(actionBox.height, 44);
      assert.equal(actionBox.y - subtitle.y - subtitle.height, 32);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);

      const createMenu = page.getByRole("button", { name: "Apri menu creazione" });
      const createSheet = page.getByRole("dialog", { name: "Cosa vuoi fare?" });
      await createMenu.click();
      await createSheet.waitFor();
      const createColors = await bottomSheetColors(createSheet);
      await dragBottomSheet(page, createSheet, 112);
      await createSheet.waitFor({ state: "hidden" });
      await createMenu.and(page.locator(":focus")).waitFor();

      const sheet = page.getByRole("dialog", { name: "Allenati comunque" });
      const recover = sheet.getByRole("link", { name: /^Recupera allenamento/ });
      const advance = sheet.getByRole("link", { name: /^Anticipa allenamento/ });
      await restAction.click();
      await recover.waitFor();
      await advance.waitFor();
      assert.deepEqual(await bottomSheetColors(sheet), createColors);
      assert.equal(await sheet.getByRole("button", { name: "Chiudi", exact: true }).count(), 0);
      const top = await dragBottomSheet(page, sheet, 32);
      await page.waitForFunction((expectedTop) => Math.abs(document.querySelector('[role="dialog"]')?.getBoundingClientRect().y - expectedTop) < 1, top);
      await dragBottomSheet(page, sheet, 112);
      await sheet.waitFor({ state: "hidden" });
      await restAction.and(page.locator(":focus")).waitFor();
      await restAction.click();
      await recover.click();

      const chooseWorkout = page.getByRole("button", { name: "Scegli sessione per Allenamento A" });
      const start = page.getByRole("button", { name: "Inizia allenamento" });
      await chooseWorkout.click();
      const recoveryDate = page.getByRole("radio", { name: /Recupero.*23 novembre/ });
      await recoveryDate.waitFor();
      assert.equal(await page.getByRole("radio").count(), 1);
      assert.equal(await start.isDisabled(), true);
      await recoveryDate.check();
      await start.click();
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();
      const recoveryUrl = page.url();
      assert.deepEqual((await savedSessionState(page))[0].filter(({ status }) => status === "in_progress").map(({ scheduledDate }) => scheduledDate), ["2026-11-23"]);

      await page.getByRole("link", { name: "Torna indietro" }).click();
      await page.getByRole("button", { name: "Riprendi sessione" }).click();
      await page.waitForURL(recoveryUrl);
      await page.getByRole("button", { name: "Azioni allenamento" }).click();
      await page.getByRole("menuitem", { name: "Termina allenamento" }).click();
      await page.getByRole("button", { name: "Termina comunque" }).click();
      await page.getByText("Sessione terminata").waitFor();

      await page.getByRole("link", { name: "Torna indietro" }).click();
      await restAction.click();
      await sheet.getByText("Nessun allenamento da recuperare questa settimana.").waitFor();
      assert.equal(await recover.count(), 0);
      await advance.click();
      await chooseWorkout.waitFor();
      assert.equal(await page.getByText("Senza esercizi", { exact: true }).count(), 0);
      await chooseWorkout.click();
      const advanceDate = page.getByRole("radio", { name: /Anticipo.*26 novembre/ });
      await advanceDate.waitFor();
      assert.equal(await page.getByRole("radio").count(), 1);
      await advanceDate.check();
      await start.click();
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();

      const [sessions] = await savedSessionState(page);
      assert.equal(sessions.length, 3);
      assert.deepEqual(sessions.filter(({ status }) => status === "in_progress").map(({ scheduledDate }) => scheduledDate), ["2026-11-26"]);
      assert.equal(sessions.find(({ scheduledDate }) => scheduledDate === "2026-11-23").status, "completed");
      await page.getByRole("link", { name: "Torna indietro" }).click();
      await page.getByRole("button", { name: "Riprendi sessione" }).waitFor();
    } finally {
      await browser.close();
    }
  });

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
