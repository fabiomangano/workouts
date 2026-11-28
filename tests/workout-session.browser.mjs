import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { preview } from "vite";

let server;
let base;
const homeViewports = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  base = server.resolvedUrls.local[0];
});
after(() => server?.close());

async function expectHomeGhostLink(link) {
  const appearance = await link.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.borderTopWidth, style.boxShadow, style.fontSize];
  });
  assert.deepEqual(appearance, ["rgba(0, 0, 0, 0)", "0px", "none", "12px"]);
}

async function homeActionsLayout(page, action, details) {
  await action.waitFor();
  const play = action.locator(":scope > span > span");
  const circle = await play.boundingBox();
  const graphic = await action.locator(":scope > span").first().boundingBox();
  const label = await action.getByText(/^(Inizia allenamento|Riprendi sessione)$/).boundingBox();
  const header = await page.locator("header").boundingBox();
  const nav = page.getByRole("navigation", { name: "Navigazione principale" });
  const navigation = await nav.boundingBox();
  const add = nav.getByRole("button", { name: "Apri menu creazione" });
  const addTarget = await add.boundingBox();
  const addCircle = await add.locator(":scope > span").boundingBox();
  const settings = await page.getByRole("link", { name: "Apri impostazioni" }).boundingBox();
  const viewport = page.viewportSize();
  const heading = page.getByRole("heading", { name: "Allenamento A" });
  const information = heading.locator("../..");
  const composition = information.locator("..");
  const group = await composition.boundingBox();
  const status = information.locator(":scope > p");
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
  assert.match(topFade, /^linear-gradient\(.*48px.*96px/);
  assert.match(await shade.evaluate((layer) => getComputedStyle(layer).backgroundImage), /^linear-gradient\(/);
  assert.equal(circle.width, 64);
  assert.equal(circle.height, circle.width);
  assert.deepEqual([addTarget.width, addTarget.height, addCircle.width, addCircle.height], [44, 44, 40, 40]);
  assert.ok(circle.width >= addCircle.width * 1.5);
  assert.deepEqual([settings.width, settings.height], [44, 44]);
  const infoGap = title.y - statusBox.y - statusBox.height;
  const actionGap = graphic.y - metadataBox.y - metadataBox.height;
  assert.ok(infoGap >= 12 && infoGap <= 16);
  assert.equal(metadataBox.y - title.y - title.height, 8);
  assert.ok(actionGap >= 24 && actionGap <= 28);
  const opticalOffset = group.y + group.height / 2 - (main.y + main.height / 2);
  const progress = page.getByRole("progressbar", { name: "Esercizi completati" });
  assert.ok(opticalOffset >= -32 && opticalOffset <= 12);
  if (details) {
    assert.equal(await progress.count(), 0);
    assert.equal(await action.locator("svg circle").count(), 0);
    assert.equal(label.y - graphic.y - graphic.height, 8);
    assert.equal(await metadata.locator("svg[aria-hidden=true]").count(), 1);
    const secondary = await details.boundingBox();
    const secondaryGap = secondary.y - label.y - label.height;
    assert.ok(secondaryGap >= 16 && secondaryGap <= 24 && secondaryGap < actionGap);
    assert.ok(secondary.width >= 44);
    assert.equal(secondary.height, 44);
    await expectHomeGhostLink(details);
  } else {
    const ring = action.locator(":scope > span > svg");
    const bounds = await ring.boundingBox();
    assert.deepEqual([bounds.width, bounds.height], [86, 86]);
    assert.ok(Math.abs(bounds.x + bounds.width / 2 - (circle.x + circle.width / 2)) < 0.5);
    assert.ok(Math.abs(bounds.y + bounds.height / 2 - (circle.y + circle.height / 2)) < 0.5);
    assert.equal(await ring.getAttribute("stroke-width"), "3");
    assert.equal(await ring.getAttribute("aria-hidden"), "true");
    assert.equal(await ring.evaluate((element) => getComputedStyle(element).pointerEvents), "none");
    assert.equal(await metadata.locator("svg").count(), 0);
    assert.equal(await status.evaluate((element) => getComputedStyle(element).backgroundColor), "rgba(0, 0, 0, 0)");
    assert.equal(await page.getByText("Vedi allenamento", { exact: true }).count(), 0);
    const progressText = await progress.boundingBox();
    assert.equal(label.y - graphic.y - graphic.height, 10);
    assert.equal(progressText.y - label.y - label.height, 10);
    assert.ok(Math.abs(progressText.x + progressText.width / 2 - (circle.x + circle.width / 2)) < 0.5);
  }
  assert.ok(group.y > header.y + header.height);
  assert.ok(group.y + group.height < navigation.y);
  assert.ok(navigation.y + navigation.height <= viewport.height);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await page.locator("main").evaluate((element) => element.scrollHeight <= element.clientHeight), true);
  assert.equal(await play.locator("svg").getAttribute("fill"), "currentColor");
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

async function installDatabaseFixtureWriters(page) {
  await page.addInitScript(() => {
    const scope = { laterality: "none" };
    const target = ({ reps, weightKg }) => ({ mode: "reps_weight", reps, weightKg });
    window.workoutFixture = {
      exercise: (record) => ({ defaultTrackingMode: "reps_weight", defaultLaterality: "none", ...record }),
      configuration: (record) => ({
        ...record, trackingMode: "reps_weight", scope,
        sets: record.sets.map((set) => ({ id: set.id, target: target(set) })),
      }),
      sessionExercise: (record) => ({
        ...record, trackingMode: "reps_weight", scope, exerciseType: null, programmed: { source: "legacy_unknown" },
        sets: record.sets.map((set) => ({
          id: set.id,
          executions: [{
            side: "single", sessionTarget: { source: "legacy_unknown" },
            result: set.completed ? { status: "completed", actual: target(set) } : { status: "pending", draft: target(set) },
          }],
        })),
      }),
    };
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

const exerciseImage = {
  name: "movimento.png", mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==", "base64"),
};
const replacementExerciseImage = {
  ...exerciseImage, name: "sostituzione.png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAADklEQVR4nGNoAAMGFAoAXpUJAdY1eq0AAAAASUVORK5CYII=", "base64"),
};

for (const engine of [chromium, webkit]) {
  test(`${engine.name()} · personalizzazione builtin, video rapido e ripristino offline`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await installDatabaseFixtureWriters(page);
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      const id = "builtin-bench-press";
      const detail = new URL(`/exercise/${id}`, base).href;
      const edit = page.getByRole("link", { name: "Modifica esercizio", exact: true });
      const save = page.getByRole("button", { name: "Salva modifiche", exact: true });
      const name = page.getByLabel("Nome esercizio");
      const addVideo = page.getByRole("button", { name: "Aggiungi video", exact: true });
      const video = page.getByRole("dialog", { name: "Video dimostrativo", exact: true });
      const done = (sheet) => sheet.getByRole("button", { name: "Fine", exact: true }).click();
      const url = "https://www.youtube.com/shorts/9rckBLbVe8c";
      await page.goto(detail);
      await edit.waitFor();
      await page.evaluate(async (exerciseId) => {
        const request = indexedDB.open("Workouts");
        const database = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          const stores = ["workoutPlans", "workouts", "exerciseConfigurations", "workoutSessions", "sessionExercises"];
          const tx = database.transaction(stores, "readwrite");
          const today = new Date();
          const now = today.toISOString();
          const previous = new Date(today.getTime() - 14 * 86400_000).toISOString();
          const stamps = { createdAt: now, updatedAt: now };
          const sets = [{ id: "preserve-set", reps: 8, weightKg: 45 }];
          await new Promise((resolve, reject) => {
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error);
            tx.objectStore("workoutPlans").add({ id: "customized-plan", name: "Scheda esistente", durationWeeks: null, isActive: true, ...stamps });
            tx.objectStore("workouts").add({ id: "customized-workout", name: "Allenamento esistente", planId: "customized-plan", weekdays: [today.getDay() || 7], order: 0, ...stamps });
            tx.objectStore("exerciseConfigurations").add(window.workoutFixture.configuration({ id: "existing-config", workoutId: "customized-workout", exerciseId, order: 0, restSeconds: 75, notes: "Nota originale", sets, ...stamps }));
            tx.objectStore("workoutSessions").add({ id: "existing-session", workoutId: "customized-workout", workoutName: "Allenamento esistente", startedAt: previous, endedAt: previous, status: "completed", ...stamps });
            tx.objectStore("sessionExercises").add(window.workoutFixture.sessionExercise({ id: "existing-exercise", sessionId: "existing-session", exerciseId, exerciseName: "Nome nello storico", equipment: "barbell", order: 0,
              restSeconds: 75, notes: "Nota originale", sets: sets.map((set) => ({ ...set, completed: true })) }));
          });
        } finally {
          database.close();
        }
      }, id);
      const snapshot = await databaseSnapshot(page);
      const original = snapshot.exercises.find((exercise) => exercise.id === id);
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);
      await edit.click();
      await name.waitFor();
      assert.equal(await name.inputValue(), original.name);
      await save.click();
      await page.waitForURL(detail);
      assert.deepEqual(await databaseSnapshot(page), snapshot);

      await addVideo.click();
      await video.getByText(/senza creare una copia nel catalogo/).waitFor();
      const link = video.getByLabel("Link del video");
      await link.fill(url);
      await video.getByRole("button", { name: "Chiudi video dimostrativo" }).click();
      await video.waitFor({ state: "hidden" });
      assert.deepEqual(await databaseSnapshot(page), snapshot);

      await addVideo.click();
      await link.fill(url);
      await page.evaluate((exerciseId) => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (value, ...args) {
          if (this.name === "exercises" && value.id === exerciseId) throw new DOMException("Scrittura video simulata", "ConstraintError");
          return put.call(this, value, ...args);
        };
        window.restoreExercisePut = () => { IDBObjectStore.prototype.put = put; };
      }, id);
      await video.getByRole("button", { name: "Salva video", exact: true }).click();
      assert.match(await video.getByRole("alert").textContent(), /Scrittura video simulata/);
      assert.equal(await link.inputValue(), url);
      assert.deepEqual(await databaseSnapshot(page), snapshot);
      await page.evaluate(() => window.restoreExercisePut());
      await video.getByRole("button", { name: "Salva video", exact: true }).click();
      await video.waitFor({ state: "hidden" });
      await page.getByText("Video non disponibile offline.", { exact: true }).waitFor();
      assert.deepEqual((await databaseSnapshot(page)).exercises.find((exercise) => exercise.id === id).overrides, { videoUrl: url });

      await edit.click();
      await name.fill("Panca personalizzata");
      await page.getByRole("button", { name: "Mobilità", exact: true }).click();
      await page.getByRole("button", { name: /^Gruppo muscolare/ }).click();
      const muscle = page.getByRole("dialog", { name: "Gruppo muscolare", exact: true });
      await muscle.getByRole("button", { name: "Schiena", exact: true }).click();
      await done(muscle);
      await page.getByRole("button", { name: /^Attrezzatura/ }).click();
      const equipment = page.getByRole("dialog", { name: "Attrezzatura", exact: true });
      await equipment.getByRole("button", { name: "Manubri", exact: true }).click();
      await done(equipment);
      await page.getByRole("button", { name: /^Nomi alternativi/ }).click();
      const aliases = page.getByRole("dialog", { name: "Nomi alternativi", exact: true });
      await aliases.getByLabel("Nuovo nome alternativo").fill("Variante personale");
      await done(aliases);
      await page.locator('input[type="file"]').setInputFiles(exerciseImage);
      await done(page.getByRole("dialog", { name: "Immagine esercizio", exact: true }));
      await save.click();
      await page.waitForURL(detail);
      await page.reload();
      await page.getByRole("heading", { name: "Panca personalizzata", exact: true }).waitFor();
      const customized = await databaseSnapshot(page);
      const record = customized.exercises.find((exercise) => exercise.id === id);
      assert.deepEqual([record.name, record.videoUrl, record.source], [original.name, original.videoUrl, "builtin"]);
      assert.deepEqual(record.overrides, {
        videoUrl: url, name: "Panca personalizzata", type: "mobility", muscleGroup: "back", equipment: "dumbbell",
        aliases: [...original.aliases, "Variante personale"], imageId: record.overrides.imageId,
      });
      assert.ok(customized.exerciseImages.some(({ id }) => id === record.overrides.imageId));
      assert.deepEqual(customized.exerciseConfigurations, snapshot.exerciseConfigurations);
      assert.deepEqual(customized.sessionExercises, snapshot.sessionExercises);

      await page.goto(base);
      await page.getByRole("button", { name: "Inizia allenamento" }).click();
      await page.getByRole("heading", { name: "Panca personalizzata", exact: true }).waitFor();
      const session = await databaseSnapshot(page);
      const historical = session.sessionExercises.find(({ id }) => id === "existing-exercise");
      assert.deepEqual(historical, snapshot.sessionExercises[0]);
      assert.ok(session.sessionExercises.some((exercise) => exercise.exerciseName === "Panca personalizzata" && exercise.equipment === "dumbbell"));
      await page.goto(detail);

      const reset = page.getByRole("button", { name: "Ripristina dati originali", exact: true });
      const confirmReset = page.getByRole("dialog", { name: "Ripristinare i dati originali?", exact: true });
      await edit.click();
      await reset.click();
      await confirmReset.getByRole("button", { name: "Ripristina dati", exact: true }).click();
      assert.equal(await name.inputValue(), original.name);
      assert.deepEqual(await databaseSnapshot(page), session);
      await page.getByRole("link", { name: "Chiudi", exact: true }).click();
      await page.getByRole("dialog", { name: "Abbandonare l’esercizio?" }).getByRole("button", { name: "Abbandona esercizio" }).click();
      await page.waitForURL(detail);
      await page.getByRole("heading", { name: "Panca personalizzata", exact: true }).waitFor();
      assert.deepEqual(await databaseSnapshot(page), session);

      await edit.click();
      await reset.click();
      await confirmReset.getByRole("button", { name: "Ripristina dati", exact: true }).click();
      await save.click();
      await page.waitForURL(detail);
      await page.getByRole("heading", { name: original.name, exact: true }).waitFor();
      const restored = await databaseSnapshot(page);
      assert.deepEqual(restored.exercises.find((exercise) => exercise.id === id), original);
      assert.deepEqual(restored.exerciseImages, snapshot.exerciseImages);
      assert.deepEqual(restored.exerciseConfigurations, session.exerciseConfigurations);
      assert.deepEqual(restored.sessionExercises, session.sessionExercises);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · form esercizio, editor fullscreen e salvataggio offline`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "standalone", { value: true });
        const viewport = window.visualViewport;
        const height = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height").get;
        const offsetTop = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "offsetTop").get;
        let overrideHeight, overrideTop;
        Object.defineProperties(viewport, {
          height: { get: () => overrideHeight ?? height.call(viewport) },
          offsetTop: { get: () => overrideTop ?? offsetTop.call(viewport) },
        });
        window.setExerciseKeyboard = (height, top) => {
          overrideHeight = height;
          overrideTop = top;
          viewport.dispatchEvent(new Event("resize"));
        };
      });
      const createUrl = new URL("/exercises/new", base).href;
      const exercisesUrl = new URL("/exercises", base).href;
      const name = page.getByLabel("Nome esercizio", { exact: true });
      const save = page.getByRole("button", { name: "Salva esercizio", exact: true });
      const row = (title) => page.getByRole("button", { name: new RegExp(`^${title}`) });
      const open = (title) => row(title).click();
      const dialog = (title) => page.getByRole("dialog", { name: title, exact: true });
      const done = async (sheet) => {
        await sheet.getByRole("button", { name: "Fine", exact: true }).click();
        await sheet.waitFor({ state: "hidden" });
      };
      const choose = async (title, ...choices) => {
        await open(title);
        const sheet = dialog(title);
        for (const choice of choices) await sheet.getByRole("button", { name: choice, exact: true }).click();
        await done(sheet);
      };
      const addEntries = async (title, field, add, values) => {
        await open(title);
        const sheet = dialog(title);
        for (const [index, value] of values.entries()) {
          await sheet.getByRole("button", { name: add, exact: true }).click();
          const textarea = sheet.getByLabel(`${field} ${index + 1}`, { exact: true });
          await textarea.and(page.locator(":focus")).waitFor();
          await textarea.fill(value);
        }
        await done(sheet);
      };

      await page.goto(createUrl);
      await save.and(page.locator(":enabled")).waitFor();
      assert.equal(await name.inputValue(), "Esercizio 1");
      assert.equal(await page.getByRole("button", { name: "Forza", exact: true }).getAttribute("aria-pressed"), "true");
      await page.getByRole("button", { name: /Gruppo muscolare Petto/ }).waitFor();
      await page.getByRole("button", { name: /Attrezzatura Nessuna/ }).waitFor();
      assert.equal(await page.locator('select, textarea, input[type="url"], [role=dialog]').count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      await save.click();
      await page.waitForURL(exercisesUrl);
      const initial = (await databaseSnapshot(page)).exercises.find(({ name }) => name === "Esercizio 1");
      assert.deepEqual([initial.source, initial.type, initial.muscleGroup, initial.equipment], ["custom", "strength", "chest", ""]);

      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);
      await page.goto(createUrl);
      await save.and(page.locator(":enabled")).waitFor();
      assert.equal(await name.inputValue(), "Esercizio 2");
      const beforeDraft = await databaseSnapshot(page);
      await name.fill("");
      await page.getByRole("button", { name: "Mobilità", exact: true }).click();
      await choose("Gruppo muscolare", "Schiena");
      await choose("Muscoli secondari", "Bicipiti", "Spalle");
      await page.getByRole("button", { name: /Muscoli secondari 2 gruppi/ }).waitFor();
      await open("Muscoli secondari");
      const secondary = dialog("Muscoli secondari");
      assert.equal(await secondary.getByRole("button", { name: "Schiena", exact: true }).count(), 0);
      await secondary.getByRole("button", { name: "Bicipiti", exact: true }).click();
      await secondary.getByRole("button", { name: "Spalle", exact: true }).click();
      await secondary.getByText("0 gruppi selezionati", { exact: true }).waitFor();
      await page.evaluate(() => history.back());
      await secondary.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: /Muscoli secondari 2 gruppi/ }).waitFor();
      await choose("Attrezzatura", "Manubri");

      await open("Video dimostrativo");
      const video = dialog("Video dimostrativo");
      const link = video.getByLabel("Link del video");
      await link.fill("esempio");
      assert.equal(await video.getByRole("button", { name: "Fine" }).isDisabled(), true);
      await link.fill("https://vm.tiktok.com/esempio/");
      assert.match(await video.getByRole("alert").textContent(), /abbreviato/);
      await link.fill("https://www.youtube.com/shorts/9rckBLbVe8c");
      await video.getByText(/salvare il link offline/).waitFor();
      assert.equal(await page.locator("iframe").count(), 0);
      await done(video);
      await page.getByRole("button", { name: /Video dimostrativo YouTube Shorts/ }).waitFor();
      await open("Video dimostrativo");
      await video.getByRole("button", { name: "Rimuovi video" }).click();
      await video.getByRole("button", { name: "Chiudi video dimostrativo" }).click();
      await video.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: /Video dimostrativo YouTube Shorts/ }).waitFor();

      await page.locator('input[type="file"]').setInputFiles(exerciseImage);
      const image = dialog("Immagine esercizio");
      await image.getByRole("img", { name: /Anteprima/ }).waitFor();
      await done(image);
      await page.getByRole("button", { name: /Immagine Immagine caricata/ }).waitFor();
      await open("Immagine");
      await image.getByRole("button", { name: "Sostituisci immagine" }).waitFor();
      await image.locator('input[type="file"]').setInputFiles(replacementExerciseImage);
      await done(image);
      assert.deepEqual(await databaseSnapshot(page), beforeDraft);

      const longText = "Mobilità per le spalle.\n\n" + "Testo su più righe e paragrafi per verificare l’editor. ".repeat(30);
      const overviewRow = row("Panoramica");
      await overviewRow.scrollIntoViewIfNeeded();
      const scroller = page.locator("main[data-form-scroll]");
      const scrollTop = await scroller.evaluate((element) => element.scrollTop);
      assert.ok(scrollTop > 0);
      await overviewRow.click();
      const overview = dialog("Panoramica");
      const description = overview.getByLabel("Testo della panoramica");
      await description.fill("Modifica da scartare");
      const discard = dialog("Annullare le modifiche dell’editor?");
      await overview.getByRole("button", { name: "Torna indietro" }).click();
      await discard.getByRole("button", { name: "Continua a modificare" }).click();
      assert.equal(await description.inputValue(), "Modifica da scartare");
      await page.evaluate(() => history.back());
      await discard.getByRole("button", { name: "Scarta modifiche" }).click();
      await overview.waitFor({ state: "hidden" });
      await overviewRow.click();
      assert.equal(await description.inputValue(), "");
      await description.fill(longText.trim());
      await page.evaluate(() => window.setExerciseKeyboard(300, 20));
      await overview.locator("[data-form-keyboard-open]").waitFor();
      const doneBounds = await overview.getByRole("button", { name: "Fine" }).boundingBox();
      assert.ok(doneBounds.y >= 20 && doneBounds.y + doneBounds.height < 320);
      assert.ok((await description.boundingBox()).y >= doneBounds.y);
      await page.evaluate(() => window.setExerciseKeyboard(undefined, undefined));
      await done(overview);
      await page.waitForFunction((expected) => Math.abs(document.querySelector("main[data-form-scroll]").scrollTop - expected) < 2, scrollTop);

      const steps = ["Siediti", "Solleva le braccia", ...Array.from({ length: 9 }, (_, index) => `Passaggio aggiuntivo ${index + 1}`)];
      const errors = ["Slanciarsi", "Ruotare il busto. ".repeat(40).trim()];
      await addEntries("Istruzioni", "Passaggio", "Aggiungi passaggio", steps);
      await addEntries("Errori comuni", "Errore", "Aggiungi errore", errors);
      await open("Nomi alternativi");
      const aliases = dialog("Nomi alternativi");
      const alias = aliases.getByLabel("Nuovo nome alternativo");
      await alias.fill("  Variante   A  ");
      await alias.press("Enter");
      await alias.fill("variante a");
      assert.equal(await aliases.getByRole("button", { name: "Aggiungi nome alternativo" }).isDisabled(), true);
      await alias.fill("Variante B");
      await aliases.getByRole("button", { name: "Aggiungi nome alternativo" }).click();
      await done(aliases);
      assert.deepEqual(await databaseSnapshot(page), beforeDraft);
      await save.click();
      await page.waitForURL(exercisesUrl);
      const snapshot = await databaseSnapshot(page);
      const exercise = snapshot.exercises.find(({ name }) => name === "Esercizio 2");
      assert.deepEqual(
        [exercise.type, exercise.muscleGroup, exercise.equipment, exercise.secondaryMuscles],
        ["mobility", "back", "dumbbell", ["biceps", "shoulders"]],
      );
      assert.deepEqual(exercise.instructions, steps);
      assert.deepEqual(exercise.commonMistakes, errors);
      assert.deepEqual(exercise.aliases, ["Variante A", "Variante B"]);
      assert.equal(exercise.videoUrl, "https://www.youtube.com/shorts/9rckBLbVe8c");
      assert.equal(exercise.description, longText.trim());
      assert.deepEqual(
        snapshot.exerciseImages.find(({ id }) => id === exercise.imageId)?.data,
        new Uint8Array(replacementExerciseImage.buffer),
      );

      await page.goto(new URL(`/exercises/${exercise.id}/edit`, base).href);
      await name.waitFor();
      assert.equal(await name.inputValue(), "Esercizio 2");
      await open("Panoramica");
      assert.equal(await description.inputValue(), longText.trim());
      await done(overview);
      await open("Istruzioni");
      const instructions = dialog("Istruzioni");
      const secondId = await instructions.getByLabel("Passaggio 2", { exact: true }).getAttribute("id");
      await instructions.getByRole("button", { name: "Rimuovi passaggio 1", exact: true }).click();
      assert.equal(await instructions.getByLabel("Passaggio 1", { exact: true }).getAttribute("id"), secondId);
      await done(instructions);
      await open("Nomi alternativi");
      await aliases.getByRole("button", { name: "Rimuovi Variante A", exact: true }).click();
      await done(aliases);
      await open("Video dimostrativo");
      await link.fill("https://www.tiktok.com/@workouts/video/123456");
      await done(video);
      await page.getByRole("button", { name: /Video dimostrativo TikTok/ }).waitFor();
      await open("Video dimostrativo");
      await video.getByRole("button", { name: "Rimuovi video" }).click();
      await done(video);
      await open("Immagine");
      await image.getByRole("button", { name: "Rimuovi immagine" }).click();
      await done(image);
      assert.deepEqual(await databaseSnapshot(page), snapshot);
      await page.getByRole("button", { name: "Salva modifiche", exact: true }).click();
      await page.waitForURL(new URL(`/exercise/${exercise.id}`, base).href);
      await page.getByText("Variante B", { exact: true }).waitFor();
      assert.equal(await page.getByText("Variante A", { exact: true }).count(), 0);
      const final = await databaseSnapshot(page);
      const updated = final.exercises.find(({ id }) => id === exercise.id);
      assert.deepEqual(updated.instructions, steps.slice(1));
      assert.equal(updated.videoUrl, undefined);
      assert.equal(updated.imageId, undefined);
      assert.equal(final.exerciseImages.some(({ id }) => id === exercise.imageId), false);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · duplicazione esercizio atomica con immagine indipendente`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.route("https://i.ytimg.com/**", (route) => route.abort());
      const detail = new URL("/exercise/builtin-pull-up", base).href;
      const duplicate = page.getByRole("link", { name: "Duplica esercizio", exact: true });
      const name = page.getByLabel("Nome esercizio", { exact: true });
      const save = page.getByRole("button", { name: "Salva esercizio", exact: true });
      await page.goto(detail);
      await duplicate.waitFor();
      await page.evaluate(async (bytes) => {
        const open = indexedDB.open("Workouts");
        const database = await new Promise((resolve, reject) => {
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        try {
          const transaction = database.transaction(["exercises", "exerciseImages"], "readwrite");
          const finished = new Promise((resolve, reject) => {
            transaction.oncomplete = resolve;
            transaction.onabort = () => reject(transaction.error);
          });
          const exercises = transaction.objectStore("exercises");
          const exercise = exercises.get("builtin-pull-up");
          exercise.onsuccess = () => exercises.put({ ...exercise.result, imageId: "original-image" });
          transaction.objectStore("exerciseImages").add({ id: "original-image", mimeType: "image/png", data: Uint8Array.from(bytes) });
          await finished;
        } finally {
          database.close();
        }
      }, [...exerciseImage.buffer]);
      const baseline = await databaseSnapshot(page);
      const original = baseline.exercises.find(({ id }) => id === "builtin-pull-up");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);

      await duplicate.click();
      await name.waitFor();
      assert.equal(await name.inputValue(), `${original.name} (copia)`);
      await page.getByRole("button", { name: /Immagine Immagine caricata/ }).waitFor();
      await page.getByRole("button", { name: "Nomi alternativi 3 nomi", exact: true }).waitFor();
      assert.deepEqual(await databaseSnapshot(page), baseline);
      await name.fill("Copia annullata");
      await page.getByRole("link", { name: "Chiudi", exact: true }).click();
      await page.getByRole("dialog", { name: "Abbandonare l’esercizio?" }).getByRole("button", { name: "Abbandona esercizio" }).click();
      await page.waitForURL(detail);
      assert.deepEqual(await databaseSnapshot(page), baseline);

      await duplicate.click();
      await name.waitFor();
      await page.evaluate(() => {
        const originalAdd = IDBObjectStore.prototype.add;
        IDBObjectStore.prototype.add = function (value, ...args) {
          if (this.name === "exercises" && value.name === "Trazioni alla sbarra (copia)") {
            throw new DOMException("Errore di scrittura simulato", "ConstraintError");
          }
          return originalAdd.call(this, value, ...args);
        };
        window.restoreExerciseAdd = () => { IDBObjectStore.prototype.add = originalAdd; };
      });
      await save.click();
      assert.match(await page.getByRole("alert").textContent(), /Errore di scrittura simulato/);
      assert.deepEqual(await databaseSnapshot(page), baseline);
      await page.evaluate(() => window.restoreExerciseAdd());
      await save.click();
      await page.waitForURL(new URL("/exercises", base).href);

      const saved = await databaseSnapshot(page);
      const copy = saved.exercises.find(({ name }) => name === `${original.name} (copia)`);
      assert.equal(copy.source, "custom");
      assert.notEqual(copy.id, original.id);
      assert.notEqual(copy.imageId, original.imageId);
      assert.deepEqual(copy.instructions, original.instructions);
      assert.deepEqual(copy.aliases, original.aliases);
      assert.equal(copy.videoUrl, original.videoUrl);
      assert.deepEqual(saved.exerciseImages.find(({ id }) => id === copy.imageId)?.data, new Uint8Array(exerciseImage.buffer));

      await page.goto(new URL(`/exercises/${copy.id}/edit`, base).href);
      await page.getByRole("button", { name: /^Immagine/ }).click();
      const image = page.getByRole("dialog", { name: "Immagine esercizio" });
      await image.getByRole("button", { name: "Rimuovi immagine" }).click();
      await image.getByRole("button", { name: "Fine" }).click();
      await page.getByRole("button", { name: "Salva modifiche" }).click();
      await page.waitForURL(new URL(`/exercise/${copy.id}`, base).href);
      const final = await databaseSnapshot(page);
      assert.deepEqual(final.exercises.find(({ id }) => id === original.id), original);
      assert.deepEqual(final.exerciseImages, baseline.exerciseImages);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · dettaglio esercizio, tecnica e media anche offline`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.route("https://i.ytimg.com/**", (route) => route.abort());
      const playerRequests = [];
      await context.route("https://www.youtube-nocookie.com/embed/**", (route) => {
        playerRequests.push(route.request().url());
        return route.fulfill({ contentType: "text/html", body: "<p>Video dimostrativo</p>" });
      });
      const detail = (id) => new URL(`/exercise/${id}`, base).href;
      await page.goto(detail("builtin-pull-up"));
      await page.getByRole("heading", { name: "Trazioni alla sbarra", exact: true }).waitFor();
      const header = page.getByRole("banner");
      await header.getByRole("heading", { name: "Dettaglio esercizio" }).waitFor();
      await header.getByRole("link", { name: "Torna indietro" }).waitFor();
      await page.getByText("Pull-up · Trazioni presa prona · Pullups", { exact: true }).waitFor();
      await page.getByText("Forza", { exact: true }).waitFor();
      await page.getByText("Sbarra", { exact: true }).waitFor();
      const muscles = page.getByRole("region", { name: "Muscoli coinvolti" });
      await muscles.getByText("Bicipiti, Spalle", { exact: true }).waitFor();
      const media = page.getByRole("region", { name: "Contenuti multimediali" });
      const play = media.getByRole("button", { name: "Riproduci video dimostrativo YouTube", exact: true });
      await play.waitFor();
      assert.equal(await media.getByRole("button").count(), 1);
      assert.equal(await page.locator("iframe").count(), 0);
      assert.equal(playerRequests.length, 0);
      assert.ok((await play.boundingBox()).y < (await muscles.boundingBox()).y);
      const preview = await play.locator(":scope > span").first().boundingBox();
      assert.ok(Math.abs(preview.width / preview.height - 16 / 9) < 0.02);
      await play.getByText("Video dimostrativo", { exact: true }).click();
      const videoDialog = page.getByRole("dialog", { name: "Video dimostrativo" });
      await videoDialog.waitFor();
      const iframe = videoDialog.locator("iframe");
      const frameBounds = await iframe.boundingBox();
      assert.ok(frameBounds.height > frameBounds.width);
      assert.equal(await iframe.getAttribute("src"), "https://www.youtube-nocookie.com/embed/9rckBLbVe8c");
      await videoDialog.getByRole("button", { name: "Chiudi video" }).click();
      await videoDialog.waitFor({ state: "hidden" });

      const steps = page.getByRole("button", { name: "Come si esegue" });
      const mistakes = page.getByRole("button", { name: "Errori comuni" });
      assert.equal(await steps.getAttribute("aria-expanded"), "true");
      assert.equal(await mistakes.getAttribute("aria-expanded"), "false");
      await page.getByRole("heading", { name: "Panoramica" }).waitFor();
      await page.getByText("Afferra una sbarra stabile con i palmi in avanti e lascia le gambe ferme.", { exact: true }).waitFor();
      await mistakes.press("Enter");
      assert.equal(await steps.getAttribute("aria-expanded"), "true");
      await page.getByText("Usare uno slancio delle gambe per iniziare la salita", { exact: true }).waitFor();
      await steps.press("Space");
      assert.equal(await steps.getAttribute("aria-expanded"), "false");
      assert.equal(await mistakes.getAttribute("aria-expanded"), "true");

      const duplicate = page.getByRole("link", { name: "Duplica esercizio", exact: true });
      await duplicate.scrollIntoViewIfNeeded();
      const duplicateStyle = await duplicate.evaluate((button) => {
        const style = getComputedStyle(button);
        return { border: style.borderTopWidth, background: style.backgroundColor, height: button.offsetHeight, scroll: button.closest("main").scrollTop };
      });
      assert.equal(duplicateStyle.border, "1px");
      assert.equal(duplicateStyle.background, "rgba(0, 0, 0, 0)");
      assert.ok(duplicateStyle.height >= 44 && duplicateStyle.scroll > 0);
      await page.getByText("Crea una copia personalizzabile di questo esercizio.").waitFor();
      await duplicate.click();
      await page.waitForURL(new URL("/exercises/new", base).href);
      const name = page.getByLabel("Nome esercizio");
      await name.waitFor();
      assert.equal(await name.inputValue(), "Trazioni alla sbarra (copia)");
      await page.getByRole("link", { name: "Chiudi" }).click();
      await duplicate.waitFor();

      const longName = "Mobilità".repeat(15);
      await page.evaluate(async (name) => {
        const request = indexedDB.open("Workouts");
        const database = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const transaction = database.transaction(["exercises", "exerciseImages"], "readwrite");
        const finished = new Promise((resolve, reject) => {
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
        });
        const now = new Date().toISOString();
        const common = { type: "mobility", source: "custom", muscleGroup: "back", equipment: "bodyweight", createdAt: now, updatedAt: now };
        const exercises = transaction.objectStore("exercises");
        exercises.put({ ...common, id: "detail-photo", name, aliases: ["  Variante 1  ", "", "Variante 2"], imageId: "detail-image" });
        exercises.put({ ...common, id: "detail-video", name: "Video con immagine locale", imageId: "detail-image",
          videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", commonMistakes: ["Movimento troppo rapido"] });
        exercises.put({ ...common, id: "detail-text", name: "Solo descrizione", description: "Descrizione di prova", instructions: ["  "], commonMistakes: [""] });
        exercises.put({ ...common, id: "detail-missing-thumb", name: "Video senza miniatura", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", instructions: ["Muoviti con controllo"] });
        const data = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg=="), (char) => char.charCodeAt(0));
        transaction.objectStore("exerciseImages").put({ id: "detail-image", mimeType: "image/png", data });
        await finished;
        database.close();
      }, longName);

      await page.goto(detail("detail-photo"));
      await page.getByRole("heading", { name: longName }).waitFor();
      await page.getByText("Variante 1 · Variante 2", { exact: true }).waitFor();
      assert.equal(await page.getByText("Nomi alternativi", { exact: true }).count(), 0);
      assert.equal(await muscles.getByText("Secondari", { exact: true }).count(), 0);
      await media.getByRole("img", { name: `Dimostrazione di ${longName}` }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      assert.equal(await play.count(), 0);
      assert.equal(await page.getByRole("heading", { name: "Panoramica" }).count(), 0);
      assert.equal(await page.getByRole("heading", { name: "Tecnica di esecuzione" }).count(), 0);

      await page.goto(detail("detail-text"));
      await page.getByRole("heading", { name: "Panoramica" }).waitFor();
      assert.equal(await media.count(), 0);
      assert.equal(await page.getByRole("heading", { name: "Tecnica di esecuzione" }).count(), 0);

      await page.goto(detail("detail-missing-thumb"));
      await play.waitFor();
      await play.evaluate((button) => button.querySelector('img[src^="https:"]')?.dispatchEvent(new Event("error")));
      await play.locator("img").waitFor({ state: "detached" });
      assert.equal(await steps.getAttribute("aria-expanded"), "true");
      assert.equal(await mistakes.count(), 0);
      await page.goto(detail("detail-video"));
      await play.evaluate((button) => button.querySelector('img[src^="https:"]')?.dispatchEvent(new Event("error")));
      const localPreview = play.locator('img[src^="blob:"]');
      await localPreview.waitFor();
      assert.equal(await localPreview.evaluate((image) => getComputedStyle(image).objectFit), "contain");
      assert.equal(await steps.count(), 0);
      assert.equal(await mistakes.getAttribute("aria-expanded"), "false");
      await media.getByRole("button", { name: "Immagine", exact: true }).click();
      await media.getByRole("img", { name: "Dimostrazione di Video con immagine locale" }).waitFor();

      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);
      await page.reload();
      await page.getByText("Video non disponibile offline.", { exact: true }).waitFor();
      await media.getByRole("img", { name: "Dimostrazione di Video con immagine locale" }).waitFor();
      assert.equal(await play.count(), 0);
      assert.equal(await page.locator("iframe").count(), 0);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · catalogo senza placeholder e azioni del pannello Filtri`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      const catalogChunk = "**/assets/Exercises-*.js";
      const { promise: chunkPaused, resolve: resumeChunk } = Promise.withResolvers();
      await page.route(catalogChunk, async (route) => {
        await chunkPaused;
        await route.continue();
      });
      try {
        const chunkRequested = page.waitForRequest(catalogChunk);
        await page.goto(new URL("/exercises", base).href, { waitUntil: "domcontentloaded" });
        await chunkRequested;
        await page.getByRole("heading", { name: "Esercizi", exact: true }).waitFor();
        assert.equal(await page.getByText(/^Caricamento/).count(), 0);
      } finally {
        resumeChunk();
      }

      const filters = page.getByRole("button", { name: "Filtri", exact: true });
      const sheet = page.getByRole("dialog", { name: "Filtri" });
      const mobility = sheet.getByRole("button", { name: "Mobilità", exact: true });
      const reset = sheet.getByRole("button", { name: "Reimposta", exact: true });
      const apply = sheet.getByRole("button", { name: "Mostra esercizi", exact: true });
      await filters.click();
      await sheet.waitFor();
      assert.equal(await sheet.getByRole("button", { name: "Chiudi filtri" }).count(), 0);
      assert.equal(await reset.isDisabled(), true);
      const [resetBounds, applyBounds] = await Promise.all([reset.boundingBox(), apply.boundingBox()]);
      assert.ok(Math.abs(resetBounds.width - applyBounds.width) < 1);
      assert.equal(resetBounds.height, 52);
      assert.equal(resetBounds.height, applyBounds.height);
      await mobility.click();
      assert.equal(await mobility.getAttribute("aria-pressed"), "true");
      assert.equal(await reset.isEnabled(), true);
      const outline = await reset.evaluate((button) => {
        const style = getComputedStyle(button);
        return [style.borderTopWidth, style.backgroundColor];
      });
      assert.deepEqual(outline, ["1px", "rgba(0, 0, 0, 0)"]);
      await dragBottomSheet(page, sheet, 112);
      await sheet.waitFor({ state: "hidden" });
      await filters.and(page.locator(":focus")).waitFor();
      await filters.click();
      assert.equal(await mobility.getAttribute("aria-pressed"), "false");
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "hidden" });
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · ripristino del database iniziale dalle informazioni offline`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await installDatabaseFixtureWriters(page);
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
          transaction.objectStore("exercises").put(window.workoutFixture.exercise({ id: "reset-exercise", name: "Esercizio da eliminare", source: "custom", type: "strength", equipment: "bodyweight", muscleGroup: "quadriceps", imageId: "reset-image", ...timestamp }));
          transaction.objectStore("exerciseConfigurations").put(window.workoutFixture.configuration({ id: "reset-config", workoutId: "reset-workout", exerciseId: "reset-exercise", restSeconds: 60, order: 0, sets, ...timestamp }));
          transaction.objectStore("workoutSessions").put({ id: "reset-session", workoutId: "reset-workout", workoutName: "Allenamento da eliminare", status: "in_progress", startedAt: now, ...timestamp });
          transaction.objectStore("sessionExercises").put(window.workoutFixture.sessionExercise({ id: "reset-session-exercise", sessionId: "reset-session", exerciseId: "reset-exercise", exerciseName: "Esercizio da eliminare", restSeconds: 60, order: 0, sets: [{ ...sets[0], completed: false }] }));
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

      const confirm = page.getByRole("dialog", { name: "Ripristinare il database iniziale?" });
      await reset.click();
      await confirm.getByRole("button", { name: "Annulla" }).click();
      assert.deepEqual(await databaseSnapshot(page), modified);

      await page.getByRole("button", { name: /^Informazioni/ }).click();
      await reset.click();
      await Promise.all([
        page.waitForEvent("domcontentloaded"),
        confirm.getByRole("button", { name: "Ripristina database" }).click(),
      ]);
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
      const viewport = homeViewports[2];
      const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, reducedMotion: "no-preference" });
      await installDatabaseFixtureWriters(page);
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
            transaction.objectStore("exercises").add(window.workoutFixture.exercise({ id: exerciseId, name, type: "strength", source: "custom", muscleGroup: "quadriceps", equipment: "bodyweight", ...timestamps }));
            transaction.objectStore("exerciseConfigurations").add(window.workoutFixture.configuration({ id: `home-config-${order}`, workoutId: "home-workout", exerciseId, order, restSeconds: 60, sets: [{ id: `home-set-${order}`, reps: 10, weightKg: null }], ...timestamps }));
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
      const playPath = await start.locator("svg path").getAttribute("d");
      for (const size of homeViewports) {
        await page.setViewportSize(size);
        await homeActionsLayout(page, start, scheduledDetails);
      }
      await page.setViewportSize(viewport);
      await scheduledDetails.click();
      const configuration = page.getByRole("heading", { name: "Configura esercizi" });
      await configuration.waitFor();
      await page.getByText("Affondi prova", { exact: true }).waitFor();
      await page.getByRole("link", { name: "Modifica nome e giorni dell’allenamento" }).click();
      await page.getByLabel("Nome allenamento").waitFor();
      await page.getByRole("button", { name: "Salva modifiche", exact: true }).click();
      await configuration.waitFor();
      assert.equal(await page.getByRole("link", { name: "Chiudi" }).getAttribute("href"), "/");
      assert.deepEqual(await savedSessionState(page), [[], []]);
      await page.getByRole("button", { name: "Torna indietro" }).click();
      await page.waitForURL(base);
      await start.getByText("Inizia allenamento").click();
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();
      const sessionUrl = page.url();
      const home = page.getByRole("link", { name: "Torna indietro" });
      await home.click();

      const resume = page.getByRole("button", { name: "Riprendi sessione" });
      const arc = resume.locator("svg circle").nth(1);
      async function expectProgress(completed, total) {
        await page.getByText(`${completed} di ${total} esercizi completati`, { exact: true }).waitFor();
        assert.equal(await progress.getAttribute("aria-valuenow"), String(completed));
        assert.equal(await progress.getAttribute("aria-valuemax"), String(total || 1));
        assert.equal(await progress.getAttribute("aria-valuetext"), `${completed} di ${total}`);
        const circumference = Number(await arc.getAttribute("stroke-dasharray"));
        const offset = Number(await arc.getAttribute("stroke-dashoffset"));
        assert.ok(circumference > 0);
        assert.ok(Math.abs(1 - offset / circumference - (total ? completed / total : 0)) < 0.000001);
        assert.equal(await arc.getAttribute("opacity"), completed ? "1" : "0");
      }

      await page.getByText("Sessione in corso", { exact: true }).waitFor();
      await page.getByText("Meno di 1 min", { exact: true }).waitFor();
      assert.equal(await page.getByText("2 esercizi", { exact: true }).count(), 0);
      await expectProgress(0, 2);
      const runningLayout = await homeActionsLayout(page, resume);
      assert.deepEqual(runningLayout.navigation, scheduledLayout.navigation);
      assert.equal(runningLayout.circle.x, scheduledLayout.circle.x);
      assert.equal(await resume.locator("svg path").getAttribute("d"), playPath);
      assert.equal(await arc.getAttribute("transform"), "rotate(-90 43 43)");
      assert.equal(await arc.getAttribute("stroke-linecap"), "round");
      assert.match(await arc.evaluate((element) => getComputedStyle(element).transitionDuration), /0\.3s/);
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(await arc.evaluate((element) => getComputedStyle(element).transitionDuration), "0s");
      for (const size of homeViewports) {
        await page.setViewportSize(size);
        await homeActionsLayout(page, resume);
      }
      await page.setViewportSize(homeViewports[0]);
      const safeAreas = await page.addStyleTag({ content: "header { padding-top: 47px; } .bottom-navigation { margin-bottom: 34px; }" });
      const safeResume = await resume.boundingBox();
      const safeNav = await page.getByRole("navigation", { name: "Navigazione principale" }).boundingBox();
      assert.ok(safeResume.y + safeResume.height < safeNav.y && safeNav.y + safeNav.height <= 568 - 34);
      await safeAreas.evaluate((style) => style.remove());
      await page.setViewportSize(viewport);
      await resume.click();
      await page.waitForURL(sessionUrl);
      await page.getByRole("button", { name: "Successivo" }).click();
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      await home.click();
      await expectProgress(0, 2);
      await resume.click();
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      const firstSet = page.getByRole("button", { name: "Serie 1 completata" });
      await firstSet.click();
      await firstSet.and(page.locator('[aria-pressed="true"]')).waitFor();
      await home.click();
      await expectProgress(1, 2);

      const saved = await savedSessionState(page);
      assert.equal(saved[0].length, 1);
      assert.equal(saved[0][0].status, "in_progress");
      const startedAt = Date.parse(saved[0][0].startedAt);
      await page.clock.setFixedTime(new Date(startedAt + 12 * 60_000));
      await page.getByText("12 min di allenamento", { exact: true }).waitFor();
      await page.clock.setFixedTime(new Date(startedAt + 75 * 60_000));
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await page.context().setOffline(true);
      await page.reload();
      await page.getByText("1 h 15 min di allenamento", { exact: true }).waitFor();
      await expectProgress(1, 2);

      await resume.click();
      await page.waitForURL(sessionUrl);
      await page.getByRole("heading", { name: "Plank prova" }).waitFor();
      assert.deepEqual(await savedSessionState(page), saved);
      await page.getByRole("button", { name: "Precedente" }).click();
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();
      await firstSet.click();
      await firstSet.and(page.locator('[aria-pressed="true"]')).waitFor();
      await home.click();
      await expectProgress(2, 2);
      await resume.click();
      await firstSet.click();
      await firstSet.and(page.locator('[aria-pressed="false"]')).waitFor();
      await home.click();
      await expectProgress(1, 2);

      const longName = "Allenamento".repeat(30);
      await page.evaluate(async ({ sessionId, longName }) => {
        const request = indexedDB.open("Workouts");
        const db = await new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const transaction = db.transaction(["workoutSessions", "sessionExercises"], "readwrite");
        const sessions = transaction.objectStore("workoutSessions");
        const session = sessions.get(sessionId);
        session.onsuccess = () => sessions.put({ ...session.result, workoutName: longName });
        await new Promise((resolve, reject) => {
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error);
          transaction.objectStore("sessionExercises").clear();
        });
        db.close();
      }, { sessionId: saved[0][0].id, longName });
      await page.setViewportSize(homeViewports[0]);
      await page.reload();
      await page.getByRole("heading", { name: longName, exact: true }).waitFor();
      await expectProgress(0, 0);
      assert.equal(await page.locator("main").evaluate((element) => element.scrollHeight > element.clientHeight && element.scrollWidth === element.clientWidth), true);
      await resume.scrollIntoViewIfNeeded();
      const visibleResume = await resume.boundingBox();
      const navigation = await page.getByRole("navigation", { name: "Navigazione principale" }).boundingBox();
      assert.ok(visibleResume.y >= 0 && visibleResume.y + visibleResume.height < navigation.y);
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · risultato e anello finale sulla Home`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: homeViewports[2], isMobile: true, hasTouch: true, timezoneId: "Europe/Rome", reducedMotion: "no-preference" });
      await installDatabaseFixtureWriters(page);
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.clock.setFixedTime(new Date("2026-11-25T12:00:00+01:00"));
      await page.goto(base);
      await page.getByRole("heading", { name: "Inizia qui" }).waitFor();

      async function seedResult({ completed, total, durationMs, name, saved, anticipated = false }) {
        await page.evaluate(async ({ completed, total, durationMs, name, saved, anticipated }) => {
          const request = indexedDB.open("Workouts");
          const db = await new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          const end = Date.now() - (anticipated ? 86_400_000 : 0);
          const startedAt = new Date(end - durationMs).toISOString();
          const endedAt = new Date(end).toISOString();
          const dates = { createdAt: startedAt, updatedAt: endedAt };
          const transaction = db.transaction(["workoutPlans", "workouts", "exerciseConfigurations", "workoutSessions", "sessionExercises"], "readwrite");
          await new Promise((resolve, reject) => {
            transaction.oncomplete = resolve;
            transaction.onabort = () => reject(transaction.error);
            const table = (store) => transaction.objectStore(store);
            table("workoutPlans").put({ ...dates, id: "completed-plan", name: "Scheda", durationWeeks: null, isActive: true });
            table("workouts").put({ ...dates, id: "completed-workout", name: "Nome in scheda", planId: "completed-plan", order: 0, weekdays: [3] });
            for (const [order, exerciseId] of ["builtin-pull-up", "builtin-bench-press"].entries()) {
              table("exerciseConfigurations").put(window.workoutFixture.configuration({ ...dates, id: `config-${order}`, workoutId: "completed-workout", exerciseId, order, restSeconds: 60, sets: [{ id: `set-${order}`, reps: 10, weightKg: null }] }));
            }
            table("workoutSessions").put({ ...dates, id: "completed-check", workoutId: "completed-workout", workoutName: name, startedAt,
              scheduledDate: "2026-11-25", ...(saved ? { status: "completed", endedAt } : { status: "in_progress" }) });
            table("sessionExercises").clear();
            for (let order = 0; order < total; order++) {
              table("sessionExercises").put(window.workoutFixture.sessionExercise({ id: `completed-exercise-${order}`, sessionId: "completed-check", exerciseId: "builtin-pull-up",
                exerciseName: `Esercizio prova ${order + 1}`, order, restSeconds: 60,
                sets: [{ id: `result-set-${order}`, reps: 10, weightKg: null, completed: order < completed }] }));
            }
          });
          db.close();
        }, { completed, total, durationMs, name, saved, anticipated });
      }

      const main = page.getByRole("main");
      const ring = main.locator("svg:has(> circle)");
      const arc = ring.locator("circle").nth(1);
      const check = ring.locator("+ span svg");
      const summaryLink = main.getByRole("link", { name: "Visualizza riepilogo" });
      const summaryUrl = base + "sessions/completed-check/summary";
      const animationName = (locator) => locator.evaluate((element) => getComputedStyle(element).animationName);

      async function expectResult({ name, completed, total, duration, status }) {
        await summaryLink.waitFor();
        await main.getByText(status, { exact: true }).waitFor();
        await main.getByRole("heading", { name: completed === total ? "Ottimo lavoro!" : "Risultati salvati" }).waitFor();
        await main.getByText(name, { exact: true }).waitFor();
        await main.getByText(`${completed}/${total}`, { exact: true }).waitFor();
        await main.getByText(duration, { exact: true }).waitFor();
        assert.equal(await summaryLink.getAttribute("href"), "/sessions/completed-check/summary");
        assert.equal(await main.getByRole("button").count(), 0);
        assert.equal(await main.getByRole("progressbar").count(), 0);
        assert.equal(await ring.getAttribute("aria-hidden"), "true");
        assert.equal(await check.locator("path").getAttribute("stroke-width"), "6");
        const circumference = Number(await arc.getAttribute("stroke-dasharray"));
        const offset = Number(await arc.getAttribute("stroke-dashoffset"));
        assert.ok(circumference > 0 && Math.abs(1 - offset / circumference - completed / total) < 0.000001);
      }

      const full = { name: "Nome salvato", completed: 1, total: 1, durationMs: 75 * 60_000, duration: "1 h 15 min", status: "Allenamento completato" };
      await seedResult(full);
      await page.goto(base + "sessions/completed-check");
      await page.getByRole("heading", { name: "Esercizio prova 1" }).waitFor();
      await page.getByRole("button", { name: "Azioni allenamento" }).click();
      await page.getByRole("menuitem", { name: "Termina allenamento" }).click();
      await page.getByRole("button", { name: "Salva sessione" }).click();
      await page.waitForURL(summaryUrl);
      const back = page.getByRole("link", { name: "Torna indietro" });
      await back.click();
      await page.waitForURL(base);
      await expectResult(full);
      await expectHomeGhostLink(summaryLink);
      assert.equal(await animationName(arc), "home-completion-ring");
      assert.equal(await animationName(check), "home-completion-check");
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(await animationName(arc), "none");
      assert.equal(await animationName(check), "none");

      for (const viewport of homeViewports) {
        await page.setViewportSize(viewport);
        const link = await summaryLink.boundingBox();
        const navigation = await page.getByRole("navigation", { name: "Navigazione principale" }).boundingBox();
        const graphic = await ring.boundingBox();
        const inner = await ring.locator("+ span").boundingBox();
        assert.deepEqual([graphic.width, graphic.height, inner.width, inner.height], [86, 86, 64, 64]);
        assert.ok(link.width >= 44 && link.height >= 44 && link.y + link.height < navigation.y);
        assert.equal(await main.evaluate((element) => element.clientHeight === element.scrollHeight && element.clientWidth === element.scrollWidth), true);
      }

      await page.emulateMedia({ reducedMotion: "no-preference" });
      await summaryLink.click();
      await page.waitForURL(summaryUrl);
      await back.click();
      await expectResult(full);
      assert.equal(await animationName(check), "none");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await page.context().setOffline(true);
      await page.reload();
      await expectResult(full);
      assert.equal(await animationName(arc), "none");

      const partial = { name: "Allenamento".repeat(7), completed: 5, total: 8, durationMs: 30_000,
        duration: "Meno di 1 min", status: "Sessione conclusa", saved: true, anticipated: true };
      await seedResult(partial);
      await page.setViewportSize(homeViewports[0]);
      await page.reload();
      await expectResult(partial);
      await main.getByText(/^Eseguito martedì/).waitFor();
      assert.equal(await animationName(check), "none");
      assert.equal(await main.evaluate((element) => element.clientWidth === element.scrollWidth), true);
      await summaryLink.scrollIntoViewIfNeeded();
      await summaryLink.click();
      await page.waitForURL(summaryUrl);
      await main.getByText("Sessione terminata", { exact: true }).waitFor();
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · sessione libera offline dalla Home nel giorno di riposo`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, timezoneId: "Europe/Rome" });
      await installDatabaseFixtureWriters(page);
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
          transaction.objectStore("exercises").add(window.workoutFixture.exercise({ id: "rest-exercise", name: "Affondi prova", type: "strength", source: "custom", muscleGroup: "quadriceps", equipment: "bodyweight", ...dates }));
          transaction.objectStore("exerciseConfigurations").add(window.workoutFixture.configuration({ id: "rest-configuration", workoutId: "rest-workout", exerciseId: "rest-exercise", order: 0, restSeconds: 60, sets: [{ id: "rest-set", reps: 10, weightKg: null }], ...dates }));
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
      const subtitle = page.getByText("Il recupero è parte dell'allenamento.", { exact: true });
      const eyebrow = page.getByText("Giorno di riposo", { exact: true });
      const restAction = page.getByRole("link", { name: "Allenati comunque" });
      await expectHomeGhostLink(restAction);
      const subtitleSize = await subtitle.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
      assert.ok(subtitleSize >= 12.5 && subtitleSize <= 12.7);
      const main = page.getByRole("main");
      const navigation = page.getByRole("navigation", { name: "Navigazione principale" });
      for (const viewport of homeViewports) {
        await page.setViewportSize(viewport);
        const labelBox = await eyebrow.boundingBox();
        const titleBox = await title.boundingBox();
        const subtitleBox = await subtitle.boundingBox();
        const actionBox = await restAction.boundingBox();
        const header = await page.getByRole("banner").boundingBox();
        const nav = await navigation.boundingBox();
        assert.equal(titleBox.y - labelBox.y - labelBox.height, 16);
        assert.equal(subtitleBox.y - titleBox.y - titleBox.height, 12);
        const gap = actionBox.y - subtitleBox.y - subtitleBox.height;
        assert.ok(gap >= 28 && gap <= 32);
        assert.ok(actionBox.width >= 44 && actionBox.height >= 44);
        assert.ok(labelBox.y > header.y + header.height && actionBox.y + actionBox.height < nav.y);
        assert.equal(await main.evaluate((element) => element.scrollWidth === element.clientWidth && element.scrollHeight === element.clientHeight), true);
      }
      await page.setViewportSize(homeViewports[0]);

      const createMenu = page.getByRole("button", { name: "Apri menu creazione" });
      const createSheet = page.getByRole("dialog", { name: "Cosa vuoi fare?" });
      await createMenu.click();
      await createSheet.waitFor();
      await dragBottomSheet(page, createSheet, 112);
      await createSheet.waitFor({ state: "hidden" });
      await createMenu.and(page.locator(":focus")).waitFor();

      await restAction.click();
      await page.waitForURL(base + "workouts/start?tipo=libera");
      await page.reload();
      await page.getByRole("heading", { name: "Sessione libera" }).waitFor();
      assert.equal(await page.getByRole("dialog").count(), 0);
      assert.equal(await page.getByRole("radio").count(), 0);
      assert.equal(await page.getByText("Senza esercizi", { exact: true }).count(), 0);
      await page.getByRole("button", { name: "Avvia sessione libera per Allenamento A" }).click();
      await page.getByRole("heading", { name: "Affondi prova" }).waitFor();
      const sessionUrl = page.url();
      const [sessions] = await savedSessionState(page);
      assert.equal(sessions.length, 2);
      const freeSession = sessions.find(({ status }) => status === "in_progress");
      assert.equal(freeSession.workoutId, "rest-workout");
      assert.equal(freeSession.scheduledDate, undefined);

      await page.getByRole("link", { name: "Torna indietro" }).click();
      await page.getByRole("button", { name: "Riprendi sessione" }).click();
      await page.waitForURL(sessionUrl);
      await page.getByRole("button", { name: "Azioni allenamento" }).click();
      await page.getByRole("menuitem", { name: "Termina allenamento" }).click();
      await page.getByRole("button", { name: "Termina comunque" }).click();
      await page.getByText("Sessione terminata").waitFor();
      const [completed] = await savedSessionState(page);
      assert.equal(completed.find(({ id }) => id === freeSession.id).status, "completed");
      assert.deepEqual(completed.filter(({ scheduledDate }) => scheduledDate).map(({ scheduledDate }) => scheduledDate), ["2026-11-24"]);

      await page.getByRole("link", { name: "Torna indietro" }).click();
      await createMenu.click();
      await createSheet.getByRole("link", { name: /^Avvia allenamento/ }).click();
      await page.getByRole("button", { name: "Scegli sessione per Allenamento A" }).click();
      assert.equal(await page.getByRole("radio", { name: /Sessione libera/ }).isChecked(), true);
      await page.getByRole("radio", { name: /Recupero.*23 novembre/ }).waitFor();
      await page.getByRole("radio", { name: /Anticipo.*26 novembre/ }).waitFor();
    } finally {
      await browser.close();
    }
  });

  test(`${engine.name()} · sessione mobile, ripresa e storico offline`, async () => {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true });
      const page = await context.newPage();
      await installDatabaseFixtureWriters(page);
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
        tx.objectStore("sessionExercises").put(window.workoutFixture.sessionExercise({ ...row, id: "row-1", exerciseId: "catalog-1", exerciseName: "Affondi prova", order: 0, notes: "Nota originale", sets }));
        tx.objectStore("sessionExercises").put(window.workoutFixture.sessionExercise({ ...row, id: "row-2", exerciseId: "catalog-2", exerciseName: "Plank prova", order: 1, equipment: "bodyweight", sets }));
        tx.objectStore("sessionExercises").put(window.workoutFixture.sessionExercise({ ...row, id: "row-cancel", sessionId: "session-cancel", exerciseId: "catalog-2", exerciseName: "Plank prova", order: 0, sets }));
        tx.objectStore("exercises").put(window.workoutFixture.exercise({ id: "catalog-1", name: "Affondi prova", type: "strength", source: "custom", muscleGroup: "quadriceps", equipment: "dumbbell", description: "Tecnica di prova", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", imageId: "session-image", createdAt: now, updatedAt: now }));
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
      await remove.click();
      const removeCompleted = page.getByRole("dialog", { name: "Eliminare la serie 1 completata?" });
      await removeCompleted.getByRole("button", { name: "Annulla" }).click();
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
