# Gym Tracker · Fase 3 della persistenza

## Schema Dexie

La dichiarazione v1 resta registrata. V2 usa gli stessi otto store, chiavi primarie e indici. L'upgrade IndexedDB aggiorna soltanto il contenuto di tre store, all'interno della transazione di versione. [Dichiarazione Dexie](../src/db/database.ts)

| Store | Chiave e indici in v1 e v2 | Record v2 |
| --- | --- | --- |
| `workoutPlans` | `id, createdAt` | Scheda con le proprietà già disponibili. |
| `workouts` | `id, planId, [planId+order], *weekdays` | Allenamento, giorni e ordinamento. |
| `exercises` | `id, name, muscleGroup, equipment, imageId, type` | Tipo, default di tracking e lateralità, override facoltativi. |
| `exerciseConfigurations` | `id, workoutId, exerciseId, [workoutId+order]` | Modalità effettiva, lati, recupero e serie programmate con target tipizzati. |
| `workoutSessions` | `id, workoutId, status, startedAt, scheduledDate` | Sessione con un timer facoltativo. |
| `sessionExercises` | `id, sessionId, [sessionId+order]` | Snapshot della programmazione, target scelti e risultati per lato. |
| `appSettings` | `id` | Preferenze e versione installata del catalogo. |
| `exerciseImages` | `id` | Byte e MIME delle immagini locali. |

### Modello TypeScript persistito

Le definizioni complete sono in [entities.ts](../src/db/entities.ts), con i profili discriminati in [exercises.ts](../src/domain/exercises.ts). I tipi usati da `ExerciseConfiguration` e `SessionExercise` sono le proiezioni per i flussi attuali. Dexie usa esclusivamente i corrispondenti tipi `Record` come rappresentazione persistita.

```ts
interface ExerciseRecord extends ExerciseFields, ExerciseDefaults {
  overrides?: ExerciseOverrides;
  readonly [effectiveExercise]?: never;
}

type ExerciseConfigurationRecord =
  Omit<ExerciseConfiguration, "restSeconds" | "sets"> & ExerciseConfigurationProfile;

type SessionExerciseRecord =
  Omit<SessionExercise, "restSeconds" | "sets"> & SessionExerciseProfile;

type SessionTimer = {
  sessionExerciseId: string;
  setId: string;
  initialDurationMs: number;
  revision: number;
} & (
  | { kind: "exercise"; side: ExecutionSide }
  | { kind: "rest"; side?: never }
) & (
  | { status: "running" | "finished"; endsAt: number }
  | { status: "paused"; remainingMs: number }
);
```

`WorkoutSession.timer` è facoltativo. `endsAt` è un timestamp assoluto Unix in millisecondi. `remainingMs` rappresenta il residuo della pausa. Il timer appartiene alla sessione e punta alla serie e all'eventuale lato pertinenti. `revision` è disponibile per coordinare future transizioni e ripristini. La migrazione apre le sessioni legacy con il timer assente.

Il dominio dipende da Zod per la validazione e usa identificativi di serie stabili. Lo snapshot conserva l'ID e la revisione temporale della configurazione, il recupero e le serie originali. La prestazione di ciascun lato ha uno stato indipendente. Il completamento della serie si ricava dallo stato di tutti i lati richiesti. La validazione ZIP verifica anche la coerenza tra modalità e target, i lati richiesti e gli ID delle serie referenziate. [Schema di validazione](../src/schemas/backup.ts)

## Dati legacy e catalogo

La normalizzazione conserva ID, chiavi esterne, ordine, timestamp, media e note. I profili v1 mantengono `reps_weight` e `none`. I valori di una serie già confermata diventano una prestazione confermata. I valori di una serie ancora aperta diventano una bozza. Per gli esercizi delle sessioni già salvate il tipo è sconosciuto. `programmed.source` e `sessionTarget.source` espongono `legacy_unknown`. Lo storico può ancora riferirsi a un allenamento o esercizio eliminato. [Normalizzazione legacy](../src/db/legacy-records.ts)

Esempio dei campi interessati di una serie programmata.

```ts
// v1
{ id: "p1", reps: 12, weightKg: 0 }

// v2, con trackingMode "reps_weight" e scope { laterality: "none" }
{ id: "p1", target: { mode: "reps_weight", reps: 12, weightKg: 0 } }
```

Esempio di una serie ancora aperta in una sessione meno recente.

```ts
// v1
{ id: "active2", reps: 11, weightKg: null, completed: false }

// v2, nello stesso esercizio di sessione con programmed.source "legacy_unknown"
{
  id: "active2",
  executions: [{
    side: "single",
    sessionTarget: { source: "legacy_unknown" },
    result: { status: "pending", draft: { mode: "reps_weight", reps: 11, weightKg: null } },
  }],
}
```

Il catalogo v4 usa gli ID dei seed storici e default coerenti con la tipologia. Gli ID riconosciuti hanno impostazioni più precise. Plank propone una durata, gatto-mucca propone ripetizioni e lo stretching dell'ileopsoas propone una durata per lato. I valori personalizzati restano negli override. Le configurazioni salvate conservano le ripetizioni e la lateralità originarie anche quando il catalogo risolve un default diverso. Le installazioni pulite mantengono il catalogo storico. Il tipo respirazione e il relativo default a tempo sono disponibili nel modello e nel backup. [Catalogo v4](../src/data/exercises/versions/v4.ts)

## Backup e compatibilità

ZIP v7 conserva `manifest.json`, `data.json` e `images/<id>`. La versione del manifest distingue i record originali v5, gli override v6 e i profili v7. L'importazione v5 e v6 usa gli schemi storici e la stessa normalizzazione dell'upgrade Dexie. L'importazione v7 valida profili, override e timer. Il ripristino controlla relazioni e contenuti delle immagini prima delle scritture. Sostituzione degli store e aggiornamento catalogo si svolgono nella stessa transazione. [API backup](../src/apis/backup.ts)

Un'app con Dexie v1 e ZIP v6 richiede un backup compatibile con quella versione. Conservare un ZIP v6 prima del passaggio e, in caso di rollback, tenere separata la copia del database v2. Ripristinare un ZIP v6 in un database v1 riporta i dati al momento dell'esportazione. Un eventuale errore dell'upgrade lascia disponibile l'intero database v1. Il catalogo viene aggiornato all'avvio in una transazione successiva a quella di versione. Un errore del catalogo può lasciare Dexie v2 con il catalogo precedente, che verrà aggiornato al prossimo avvio riuscito.

I flussi attuali possono visualizzare ed eseguire la rappresentazione compatibile a ripetizioni e carico tramite gli adattatori. Un v7 può già contenere altri profili e timer, che vengono conservati integralmente. La loro esecuzione e la visualizzazione delle prestazioni dipendono dalle fasi UI. La schermata attuale mostra i metadati di questi esercizi senza valori di serie e l'avvio o la riscrittura con un editor incompatibile viene bloccato.

## Carry-over approvato per la fase 4

L'algoritmo e la granularità effettivi sono nel [report della fase 4](multi-type-exercises-phase-4.md#snapshot-e-carry-over).

La scheda è la fonte di verità per serie, recupero, tracking mode e lati. Il carry-over usa i dati dell'ultima sessione conclusa dello stesso allenamento. La regola da implementare abbina `configurationId` allo snapshot, `plannedSetId` all'ID della serie programmata e il lato alla stessa esecuzione. Servono modalità compatibile, esecuzione confermata e configurazione invariata rispetto alla revisione e al contenuto nello snapshot. Una serie aggiunta in sessione è priva di un ID programmato. I dati storici privi di un abbinamento verificabile usano il target della scheda.

La progressione per i lati è indipendente. Per una modalità a ripetizioni si usano le ripetizioni effettive e, dove applicabile, il carico confermato. Per una modalità a tempo si usa il target scelto per la sessione precedente e, dove applicabile, il carico confermato. Con un target scelto di 45 s e una prestazione di 17 s, il valore riproposto è 45 s. Le serie aggiunte o eliminate in sessione e le regolazioni del timer di recupero restano circoscritte alla sessione in cui avvengono.

La fase 4 deve verificare gli abbinamenti per tutti i tracking mode, i lati completati indipendentemente, i target con `null` e `0`, le serie prive di un ID programmato e la precedenza delle modifiche alla scheda. L'avvio attuale conserva il proprio comportamento fino all'introduzione della nuova politica.

## Verifiche

Le fixture coprono installazione pulita, upgrade IndexedDB reale, schema fisico, integrità dei riferimenti, sessioni attive e storiche, serie uniformi e personalizzate, ripristino v5/v6, round-trip v7 con modalità miste, timer in esecuzione, in pausa e terminato, e rollback di upgrade e restore. I test usano database con nomi casuali. [Test di integrazione](../src/db/__tests__/persistence-v2.test.ts) · [Fixture legacy](../src/db/__tests__/fixtures/legacy.ts)

Build, type checking e Vitest passano. Vitest riporta 208 esecuzioni riuscite su Chromium e WebKit, rispetto alle 188 della fase 2. Il lint dei file della fase passa. Il lint globale riporta i due errori React Hooks della baseline.

Il run end-to-end completo ha riportato 18 passaggi e 15 fallimenti, inclusa la voce padre del test PWA. I 15 fallimenti corrispondono ai casi già tracciati. [Baseline end-to-end](multi-type-exercises-phase-2.md#verifiche-della-fase-2)

| Verifica | Esito |
| --- | --- |
| Wizard | L'asserzione sulle aree di scorrimento separate fallisce in entrambi i browser, come su `main`. I passaggi successivi dei due scenari restano senza verifica. |
| Aggiornamento PWA | Il test si ferma in entrambi i browser prima del cambio di build, in attesa del messaggio di ripristino preferenze. Lo stesso errore è riprodotto su `main`. |
| Sessioni | Gli stessi cinque scenari per browser vanno in timeout sulla personalizzazione builtin, l'editor Panoramica, la navigazione dopo la duplicazione, il reload dopo il ripristino e il comando «Rimuovi serie 2». La causa di questi timeout resta da isolare. |
| Flussi eseguiti con successo | Gli scenari eseguiti fino alla fine mantengono gli esiti della baseline. Il run mirato sulla build finale passa 8 scenari, con azioni contestuali, avvio, progressione, chiusura dalla Home e sessione libera offline su Chromium e WebKit. |
| Dispositivo | Le suite sono state eseguite su Chromium e WebKit desktop. Manca la verifica su un iPhone in modalità standalone. |

Il chunk del database è passato da circa 31 a 57 kB gzip, in parte perché la validazione usata dalla migrazione viene caricata all'avvio. Il tempo di avvio su un dispositivo iOS resta da misurare.

## File coinvolti

| Area | File |
| --- | --- |
| Modello e persistenza | `src/domain/exercises.ts`, `src/db/entities.ts`, `src/db/database.ts`, `src/db/legacy-records.ts` |
| Catalogo | `src/data/exercises/index.ts`, `src/data/exercises/types.ts`, `src/data/exercises/versions/v4.ts`, `src/db/catalog-migrations.ts`, `src/db/exercise-resolution.ts` |
| Backup | `src/apis/backup.ts`, `src/schemas/backup.ts` |
| Compatibilità dei flussi attuali | `src/apis/exercise.ts`, `src/apis/exercise-configuration.ts`, `src/apis/workout-plan.ts`, `src/apis/workout-session.ts`, `src/components/shared/ExerciseTypeIcon.tsx` |
| Test Vitest | `src/db/__tests__/persistence-v2.test.ts`, `src/db/__tests__/fixtures/legacy.ts`, `src/db/__tests__/fixtures/backup.ts`, `src/db/__tests__/catalog-migrations.test.ts`, `src/db/__tests__/initialize.test.ts`, `src/apis/__tests__/backup.test.ts`, `src/apis/__tests__/exercise-overrides.test.ts`, `src/apis/__tests__/workout-plan-wizard.test.ts`, `src/domain/exercises.test.ts` |
| Test end-to-end | `tests/workout-session.browser.mjs`, `tests/workout-plan-wizard.browser.mjs`, `tests/pwa-update.browser.mjs` |
| Documentazione | `docs/multi-type-exercises-phase-2.md`, `docs/multi-type-exercises-phase-3.md` |
