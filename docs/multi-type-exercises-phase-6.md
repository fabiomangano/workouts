# Gym Tracker · Fase 6 della configurazione degli allenamenti

## Percorsi e componenti

Il wizard e l’editor aperto dalla scheda usavano serie legacy con ripetizioni e carico. Il form per il singolo esercizio aveva una seconda implementazione con default locali. Il dettaglio dell’allenamento leggeva la stessa proiezione legacy, che restituisce serie vuote per i nuovi profili. Il riepilogo della scheda mostrava già il numero di esercizi e apriva l’editor dell’allenamento.

La card `ExerciseConfigurationCard` riunisce immagine, nome, riepilogo e rimozione. Nelle liste conserva anche l’espansione e il riordino. `ExerciseConfigurationFields` serve sia la card espandibile sia il form singolo. Riusa `NumericStepper`, `NumericValueInput`, `ConfirmationSheet`, `Button`, i token del piano e le safe area già gestite da `FormViewport`. Sui viewport stretti i controlli numerici passano a una colonna. La rimozione dell’intero esercizio resta nell’header della card. Il riepilogo della scheda continua ad aprire direttamente l’editor.

## Campi e profilo

| Misurazione | Serie uniformi | Colonne personalizzate |
| --- | --- | --- |
| Ripetizioni e carico | Serie, Ripetizioni, Carico, Recupero | Ripetizioni e Carico |
| Ripetizioni | Serie, Ripetizioni, Recupero | Ripetizioni |
| Durata | Serie, Durata, Recupero | Durata |
| Durata e carico | Serie, Durata, Carico, Recupero | Durata e Carico |

Il profilo effettivo di un nuovo esercizio usa i default risolti del catalogo, compresi eventuali override, e le preferenze dell’app. La modifica parte dal profilo salvato. La misurazione e la lateralità si possono cambiare dalla matita accanto al profilo. La riconfigurazione agisce sulla sola configurazione aperta.

`changeTrackingMode` mantiene gli ID, il numero di serie, il recupero, i lati e i campi con la stessa unità. Un passaggio da ripetizioni a durata, ad esempio, propone 30 s. Un passaggio inverso propone le ripetizioni predefinite nelle impostazioni. Un nuovo campo Carico parte vuoto. Il cambio richiede conferma quando elimina ripetizioni, durata o un carico specificato, compreso 0 kg. Il foglio elenca i campi rimossi e il nuovo default, quando applicabile.

La durata si inserisce direttamente in secondi e lo step è di 5 s. Ad esempio 300 corrisponde a 5 min nel riepilogo. Il recupero usa il valore programmato e accetta 0 s. Nei riepiloghi le serie uniformi sono condensate, mentre le serie con target diversi mostrano l’intervallo e il dettaglio ordinato quando serve. I riepiloghi indicano il carico variabile e distinguono 0 kg da un carico assente.

## Serie e lateralità

- Il passaggio a Personalizzate espone la stessa lista di target e gli stessi ID. Le serie aggiunte ereditano il primo target corrente e ricevono nuovi ID. Le serie rimaste dopo una riduzione o una rimozione conservano identità e valori.
- Per tornare a Uniformi con target diversi serve una conferma che indica il target esatto della prima serie. Con target identici il passaggio è immediato. Il formato persistito conserva la lista dei target. Riaprendo una configurazione i target uguali vengono presentati inizialmente come Uniformi.
- Nessuna e Bilaterale hanno una sola esecuzione per serie. Unilaterale mostra Entrambi, Sinistra e Destra. La prima impostazione è Entrambi, salvo una selezione già salvata. Con Entrambi, il target si applica a ciascun lato e il conteggio continua a riferirsi alle serie logiche. Il recupero è programmato dopo la serie logica.
- Il contratto della programmazione contiene un target per serie logica. Gli eventuali target di sessione e le prestazioni diversi tra sinistra e destra appartengono allo snapshot e restano indipendenti. La programmazione continua a usare Dexie v2 e le API tipizzate della fase 4.

## Duplicazione

I due flussi richiesti sono disponibili nelle viste salvate. «Duplica allenamento» crea una copia nello stesso piano senza giorni assegnati, in modo da lasciare libero il calendario esistente. «Duplica scheda» crea una scheda inattiva che mantiene la propria programmazione settimanale e partirà alla prima sessione completata. Entrambe le operazioni copiano atomicamente ordine, profili, lati, serie, recuperi e note. Le copie generano identità indipendenti e condividono i riferimenti al catalogo. Le sessioni attive e lo storico continuano a riferirsi alle configurazioni d’origine.

## File

| Area | File |
| --- | --- |
| Editor e wizard | [ExerciseConfigurationCard.tsx](../src/features/workout-plan-wizard/ExerciseConfigurationCard.tsx), [ExerciseConfigurationFields.tsx](../src/features/workout-plan-wizard/ExerciseConfigurationFields.tsx), [ExerciseConfigurationStep.tsx](../src/features/workout-plan-wizard/ExerciseConfigurationStep.tsx), [WorkoutExerciseEditor.tsx](../src/features/workout-plan-wizard/WorkoutExerciseEditor.tsx), [WorkoutPlanWizard.tsx](../src/features/workout-plan-wizard/WorkoutPlanWizard.tsx), [draft.ts](../src/features/workout-plan-wizard/draft.ts) |
| Form e riepiloghi | [CreateEditWorkoutExercise.tsx](../src/pages/CreateEditWorkoutExercise/CreateEditWorkoutExercise.tsx), [Workout.tsx](../src/pages/Workout/Workout.tsx), [WorkoutPlan.tsx](../src/pages/WorkoutPlan/WorkoutPlan.tsx), [DraftWorkoutDetailStep.tsx](../src/features/workout-plan-wizard/DraftWorkoutDetailStep.tsx), [WorkoutDetailContent.tsx](../src/components/shared/WorkoutDetailContent.tsx) |
| Dominio e API | [exercise-series.ts](../src/domain/exercise-series.ts), [format-exercise-sets.ts](../src/utils/format-exercise-sets.ts), [exercise-configuration.ts](../src/apis/exercise-configuration.ts), [workout.ts](../src/apis/workout.ts), [workout-plan.ts](../src/apis/workout-plan.ts) |
| Verifiche | [workout-configuration.browser.mjs](../tests/workout-configuration.browser.mjs), [workout-plan-wizard.browser.mjs](../tests/workout-plan-wizard.browser.mjs), [exercise-series.test.ts](../src/domain/exercise-series.test.ts), [exercise-profiles.test.ts](../src/apis/__tests__/exercise-profiles.test.ts), [format-exercise-sets.test.ts](../src/utils/__tests__/format-exercise-sets.test.ts) |

## Screenshot mobile

App in modalità standalone simulata a 390 × 844.

- [Ripetizioni e carico](screenshots/phase-6/reps_weight-390x844.png)
- [Ripetizioni](screenshots/phase-6/reps-390x844.png)
- [Durata](screenshots/phase-6/duration-390x844.png)
- [Durata e carico](screenshots/phase-6/duration_weight-390x844.png)
- [Unilaterale su entrambi i lati](screenshots/phase-6/unilaterale-390x844.png)

## Verifiche e confronto con la fase 5

Le prove coprono le quattro modalità e le relative colonne personalizzate, la lateralità nei tre stati di base e la selezione dei lati, 0 kg e carico assente, recupero a zero, durata di più minuti e conferme di conversione. Le prove usano anche la ricarica dopo il salvataggio, la creazione nel wizard e da una scheda salvata, la modifica dal dettaglio, la copia con rollback e il confronto degli snapshot prima e dopo la riconfigurazione. Le fixture di migrazione Dexie continuano a verificare ID, valori legacy e sessioni storiche.

| Controllo | Risultato |
| --- | --- |
| Build, type checking, lint e `git diff --check` | Passati. I due errori React Hooks della fase 5 sono risolti nelle viste interessate. |
| Vitest | 262 test passati su Chromium e WebKit, da 258 nella fase 5. |
| Configurazione multitype | 6 scenari passati su Chromium e WebKit, inclusi creazione, salvataggio e riapertura offline sulla build di produzione. |
| Wizard e viste collegate | 8 scenari passati su Chromium e WebKit. |
| Catalogo su build di produzione | 6 scenari passati su Chromium e WebKit. |
| Suite sessioni | 18 passati e 4 timeout riprodotti dalla baseline. |
| Aggiornamento PWA | 2 timeout già presenti e fallimento del test padre. |
| Suite E2E esistenti | 26 passati e 7 fallimenti, da 24 passati e 9 fallimenti. |

I due test del wizard fallivano durante la misurazione della lista subito dopo il ripristino del viewport simulato, con il footer ancora nascosto. I test ora attendono il footer visibile e verificano ancora geometria, scroll, filtri, tastiera simulata, assenza di overflow e salvataggio. I quattro timeout della suite sessioni riguardano il ripristino del database e la rimozione di una serie durante la ripresa su entrambi i browser. L’aggiornamento PWA si ferma sul messaggio di conferma del ripristino delle preferenze in entrambi i browser. I due problemi restano tracciati per i flussi interessati.

## Verifiche e decisioni ancora aperte

La configurazione è stata provata a 320 × 568 e 390 × 844 in standalone simulato. WebKit ha registrato messaggi intermittenti di importazione durante le navigazioni servite da Vite in sviluppo. Gli scenari del wizard e della configurazione hanno completato tutte le asserzioni. Le prove del catalogo e della configurazione offline sulla build di produzione sono passate senza questi messaggi.

La verifica delle safe area su un iPhone fisico resta aperta. L’esecuzione delle nuove modalità appartiene alla fase 8. Il motore dei timer resta in attesa dell’approvazione della fase 7.

La fase 6 è stata approvata. [Motore dei timer nella fase 7](multi-type-exercises-phase-7.md)
