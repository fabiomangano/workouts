import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createExerciseApi } from "../exercise";
import { catalogMigrations } from "../../data/exercises";
import { migrateCatalog } from "../../db/catalog-migrations";
import type { AppDatabase, ExerciseRecord } from "../../db";
import { createTestDatabase, deleteTestDatabase } from "../../db/__tests__/helpers/database";

const date = "2026-11-26T12:00:00.000Z";
const base: ExerciseRecord = {
  defaultTrackingMode: "reps_weight", defaultLaterality: "none",
  id: "builtin-test", name: "Squat", type: "strength", source: "builtin",
  muscleGroup: "quadriceps", equipment: "barbell", videoUrl: "https://www.youtube.com/watch?v=9rckBLbVe8c",
  aliases: ["Originale"], description: "Testo originale", createdAt: date, updatedAt: date,
};

describe("personalizzazioni del catalogo", () => {
  let database: AppDatabase;
  let api: ReturnType<typeof createExerciseApi>;

  beforeEach(() => {
    database = createTestDatabase();
    api = createExerciseApi(database);
  });
  afterEach(() => deleteTestDatabase(database));

  it("registra soltanto i campi modificati, elimina i valori riportati all’originale e ignora i salvataggi invariati", async () => {
    await database.exercises.add(base);
    await api.update(base.id, {});
    await api.update(base.id, { name: base.name, aliases: ["Originale"] });
    expect(await database.exercises.get(base.id)).toEqual(base);

    const effective = await api.update(base.id, { name: "Squat personalizzato", description: "Testo locale" });
    expect(effective).toMatchObject({ id: base.id, source: "builtin", name: "Squat personalizzato", description: "Testo locale" });
    expect(effective).not.toHaveProperty("overrides");
    effective.aliases?.push("Modifica della vista");
    expect(await database.exercises.get(base.id)).toMatchObject({
      name: "Squat", aliases: ["Originale"], description: "Testo originale",
      overrides: { name: "Squat personalizzato", description: "Testo locale" },
    });

    await api.update(base.id, { equipment: "dumbbell" });
    expect((await database.exercises.get(base.id))?.overrides).toEqual({
      name: "Squat personalizzato", description: "Testo locale", equipment: "dumbbell",
    });
    await api.update(base.id, { name: base.name });
    expect((await database.exercises.get(base.id))?.overrides).toEqual({ description: "Testo locale", equipment: "dumbbell" });
    await api.update(base.id, { description: base.description, equipment: base.equipment });
    expect(await database.exercises.get(base.id)).not.toHaveProperty("overrides");
  });

  it("preserva le rimozioni esplicite e gli override intatti durante una migrazione e ripristina la base corrente", async () => {
    await migrateCatalog(database);
    const id = "builtin-pull-up";
    await api.update(id, { videoUrl: undefined, aliases: [], name: "Trazioni personalizzate" });
    expect((await database.exercises.get(id))?.overrides).toEqual({ videoUrl: null, aliases: [], name: "Trazioni personalizzate" });

    await migrateCatalog(database, [
      ...catalogMigrations,
      {
        version: catalogMigrations.length + 1, update: [{ id, changes: {
          videoUrl: "https://youtu.be/dQw4w9WgXcQ", aliases: ["Alias del nuovo catalogo"],
          name: "Trazioni personalizzate", description: "Descrizione aggiornata dal catalogo",
        } }],
      },
    ]);
    expect(await api.getById(id)).toMatchObject({ videoUrl: undefined, aliases: [], description: "Descrizione aggiornata dal catalogo" });
    await api.update(id, { equipment: "barbell" });
    expect((await database.exercises.get(id))?.overrides).toEqual({
      videoUrl: null, aliases: [], name: "Trazioni personalizzate", equipment: "barbell",
    });

    const edit = await api.getForEdit(id);
    expect(edit?.original).toMatchObject({ videoUrl: "https://youtu.be/dQw4w9WgXcQ", aliases: ["Alias del nuovo catalogo"] });
    await api.update(id, { restoreOriginal: true, description: "Nuova modifica dopo il ripristino" });
    expect((await database.exercises.get(id))?.overrides).toEqual({ description: "Nuova modifica dopo il ripristino" });
    expect(await api.getById(id)).toMatchObject({ videoUrl: "https://youtu.be/dQw4w9WgXcQ", aliases: ["Alias del nuovo catalogo"] });
  });

  it("risolve prima di cercare, filtrare, ordinare e paginare, mantenendo l’archiviazione", async () => {
    await database.exercises.bulkAdd([
      base,
      { ...base, id: "custom", source: "custom", name: "Bilancia", type: "mobility", muscleGroup: "back", equipment: "cable" },
      { ...base, id: "archived", isArchived: true, overrides: { name: "Aarchiviato", type: "mobility" } },
    ]);
    await api.update(base.id, { name: "Allungamento", aliases: ["Mobilità dorsale"], type: "mobility", muscleGroup: "back", equipment: "cable" });
    const filters = { type: "mobility", muscleGroup: "back", equipment: "cable" } as const;
    const first = await api.getPage({ filters, limit: 1 });
    const second = await api.getPage({ filters, offset: 1, limit: 1 });
    expect(first.items.map(({ name }) => name)).toEqual(["Allungamento"]);
    expect(first.hasMore).toBe(true);
    expect(second.items.map(({ name }) => name)).toEqual(["Bilancia"]);
    expect(second.hasMore).toBe(false);
    expect((await api.getPage({ filters: { search: "dorsale" } })).items.map(({ id }) => id)).toEqual([base.id]);
    expect((await api.getPage({ filters: { search: "Squat", type: "strength" } })).items).toEqual([]);
    expect((await api.getPage({ filters: { type: "mobility" } })).items.map(({ id }) => id)).not.toContain("archived");
    expect((await api.getByMuscleGroup("back")).map(({ id }) => id).sort()).toEqual([base.id, "custom"]);
    expect((await api.getByEquipment("cable")).map(({ id }) => id).sort()).toEqual([base.id, "custom"]);
  });

  it("conserva i riferimenti originali e condivisi e salva una copia con una propria immagine", async () => {
    await database.exercises.add({ ...base, imageId: "original" });
    await database.exerciseImages.add({ id: "original", mimeType: "image/png", data: Uint8Array.of(1) });
    const local = await api.update(base.id, { name: "Squat locale", image: new Blob([Uint8Array.of(2)], { type: "image/png" }) });
    const localId = local.imageId!;
    expect(localId).not.toBe("original");
    expect((await database.exercises.get(base.id))?.imageId).toBe("original");
    await database.exercises.add({ ...base, id: "secondo", overrides: { imageId: localId } });

    const snapshot = await api.readBuiltinForCopy(base.id);
    expect(snapshot.exercise.name).toBe("Squat locale");
    expect(await database.exercises.count()).toBe(2);
    const copy = await api.create({
      name: `${snapshot.exercise.name} (copia)`, type: snapshot.exercise.type,
      muscleGroup: snapshot.exercise.muscleGroup, equipment: snapshot.exercise.equipment, image: snapshot.image,
    });
    expect(copy.imageId).not.toBe(localId);
    expect((await database.exerciseImages.get(copy.imageId!))?.data).toEqual(Uint8Array.of(2));
    expect(await database.exercises.get(copy.id)).not.toHaveProperty("overrides");

    await api.update(base.id, { restoreOriginal: true });
    expect((await api.getById(base.id))?.imageId).toBe("original");
    expect(await database.exerciseImages.get(localId)).toBeDefined();
    await api.update("secondo", { restoreOriginal: true });
    expect(await database.exerciseImages.get(localId)).toBeUndefined();
    await api.update(base.id, { removeImage: true });
    expect((await database.exercises.get(base.id))?.overrides).toEqual({ imageId: null });
    expect((await api.getById(base.id))?.imageId).toBeUndefined();
    expect(await database.exerciseImages.get("original")).toBeDefined();
    await api.remove(copy.id);
    expect(await database.exerciseImages.get(copy.imageId!)).toBeUndefined();
    await api.update(base.id, { restoreOriginal: true });
    expect((await api.getById(base.id))?.imageId).toBe("original");
  });

  it("annulla anche il salvataggio della nuova immagine quando fallisce l’override", async () => {
    await database.exercises.add(base);
    const fail = () => { throw new Error("Scrittura simulata"); };
    database.exercises.hook("updating", fail);
    try {
      await expect(api.update(base.id, { image: new Blob([Uint8Array.of(1)], { type: "image/png" }) })).rejects.toThrow("Scrittura simulata");
      expect(await database.exerciseImages.count()).toBe(0);
      expect(await database.exercises.get(base.id)).toEqual(base);
    } finally {
      database.exercises.hook("updating").unsubscribe(fail);
    }
  });
});
