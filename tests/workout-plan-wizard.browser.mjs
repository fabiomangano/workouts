import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer } from "vite";

let server;
let base;

before(async () => {
  server = await createServer({ server: { host: "127.0.0.1", port: 0, hmr: false } });
  await server.listen();
  base = server.resolvedUrls.local[0];
});
after(async () => { await server?.close(); });

async function expectHeaderAction(action, { hasIcon = true } = {}) {
  await action.page().locator("#startup-feedback").waitFor({ state: "hidden" });
  await action.scrollIntoViewIfNeeded();
  const layout = await action.evaluate((element) => {
    const pill = element.firstElementChild;
    const target = element.getBoundingClientRect();
    const visual = pill.getBoundingClientRect();
    const style = getComputedStyle(pill);
    const icon = pill.querySelector("svg")?.getBoundingClientRect();
    const canvas = document.createElement("canvas").getContext("2d");
    const color = (value) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = value;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data];
    };
    return {
      touchSize: Math.min(target.width, target.height),
      visualHeight: visual.height,
      centered: Math.abs(target.top + target.height / 2 - visual.top - visual.height / 2) < 1,
      touchOutsidePill: element.contains(document.elementFromPoint(target.left + target.width / 2, target.top + 1)),
      overflow: document.documentElement.scrollWidth > innerWidth || target.right > innerWidth,
      font: [style.fontSize, style.fontWeight],
      spacing: [style.paddingBlock, style.paddingInline, style.columnGap],
      border: [style.borderTopWidth, color(style.borderTopColor)[3]],
      text: color(style.color),
      background: color(style.backgroundColor)[3],
      shadow: style.boxShadow,
      iconSize: icon ? [icon.width, icon.height] : null,
    };
  });
  assert.ok(layout.touchSize >= 44);
  assert.equal(layout.visualHeight, 26);
  assert.equal(layout.centered, true);
  assert.equal(layout.touchOutsidePill, true);
  assert.equal(layout.overflow, false);
  assert.deepEqual(layout.font, ["12px", "500"]);
  assert.deepEqual(layout.spacing, ["4px", "10px", "4px"]);
  assert.equal(layout.border[0], "1px");
  assert.ok(layout.border[1] >= 102 && layout.border[1] <= 128);
  assert.deepEqual(layout.text, [198, 255, 0, 255]);
  assert.equal(layout.background, 0);
  assert.equal(layout.shadow, "none");
  assert.deepEqual(layout.iconSize, hasIcon ? [14, 14] : null);
}

async function simulateKeyboard(page) {
  await page.addInitScript(() => {
    const viewport = window.visualViewport;
    const originalHeight = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height").get;
    const originalTop = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "offsetTop").get;
    let measuredHeight;
    let measuredTop;
    Object.defineProperties(viewport, {
      height: { get: () => measuredHeight ?? originalHeight.call(viewport) },
      offsetTop: { get: () => measuredTop ?? originalTop.call(viewport) },
    });
    window.setKeyboardViewport = (height, top) => {
      measuredHeight = height;
      measuredTop = top;
      viewport.dispatchEvent(new Event("resize"));
      viewport.dispatchEvent(new Event("scroll"));
    };
  });
}

async function expectKeyboardLayout(page, field, nextField) {
  await field.focus();
  await page.locator("[data-form-footer]").waitFor({ state: "visible" });
  await page.evaluate(() => window.setKeyboardViewport(320, 20));
  const viewport = page.locator("[data-form-keyboard-open]");
  await viewport.waitFor();
  if (nextField) await nextField.focus();
  await page.locator("[data-form-footer]").waitFor({ state: "hidden" });
  await page.waitForFunction(() => {
    const editor = document.activeElement;
    const scrollArea = document.querySelector("[data-form-scroll]");
    const container = scrollArea.contains(editor) ? scrollArea : document.querySelector("[data-form-keyboard-open]");
    const visible = container.getBoundingClientRect();
    const field = editor.getBoundingClientRect();
    return field.top >= visible.top - 1 && field.bottom <= visible.bottom + 1;
  });
  assert.equal(await viewport.evaluate((element) => element.getBoundingClientRect().height), 320);
  // Restore the visible viewport while focus stays on the same editor.
  await page.evaluate(() => window.setKeyboardViewport(undefined, undefined));
  await page.locator("[data-form-footer]").waitFor({ state: "visible" });
}

async function expectFilterSheetLayout(page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ ...viewport, height: 420 });
  await page.getByRole("button", { name: /^Filtri(?:,|$)/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filtri" });
  await sheet.waitFor();
  const layout = await sheet.evaluate((dialog) => {
    const bounds = dialog.getBoundingClientRect();
    const footer = dialog.querySelector("footer");
    const body = footer.previousElementSibling;
    const title = dialog.querySelector("h2");
    const before = [title.getBoundingClientRect().top, footer.getBoundingClientRect().top];
    body.scrollTop = body.scrollHeight;
    return {
      portalled: !dialog.closest("#root"),
      anchored: Math.abs(bounds.bottom - window.innerHeight) <= 1 && bounds.top >= 0,
      bodyScrolled: body.scrollTop > 0,
      actionsFixed: title.getBoundingClientRect().top === before[0] && footer.getBoundingClientRect().top === before[1],
    };
  });
  assert.deepEqual(layout, { portalled: true, anchored: true, bodyScrolled: true, actionsFixed: true });
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
  await page.setViewportSize(viewport);
}

for (const engine of [chromium, webkit]) {
  test(`azioni contestuali compatte in standalone su ${engine.name()}`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      const header = page.getByRole("banner");
      const longName = "Allenamento".repeat(12);
      await page.goto(base + "exercises");
      const createExercise = header.getByRole("link", { name: "Nuovo", exact: true });
      await expectHeaderAction(createExercise);
      assert.equal((await header.boundingBox()).height, 56);
      const target = await createExercise.boundingBox();
      const settings = await header.getByRole("link", { name: "Apri impostazioni" }).boundingBox();
      assert.ok(target.x + target.width <= settings.x);
      assert.equal(target.y + target.height / 2, settings.y + settings.height / 2);
      await page.keyboard.press("Tab");
      await createExercise.focus();
      const outline = await createExercise.locator(":scope > span").evaluate((pill) => getComputedStyle(pill).outlineWidth);
      assert.equal(outline, "2px");
      await createExercise.tap({ position: { x: target.width / 2, y: 1 } });
      await page.waitForURL(base + "exercises/new");

      const exerciseId = await page.evaluate(async (name) => {
        const { db } = await import("/src/db/database.ts");
        const { normalizeLegacyConfiguration } = await import("/src/db/legacy-records.ts");
        const now = new Date().toISOString();
        const stamps = { createdAt: now, updatedAt: now };
        await db.workoutPlans.add({ ...stamps, id: "plan", name, durationWeeks: null, isActive: false });
        await db.workouts.add({ ...stamps, id: "workout", planId: "plan", name, order: 0, weekdays: [1] });
        const exercises = await db.exercises.limit(2).toArray();
        await db.exerciseConfigurations.bulkAdd(exercises.map(({ id }, order) => normalizeLegacyConfiguration({
          ...stamps, id: `config-${order}`, workoutId: "workout", exerciseId: id, order,
          restSeconds: 60, sets: [{ id: `set-${order}`, reps: 10, weightKg: null }],
        })));
        return exercises[0].id;
      }, longName);
      await page.goto(base + "workout-plans");
      await expectHeaderAction(header.getByRole("link", { name: "Nuova", exact: true }));
      assert.equal((await header.boundingBox()).height, 56);

      await page.goto(base + "workout-plans/plan");
      await expectHeaderAction(page.getByRole("link", { name: "Modifica scheda", exact: true }));
      await page.goto(base + "workout-plans/plan/workouts/workout");
      await expectHeaderAction(page.getByRole("link", { name: "Modifica allenamento" }));
      await expectHeaderAction(page.getByRole("link", { name: "Aggiungi", exact: true }));

      await page.goto(base + "workout-plans/plan/workouts/workout/configure");
      const reorder = page.getByRole("button", { name: "Riordina", exact: true });
      await expectHeaderAction(reorder);
      await reorder.click();
      const done = page.getByRole("button", { name: "Fine", exact: true });
      await expectHeaderAction(done, { hasIcon: false });
      await done.click();
      await reorder.waitFor();
      assert.equal(await page.getByRole("button", { name: "Salva modifiche" }).isEnabled(), true);

      await page.goto(base + `exercise/${exerciseId}`);
      await page.getByRole("link", { name: "Duplica esercizio", exact: true }).waitFor();
      assert.equal(await header.getByRole("link", { name: /Modifica|Duplica/ }).count(), 0);
    } finally {
      await browser.close();
    }
  });

  test(`lo storico e l’avvio manuale sono separati su ${engine.name()}`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      const empty = page.getByRole("heading", { name: "Nessuna sessione" });
      const showCalendar = page.getByRole("link", { name: "Mostra calendario" });
      const showHistory = page.getByRole("link", { name: "Mostra storico" });
      const calendar = page.getByRole("region", { name: "Calendario delle sessioni" });
      await page.goto(base + "sessions");
      await empty.waitFor();
      assert.equal(await showCalendar.count(), 0);
      assert.equal(await page.getByRole("link", { name: "Vai alla Home" }).count(), 0);
      assert.equal(await page.getByText("Nessuna scheda attiva").count(), 0);

      await page.goto(base + "sessions?vista=calendario");
      await empty.waitFor();
      assert.equal(await calendar.count(), 0);
      assert.equal(await showHistory.count(), 0);
      await page.getByRole("button", { name: "Apri menu creazione" }).click();
      await page.getByRole("link", { name: /^Avvia allenamento/ }).click();
      await page.getByRole("heading", { name: "Nessuna scheda attiva" }).waitFor();

      await page.evaluate(async () => {
        const { db } = await import("/src/db/database.ts");
        const start = new Date();
        start.setHours(12, 0, 0, 0);
        const startedAt = start.toISOString();
        const endedAt = new Date(start.getTime() + 30 * 60_000);
        await db.workoutSessions.add({
          id: "completed-without-plan", workoutName: "Allenamento storico",
          startedAt, endedAt: endedAt.toISOString(), status: "completed", createdAt: startedAt, updatedAt: endedAt.toISOString(),
        });
      });
      await page.goto(base + "sessions");
      const card = page.getByRole("link", { name: /^Allenamento storico/ });
      await card.waitFor();
      assert.match(await card.textContent(), /30 min/);
      await showCalendar.click();
      await calendar.getByRole("button", { name: /sessioni completate/ }).first().click();
      await card.waitFor();
      await showHistory.click();
      await page.getByRole("heading", { name: "Storico", exact: true }).waitFor();

      await showCalendar.click();
      await calendar.getByRole("button", { name: /sessioni completate/ }).first().click();
      await page.getByRole("button", { name: "Elimina sessione Allenamento storico" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Elimina sessione", exact: true }).click();
      await empty.waitFor();
      await showHistory.waitFor({ state: "hidden" });
      assert.equal(await calendar.count(), 0);
    } finally {
      await browser.close();
    }
  });

  test(`il catalogo standalone scorre sopra la BottomNav su ${engine.name()}`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });
      await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      await page.goto(base + "exercises");
      const navbar = page.getByRole("navigation", { name: "Navigazione principale" });
      await navbar.waitFor();
      const results = page.getByRole("region", { name: "Elenco esercizi" });
      await results.getByRole("link").first().waitFor();
      const controlsStayPut = await results.evaluate((list) => {
        const controls = document.querySelector('section[aria-label="Ricerca e filtri"]');
        const before = controls.getBoundingClientRect();
        list.scrollTop = list.scrollHeight;
        return list.scrollTop > 0 && before.bottom <= list.getBoundingClientRect().top &&
          before.top === controls.getBoundingClientRect().top;
      });
      assert.equal(controlsStayPut, true);
      await page.getByRole("searchbox").fill("Affondi");
      await page.waitForFunction(() => {
        const links = document.querySelectorAll('section[aria-label="Elenco esercizi"] a');
        return links.length > 0 && [...links].every((link) => link.textContent.includes("Affondi"));
      });
      const layout = await results.evaluate((content) => {
        content.scrollTop = content.scrollHeight;
        const viewport = content.getBoundingClientRect();
        const nav = document.querySelector('nav[aria-label="Navigazione principale"]').getBoundingClientRect();
        const last = [...content.querySelectorAll('a[href^="/exercise/"]')].at(-1).getBoundingClientRect();
        return { contained: viewport.bottom <= nav.top, lastVisible: last.top >= viewport.top && last.bottom <= viewport.bottom };
      });
      assert.deepEqual(layout, { contained: true, lastVisible: true });
      await results.getByRole("link", { name: /^Affondi/ }).first().click();
      await page.getByRole("heading", { name: "Dettaglio esercizio" }).waitFor();
      await navbar.waitFor({ state: "hidden" });
      await page.getByRole("link", { name: "Duplica esercizio", exact: true }).waitFor();
      await page.getByRole("link", { name: "Torna indietro" }).click();
      await page.getByRole("link", { name: "Nuovo", exact: true }).click();
      await page.waitForURL(base + "exercises/new");
    } finally {
      await browser.close();
    }
  });

  test(`creazione, abbandono e attivazione su ${engine.name()}`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });
      page.setDefaultTimeout(8000);
      await simulateKeyboard(page);
      const button = (name) => page.getByRole("button", { name, exact: true });
      const heading = (name) => page.getByRole("heading", { name, exact: true });
      const next = () => button("Continua").click();
      const counts = () => page.evaluate(async () => {
        const { db } = await import("/src/db/database.ts");
        return [await db.workoutPlans.count(), await db.workouts.count(), await db.exerciseConfigurations.count()];
      });
      const selectExercise = async () => {
        await heading("Seleziona esercizi").waitFor();
        await expectKeyboardLayout(page, page.getByRole("searchbox"));
        await expectFilterSheetLayout(page);
        await page.locator("[data-form-footer]").waitFor({ state: "visible" });
        const results = page.locator("[data-form-scroll]");
        await results.locator("button[aria-pressed=false]").first().waitFor();
        const layout = await results.evaluate((list) => {
          const search = document.querySelector("input[type=search]");
          const footer = document.querySelector("[data-form-footer]");
          const before = search.getBoundingClientRect().top;
          list.scrollTop = list.scrollHeight;
          const listBounds = list.getBoundingClientRect();
          const filters = document.querySelector('[aria-label="Vista esercizi"]');
          const last = list.querySelector("button[aria-pressed]:last-of-type") ??
            [...list.querySelectorAll("button[aria-pressed]")].at(-1);
          const lastBounds = last.getBoundingClientRect();
          return {
            geometry: [filters.getBoundingClientRect().bottom, listBounds.top, listBounds.bottom, footer.getBoundingClientRect().top],
            scrolled: list.scrollTop > 0,
            searchFixed: search.getBoundingClientRect().top === before,
            separateAreas: filters.getBoundingClientRect().bottom <= listBounds.top &&
              listBounds.bottom <= footer.getBoundingClientRect().top,
            lastVisible: lastBounds.top >= listBounds.top && lastBounds.bottom <= listBounds.bottom,
          };
        });
        const { geometry, ...checks } = layout;
        assert.deepEqual(checks, { scrolled: true, searchFixed: true, separateAreas: true, lastVisible: true }, JSON.stringify(geometry));
        const search = page.getByRole("searchbox");
        const sheet = page.getByRole("dialog", { name: "Filtri" });
        const byCategory = (name, option) => sheet.getByRole("group", { name }).getByRole("button", { name: option, exact: true });
        await search.fill("Affondi");
        await button("Filtri").click();
        await byCategory("Tipologia", "Mobilità").click();
        await page.keyboard.press("Escape");
        const exercise = results.getByRole("button", { name: /Affondi.*Quadricipiti.*Forza/ });
        await exercise.waitFor();
        await button("Filtri").click();
        await byCategory("Tipologia", "Forza").click();
        await byCategory("Gruppo muscolare", "Quadricipiti").click();
        await byCategory("Attrezzatura", "Manubri").click();
        await button("Mostra esercizi").click();
        assert.equal(await search.inputValue(), "Affondi");
        await exercise.click();
        await button("Selezionati (1)").click();
        assert.equal(await exercise.getAttribute("aria-pressed"), "true");
        await button("Filtri, 3 attivi").click();
        await button("Reimposta").click();
        await button("Mostra esercizi").click();
        await button("Filtri").waitFor();
        assert.equal(await exercise.getAttribute("aria-pressed"), "true");
        assert.equal(await button("Selezionati (1)").getAttribute("aria-pressed"), "true");
        assert.equal(await search.inputValue(), "Affondi");
        await button("Configura esercizi").click();
        await heading("Configura esercizi").waitFor();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
        await page.locator("button[aria-controls^=configure-]").first().click();
        await expectKeyboardLayout(page, page.getByLabel("Carico (kg)", { exact: true }));
        await button("Personalizzate").click();
        await expectKeyboardLayout(page, page.getByLabel("Carico serie 1"), page.getByLabel("Carico serie 2"));
        await button("Aggiungi note").click();
        assert.equal(await page.getByRole("table").count(), 1);
        await expectKeyboardLayout(page, page.getByLabel("Note", { exact: true }));
      };

      await page.goto(base + "workout-plans");
      await page.getByRole("heading", { name: "Nessuna scheda" }).waitFor();
      assert.equal(await page.getByRole("link", { name: "Nuova", exact: true }).count(), 0);
      await page.getByRole("link", { name: "Crea scheda", exact: true }).click();
      await page.getByLabel("Nome scheda").fill("Scheda prova");
      await page.getByText("Altro", { exact: true }).last().click();
      await expectKeyboardLayout(page, page.getByLabel("Nome scheda"), page.getByLabel("Numero di settimane"));
      await page.getByText("8 sett.", { exact: true }).click();
      assert.equal(await page.getByLabel("Nome scheda").inputValue(), "Scheda prova");
      assert.equal(await button("Massa").getAttribute("aria-pressed"), "true");
      assert.equal(await button("Forza").getAttribute("aria-pressed"), "false");
      await button("Forza").click();
      assert.equal(await page.getByRole("navigation", { name: "Navigazione principale" }).count(), 0);
      await next();
      await expectKeyboardLayout(page, page.getByLabel("Nome", { exact: true }));
      await expectKeyboardLayout(page, page.getByLabel("Nome", { exact: true }));
      assert.equal(await button("Lunedì").getAttribute("aria-pressed"), "true");
      await button("Torna indietro").click();
      assert.equal(await page.getByLabel("Nome scheda").inputValue(), "Scheda prova");
      assert.equal(await button("Forza").getAttribute("aria-pressed"), "true");
      await next();
      assert.equal(await button("Lunedì").getAttribute("aria-pressed"), "true");
      await next();
      assert.equal(await button("Configura esercizi").isDisabled(), true);
      await selectExercise();
      assert.equal(await button("Personalizzate").getAttribute("aria-pressed"), "true");
      await page.getByLabel("Ripetizioni serie 2").fill("12");
      await page.getByLabel("Ripetizioni serie 2").press("Enter");
      await page.getByLabel("Carico serie 2").fill("12,5");
      await page.getByLabel("Carico serie 2").press("Enter");
      await page.getByLabel("Note", { exact: true }).fill("Esecuzione lenta");
      assert.equal(await page.getByRole("columnheader", { name: "Ripetizioni" }).count(), 1);
      await button("Uniformi").click();
      const uniform = page.getByRole("dialog", { name: "Uniformare le serie?" });
      await uniform.getByText(/target della prima serie/).waitFor();
      await uniform.getByRole("button", { name: "Annulla" }).click();
      assert.equal(await page.getByLabel("Ripetizioni serie 2").inputValue(), "12");
      await button("Aggiungi esercizi").click();
      await page.getByRole("searchbox").fill("Alzate laterali");
      await page.getByRole("button", { name: /^Alzate laterali con manubri Spalle/ }).first().click();
      await button("Configura esercizi").click();
      await expectHeaderAction(button("Riordina"));
      await button("Riordina").click();
      assert.equal(await button("Completa allenamento").isDisabled(), true);
      assert.equal(await button("Aggiungi esercizi").count(), 0);
      assert.equal(await button("Rimuovi Affondi in avanti con manubri").count(), 0);
      const handles = page.getByRole("button", { name: /^Sposta / });
      const gestures = await handles.first().evaluate((handle) => {
        const style = getComputedStyle(handle);
        const row = handle.closest("article");
        return {
          touchAction: style.touchAction,
          userSelect: style.userSelect,
          menuSuppressed: !handle.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
          rowTouchAction: getComputedStyle(row).touchAction,
        };
      });
      assert.deepEqual(gestures, { touchAction: "none", userSelect: "none", menuSuppressed: true, rowTouchAction: "auto" });
      await button("Sposta Affondi in avanti con manubri").press("ArrowDown");
      assert.equal(await handles.last().getAttribute("aria-label"), "Sposta Affondi in avanti con manubri");
      const from = await handles.last().boundingBox();
      const to = await handles.first().boundingBox();
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 4, { steps: 8 });
      const dragging = page.locator("[data-reorder-dragging]");
      await dragging.waitFor();
      assert.match(await dragging.evaluate((row) => row.style.transform), /translateY\(-/);
      await page.mouse.up();
      assert.equal(await handles.first().getAttribute("aria-label"), "Sposta Affondi in avanti con manubri");
      await button("Fine").click();
      await button("Rimuovi Affondi in avanti con manubri").click();
      await page.getByText("Esercizio rimosso", { exact: true }).waitFor();
      assert.equal(await button("Rimuovi Affondi in avanti con manubri").count(), 0);
      await button("Annulla").click();
      const cards = page.locator("button[aria-controls^=configure-]");
      assert.match(await cards.first().innerText(), /^Affondi/);
      await cards.first().click();
      assert.equal(await page.getByLabel("Ripetizioni serie 2").inputValue(), "12");
      assert.equal(await page.getByLabel("Carico serie 2").inputValue(), "12,5");
      assert.equal(await button("Modifica note").getAttribute("aria-expanded"), "true");
      assert.equal(await page.getByLabel("Note", { exact: true }).inputValue(), "Esecuzione lenta");
      await button("Rimuovi Alzate laterali con manubri").click();
      await button("Completa allenamento").click();
      await expectHeaderAction(button("Modifica scheda"));
      await button("Aggiungi allenamento").click();
      assert.equal(await page.getByLabel("Nome", { exact: true }).getAttribute("placeholder"), "Allenamento 2");
      assert.equal(await button("Lunedì, già assegnato").isDisabled(), true);
      await next();
      await selectExercise();
      await button("Completa allenamento").click();

      await button("Apri allenamento Allenamento 2").click();
      await heading("Configura esercizi").waitFor();
      await button("Torna indietro").click();
      await heading("Riepilogo scheda").waitFor();
      await button("Apri allenamento Allenamento 2").click();
      await button("Aggiungi esercizi").click();
      await heading("Seleziona esercizi").waitFor();
      await button("Torna indietro").click();
      await heading("Configura esercizi").waitFor();
      await button("Modifica nome e giorni dell’allenamento").click();
      await page.getByLabel("Nome", { exact: true }).fill("Senza giorni");
      await next();
      await heading("Configura esercizi").waitFor();
      await button("Completa allenamento").click();
      await button("Elimina Senza giorni").click();
      assert.equal(await page.getByRole("button", { name: /^Apri allenamento / }).count(), 1);
      assert.deepEqual(await counts(page), [0, 0, 0]);

      await page.evaluate(() => window.history.back());
      await button("Continua a modificare").click();
      await heading("Riepilogo scheda").waitFor();
      assert.deepEqual(await counts(page), [0, 0, 0]);

      await page.evaluate(async () => {
        const { db } = await import("/src/db/database.ts");
        const fail = () => { throw new Error("Errore di prova"); };
        db.exerciseConfigurations.hook("creating", fail);
        window.removeTestFailure = () => db.exerciseConfigurations.hook("creating").unsubscribe(fail);
      });
      await button("Salva scheda").click();
      await page.getByRole("alert").waitFor();
      assert.deepEqual(await counts(page), [0, 0, 0]);
      await page.evaluate(() => window.removeTestFailure());
      await button("Salva scheda").click();
      await heading("Scheda creata!").waitFor();
      assert.deepEqual(await counts(page), [1, 1, 1]);
      const summaryUrl = page.url();
      assert.equal(summaryUrl, base + "workout-plans/new");
      await button("Attiva scheda").click();
      await page.getByText("Attiva", { exact: true }).waitFor();
      await heading("Riepilogo scheda").waitFor();
      assert.equal(page.url(), summaryUrl);
      assert.equal(await page.getByRole("navigation", { name: "Navigazione principale" }).count(), 0);
      assert.equal(await button("Salva scheda").count(), 0);
      const dates = await page.evaluate(async () => {
        const { db } = await import("/src/db/database.ts");
        const { workoutSessionApi } = await import("/src/apis/workout-session.ts");
        const { workoutPlanApi } = await import("/src/apis/workout-plan.ts");
        const plan = await db.workoutPlans.toCollection().first();
        const workout = await db.workouts.toCollection().first();
        const before = plan.startDate;
        const session = await workoutSessionApi.start({ workoutId: workout.id });
        const actualStart = new Date(2026, 2, 29, 23, 30);
        await db.workoutSessions.update(session.id, { startedAt: actualStart.toISOString() });
        await workoutSessionApi.complete(session.id);
        const first = (await workoutPlanApi.getById(plan.id)).startDate;
        await workoutPlanApi.deactivate(plan.id);
        await workoutPlanApi.activate(plan.id);
        const after = (await workoutPlanApi.getById(plan.id)).startDate;
        return { before, first, after };
      });
      assert.deepEqual(dates, { before: undefined, first: "2026-03-29", after: "2026-03-29" });
      await page.getByRole("link", { name: "Chiudi", exact: true }).click();
      await page.getByRole("link", { name: /Scheda prova/ }).click();
      await heading("Dettaglio scheda").waitFor();
      const persistedPlanUrl = page.url();
      await button("Apri allenamento Allenamento 1").click();
      await page.waitForURL(/\/workouts\/[^/]+\/configure$/);
      await heading("Configura esercizi").waitFor();
      await button("Torna indietro").click();
      await page.waitForURL(persistedPlanUrl);
      await button("Apri allenamento Allenamento 1").click();
      await page.waitForURL(/\/workouts\/[^/]+\/configure$/);
      const configureUrl = page.url();
      await page.getByRole("link", { name: "Modifica nome e giorni dell’allenamento" }).click();
      await page.getByLabel("Nome allenamento").fill("Allenamento principale");
      await button("Salva modifiche").click();
      await page.waitForURL(configureUrl);
      await heading("Allenamento principale").waitFor();
      await page.locator("button[aria-controls^=configure-]").filter({ hasText: "Affondi" }).click();
      await page.getByLabel("Ripetizioni serie 2").fill("13");
      await page.getByLabel("Ripetizioni serie 2").press("Enter");
      await button("Salva modifiche").click();
      await page.waitForURL(persistedPlanUrl);
      await button("Apri allenamento Allenamento principale").click();
      await page.locator("button[aria-controls^=configure-]").filter({ hasText: "Affondi" }).click();
      assert.equal(await page.getByLabel("Ripetizioni serie 2").inputValue(), "13");
      await button("Torna indietro").click();
      await page.waitForURL(persistedPlanUrl);
      await page.getByRole("link", { name: "Modifica scheda", exact: true }).click();
      await page.getByLabel("Nome", { exact: true }).fill("Scheda prova modificata");
      await expectKeyboardLayout(page, page.getByLabel("Nome", { exact: true }));
      assert.equal(await button("Forza").getAttribute("aria-pressed"), "true");
      await button("Massa").click();
      await button("Salva modifiche").click();
      await heading("Scheda prova modificata").waitFor();
      await page.getByText("Massa", { exact: true }).waitFor();
      await page.reload();
      await page.getByText("Massa", { exact: true }).waitFor();
      await page.getByRole("link", { name: "Modifica scheda", exact: true }).click();
      await button("Massa").click();
      await button("Salva modifiche").click();
      await heading("Scheda prova modificata").waitFor();
      assert.equal(await page.getByText("Obiettivo", { exact: true }).count(), 0);
      assert.deepEqual(await counts(page), [1, 1, 1]);

      await page.goto(base + "workout-plans");
      await page.getByRole("link", { name: "Nuova", exact: true }).click();
      await page.getByLabel("Nome scheda").fill("Da scartare");
      await page.evaluate(() => window.history.back());
      await button("Abbandona scheda").click();
      await page.waitForURL(base + "workout-plans");
      assert.deepEqual(await counts(page), [1, 1, 1]);

      await page.getByRole("link", { name: "Nuova", exact: true }).click();
      await page.getByLabel("Nome scheda").fill("Da chiudere");
      await page.getByRole("link", { name: "Chiudi", exact: true }).click();
      await button("Abbandona scheda").click();
      await page.waitForURL(base + "workout-plans");
      assert.deepEqual(await counts(page), [1, 1, 1]);

      await page.getByRole("link", { name: "Nuova", exact: true }).click();
      await next();
      await button("Lunedì").click();
      await next();
      await selectExercise();
      await button("Completa allenamento").click();
      await button("Salva scheda").click();
      await heading("Scheda creata!").waitFor();
      await page.getByText("La scheda «Scheda prova modificata» verrà sostituita come scheda corrente.").waitFor();
      assert.equal(await button("Attiva scheda").isDisabled(), true);
      await button("Non ora").click();
      assert.equal(await heading("Scheda creata!").count(), 0);
      await heading("Riepilogo scheda").waitFor();
      assert.equal(page.url(), base + "workout-plans/new");
      assert.equal(await page.getByRole("link", { name: "Torna alla Home" }).count(), 1);
      assert.deepEqual(await counts(page), [2, 2, 2]);
      await button("Apri allenamento Allenamento 1").click();
      await page.waitForURL(/\/workouts\/[^/]+\/configure$/);
      await heading("Configura esercizi").waitFor();
      const existing = await page.evaluate(async () => {
        const { db } = await import("/src/db/database.ts");
        const workout = await db.workouts.toCollection().first();
        const exercise = await db.exercises.toCollection().first();
        return { planId: workout.planId, workoutId: workout.id, exerciseId: exercise.id };
      });
      await page.goto(base + `workout-plans/${existing.planId}/workouts/${existing.workoutId}/edit`);
      await expectKeyboardLayout(page, page.getByLabel("Nome allenamento"));
      await page.goto(base + "exercises/new");
      await expectKeyboardLayout(page, page.getByLabel("Nome esercizio"));
      await page.goto(base + "exercises");
      await expectFilterSheetLayout(page);
      await page.goto(base + `exercises/${existing.exerciseId}/edit`);
      await expectKeyboardLayout(page, page.getByLabel("Nome esercizio"));
    } finally {
      await browser.close();
    }
  });
}
