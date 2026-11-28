# Gym Tracker · Fase 4 delle API e utility

## Assunzioni trovate nel codice

| Area | Assunzione precedente e adattamento |
| --- | --- |
| Catalogo e hook | Le API risolvevano già gli override e i default. La validazione era limitata al nome e ai conflitti sulle immagini. Creazione e modifica ora validano i campi di catalogo e gli enum. Gli hook continuano a delegare i salvataggi alle API. |
| Workout e WorkoutPlan | Le relazioni e il calendario trattano le configurazioni per ID. La creazione aggregata della scheda costruiva sempre serie a ripetizioni e carico. Ora accetta anche bozze tipizzate miste e usa la stessa validazione dell'API della configurazione. |
| Configurazione | I metodi usati dagli editor restituivano serie piatte. Le API leggono e scrivono anche record canonici v2 con modalità, scope e target discriminati. L'editor precedente usa una proiezione compatibile e mostra il suo stato di errore per i record che non può aprire. |
| Sessioni e storico | L'avvio ereditava struttura, recupero e serie dalla sessione precedente. Ora genera lo snapshot dalla configurazione e applica il carry-over al singolo target. Lo storico e la Home possono leggere progresso e record canonici senza dedurre valori dai campi legacy. |
| Serie e riepiloghi | Le regole degli editor erano legate a `reps` e `weightKg`. Le utility tipizzate espongono modifica, conversione, metadata e riepiloghi per ogni modalità. Le viste attuali continuano a usare i propri componenti. |

Gli accessi a `reps`, `weightKg` e `completed` dei componenti esistenti operano sulle proiezioni legacy. Le letture canoniche usano le discriminated union e restringono la modalità prima di leggere i campi applicabili. Dexie resta a v2, con gli stessi store e indici.

## Contratti pubblici

| API | Operazioni e contratti |
| --- | --- |
| `exerciseApi` | `create(ExerciseInput)`, `update(id, ExerciseChanges)`, letture e rimozione. Il tipo è indipendente dai default. Una modifica parziale lascia disponibili i default correnti. Per un builtin le modifiche passano dagli override e si possono ripristinare i valori della base. Gli snapshot e le schede salvate vengono letti dai rispettivi record. |
| `exerciseConfigurationApi` | `getRecord(id)`, `getRecordsForWorkout(workoutId)`, `createRecord(ConfigurationDraft & { workoutId })`, `updateRecord(id, ConfigurationChanges)`, `remove`, `reorder` e `saveWorkoutConfiguration`. `ConfigurationDraft` combina `exerciseId`, note e `ExerciseConfigurationProfile`. `ConfigurationChanges` può sostituire l'intero profilo in modo esplicito oppure modificare note e ordine. |
| `workoutPlanApi` | `createWithWorkouts(CompletePlanInput)` accetta più modalità nella stessa scheda e nello stesso allenamento. Le bozze canoniche conservano gli ID delle serie. Gli ID temporanei del wizard legacy ricevono identità persistite. |
| `workoutSessionApi` | `start(StartSessionInput)`, `getExerciseRecords(sessionId)`, `getProgress(sessionId)`, `updateExerciseRecord(sessionId, exerciseId, fields)`, `updateExecution(sessionId, exerciseId, setId, side, change)`, `reopenSet`, `addSet`, `removeSet`, `getTimerState`, `setTimer`. |

L'API di configurazione valida target, modalità, lateralità, recupero, note e unicità degli ID. Una serie programmata contiene un solo target da applicare ai lati richiesti. `saveWorkoutConfiguration` verifica la versione dei record letti e applica la sostituzione in transazione. La rimozione di un esercizio dalla scheda resta protetta durante una sessione attiva. [API configurazioni](../src/apis/exercise-configuration.ts)

## Snapshot e carry-over

All'avvio, la sessione copia modalità, scope, recupero, note, tipo e nome effettivi dell'esercizio. Una copia separata conserva ID, revisione, recupero e tutte le serie programmate. Ogni serie di sessione riceve un ID proprio e mantiene l'ID della serie della scheda in `plannedSetId`. Le esecuzioni hanno un target scelto e iniziano in stato `pending` con bozza nulla. [Costruzione dello snapshot](../src/apis/session-snapshot.ts)

Il carry-over cerca la sessione conclusa più recente dello stesso allenamento. Se due sessioni condividono la stessa data di conclusione, usa la programmazione. Dentro la sessione cerca una corrispondenza univoca per ID della configurazione e dell'esercizio, stessa modalità e stesso scope. Per ogni serie verifica l'ID nello snapshot originario e il collegamento `plannedSetId` nella serie di sessione. Per ciascun lato accetta la sola esecuzione con lo stesso identificativo e stato `completed`.

La precedenza si applica **alla singola serie**. Se cambia anche un solo campo del target originario, la serie riparte dal target attuale della scheda. Un cambio di modalità o di scope esclude l'intera corrispondenza dell'esercizio. Note, riordino e modifiche a un altro target lasciano progredire le serie con identità e parametri invariati. Numero di serie e recupero seguono sempre la scheda, anche quando cambiano. La revisione temporale si conserva per lo storico, mentre il confronto usa i valori programmati per distinguere le modifiche pertinenti.

| Modalità | Target riproposto |
| --- | --- |
| `reps_weight` | Ripetizioni e carico effettivi confermati. Il carico `null` resta distinto da `0`. |
| `reps` | Ripetizioni effettive confermate. |
| `duration` | Durata scelta per l'esecuzione confermata. |
| `duration_weight` | Durata scelta e carico effettivo confermato. |

Una tenuta programmata da 30 s, impostata a 45 s e confermata dopo 17 s, ripropone 45 s. Lo snapshot iniziale conserva 30 s e lo storico conserva 17.000 ms. In una serie con due lati, il sinistro confermato può trasferire 45 s mentre il destro ancora aperto resta a 30 s. Le serie aggiunte in sessione sono prive di `plannedSetId`. Una serie eliminata in sessione può tornare nella successiva se la scheda la prevede. Timer, completamenti e recupero temporaneo appartengono alla singola sessione.

```ts
const session = await workoutSessionApi.start({ workoutId });
const [exercise] = await workoutSessionApi.getExerciseRecords(session.id);
const [set] = exercise.sets;
await workoutSessionApi.updateExecution(session.id, exercise.id, set.id, "left", {
  kind: "target",
  target: { mode: "duration", durationSeconds: 45 },
});
await workoutSessionApi.updateExecution(session.id, exercise.id, set.id, "left", {
  kind: "complete",
  actual: { mode: "duration", durationMs: 17_000 },
});
```

`legacy_unknown` resta un valore esplicito nello storico. La stessa regola di matching vale per tutti i record. Quando mancano i riferimenti o la programmazione originaria, si parte dal target programmato attuale.

## Prestazioni e completamento

```ts
type SessionExecutionChange =
  | { kind: "target"; target: SetTarget }
  | { kind: "draft"; draft: DraftPerformance | null }
  | { kind: "complete"; actual?: ActualPerformance }
  | { kind: "reopen" };
```

Le mutazioni usano un ID di serie e un lato esplicito. Ogni mutazione valida l'intero record risultante e lo salva immediatamente nella stessa transazione che verifica sessione attiva e appartenenza. Il target e la bozza si possono modificare finché l'esecuzione è aperta. Per cambiare il target di un'esecuzione confermata si riapre il lato. La riapertura conserva la prestazione precedente come bozza. Una serie a tempo si conferma con millisecondi effettivi validi. Le modalità a ripetizioni consentono la conferma del valore precompilato. Se una serie è ancora collegata a un timer, la rimozione richiede prima la cancellazione di quel timer. [Operazioni di sessione](../src/apis/workout-session.ts)

Una serie logica è completa quando tutti i lati richiesti sono confermati. Un esercizio è completo con almeno una serie e tutte le serie complete. Una sola conferma con altre esecuzioni aperte rende l'esercizio parziale. Un esercizio senza conferme è in attesa durante la sessione e risulta saltato nel riepilogo dopo la chiusura. La posizione di navigazione serve alla ripresa. La conclusione anticipata è disponibile e la distinzione tra sessione conclusa e allenamento integralmente completato si ricava da due valori separati. [Regole di avanzamento](../src/domain/exercises.ts)

## Serie e presentazione

`exercise-series.ts` espone creazione dai default, aggiunta, duplicazione, eliminazione e modifica. Una serie duplicata riceve un nuovo ID. La transizione da uniformi a personalizzate copia i target e mantiene gli ID. La conversione inversa di target diversi richiede conferma esplicita e restituisce la copia originale per il ripristino. Il formato persistito contiene le serie risultanti. [Utility delle serie](../src/domain/exercise-series.ts)

Le utility di presentazione espongono campi, unità, etichette, step e formattazione localizzata. Esempi di programmazione sono `3 × 10 · 30 kg`, `3 × 8–12 rip.`, `3 × 30–60 s`, `3 × 30 s per lato` e `3 × 10 · Carico variabile`. Il riepilogo delle prestazioni usa i valori effettivi confermati, raggruppati per lato, mentre `formatSessionTarget` può indicare che un target storico non è disponibile. [Utility di presentazione](../src/utils/format-exercise-sets.ts)

## Contratto del timer

`getTimerState` restituisce lo stato e la sua revisione. `setTimer(sessionId, expectedRevision, update)` modifica lo stato solo se la revisione corrisponde. `null` cancella il timer. Un timer attivo con un'altra associazione richiede un'opzione esplicita di sostituzione. La validazione condivisa con gli archivi verifica sessione, esercizio, serie, modalità e lato.

Quando viene cancellato, la sessione conserva `timerRevision` come valore facoltativo fino alla scrittura successiva. Una richiesta tardiva può così essere riconosciuta anche se il timer è di nuovo assente. Il campo è non indicizzato e non richiede un upgrade Dexie. ZIP v7 continua a leggere gli archivi della fase 3. Una build della fase 3 con validazione rigorosa può rifiutare i nuovi ZIP v7 che contengono `timerRevision`. Il contratto serve al motore temporale della fase 7. [Schema e validazione](../src/schemas/session.ts)

## Verifiche e limiti

I test usano database isolati e verificano il round-trip della persistenza esistente, CRUD dei profili, gli override, lo snapshot indipendente, i quattro tipi di carry-over, note, riordino, aggiornamento dei target, serie aggiunte o rimosse, conclusione anticipata, riapertura dei lati e controllo di revisione. [Test API](../src/apis/__tests__/exercise-profiles.test.ts)

Build e type checking passano. Vitest passa 258 test su Chromium e WebKit, 50 in più rispetto alla fase 3. ESLint riporta i due errori React Hooks già presenti, in `CreateEditWorkoutExercise.tsx` e `Workout.tsx`. Il run Playwright completo ha riportato 18 passaggi e gli stessi 15 fallimenti della baseline. La verifica di aggiornamento PWA si ferma alle preferenze e quindi lascia scoperti i passaggi di aggiornamento successivi. [Baseline della fase 3](multi-type-exercises-phase-3.md#verifiche)

| Timeout originali della suite sessioni | Diagnosi su copie temporanee dei test |
| --- | --- |
| Ripresa e storico offline, editor fullscreen e duplicazione | I tre scenari aspettavano dialoghi nativi. Usando i fogli di conferma dell'app, i sei casi passano tra Chromium e WebKit. |
| Ripristino del database iniziale | Dopo aver annullato il foglio occorre riaprire «Informazioni». Usando il foglio effettivo e riaprendo la sezione, passano entrambi i browser. |
| Personalizzazione del builtin | Il test aspettava «Esercizio del catalogo», rimosso dal form. Usando il campo nome e i selettori correnti per ripristino e abbandono, passano entrambi i browser sulla build finale. |

Tutti e dieci i casi della suite sessioni passano nelle copie diagnostiche. Gli script originali restano il riferimento del run completo e i loro selettori vanno riallineati prima della fase 8. I casi wizard e aggiornamento PWA restano aperti. L'installazione su iPhone standalone resta fuori dalle verifiche eseguite.

## File coinvolti

| Area | File |
| --- | --- |
| API | `src/apis/exercise.ts`, `src/apis/exercise-configuration.ts`, `src/apis/workout-plan.ts`, `src/apis/workout-session.ts`, `src/apis/session-snapshot.ts`, `src/apis/session-performance.ts`, `src/apis/backup.ts`, `src/apis/index.ts` |
| Modello, schemi e utility | `src/domain/exercises.ts`, `src/domain/exercise-series.ts`, `src/db/entities.ts`, `src/db/legacy-records.ts`, `src/schemas/session.ts`, `src/schemas/backup.ts`, `src/utils/format-exercise-sets.ts` |
| Consumer | `src/features/workout-plan-wizard/WorkoutExerciseEditor.tsx`, `src/pages/CreateEditWorkoutExercise/CreateEditWorkoutExercise.tsx`, `src/pages/Home/Home.tsx`, `src/pages/SessionSummary/SessionSummary.tsx`, `src/pages/WorkoutSession/WorkoutSession.tsx`, `src/pages/WorkoutSession/session-progress.ts` |
| Test | `src/apis/__tests__/exercise-profiles.test.ts`, `src/domain/exercise-series.test.ts`, `src/utils/__tests__/format-exercise-sets.test.ts` |

La fase 5 integra visualizzazione e modifica dei default nel catalogo. [Report della fase 5](multi-type-exercises-phase-5.md)
