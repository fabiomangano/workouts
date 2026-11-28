# Gym Tracker · Fase 8 della sessione di allenamento

## Assessment e struttura

La sessione caricava la proiezione legacy, che riduceva ogni serie a ripetizioni, carico e stato di completamento singolo. La stessa proiezione alimentava il dettaglio della sessione conclusa. Ora il layout carica direttamente gli snapshot `SessionExerciseRecord` e usa le regole di completamento del dominio. La navigazione libera, lo swipe, le transizioni, l’header, immagini, video, descrizione, note e preferenze locali utilizzano i componenti esistenti.

`SessionPerformance` sceglie tra la tabella delle ripetizioni e il tracker a tempo. Serie e lati sono identificati dai rispettivi ID. Le selezioni dell’utente restano disponibili mentre ci si sposta tra gli esercizi. Al reload la schermata riparte dall’esercizio salvato e, se gli appartiene un countdown di esecuzione ripristinabile, visualizza la serie e il lato associati.

| Tracking mode | Registrazione |
| --- | --- |
| Ripetizioni e carico | Tabella con ripetizioni, carico e conferma. Il campo carico distingue il valore zero dal campo vuoto. |
| Ripetizioni | Stessa tabella con la sola colonna delle ripetizioni. |
| Durata | Selettore serie, target della sessione in secondi, countdown con anello e durata effettiva correggibile. |
| Durata e carico | Stesso tracker a tempo con carico effettivo separato dal target. |

La tabella riusa `NumericStepper` per inserimento diretto e incrementi. Sui viewport stretti «Modifica» e «Regola serie» rendono disponibili gli stepper completi mantenendo il formato tabellare. Le serie si aggiungono e rimuovono nello snapshot. La rimozione di una serie confermata o con timer usa il foglio di conferma esistente. La tabella mostra, quando applicabile, i valori del lato in vista.

## Lateralità e risultati

I selettori identificano la serie corrente e le serie completate con un segno di spunta. Il selettore laterale compare per «Entrambi» e mostra il completamento per lato. Con un solo lato la schermata mostra quello richiesto. Dopo la prima conferma la vista propone l’altro lato. Dopo l’ultima conferma rende disponibile una serie incompleta. Ogni esecuzione a tempo richiede un avvio esplicito. Il conteggio e il riepilogo usano serie logiche.

La durata scelta per la sessione resta distinta dal target della scheda e dalla prestazione. Il target si modifica con inserimento diretto o step da 5 s. Se appartiene a un tentativo presente, il campo è protetto anche nella transazione. L’utente può annullare il tentativo per sbloccarlo. Il countdown espone Play, Pausa, Ripresa, Azzera, Interrompi e Annulla in base allo stato. La scadenza e l’interruzione mostrano la misura del motore. La durata effettiva si può correggere o inserire manualmente in secondi, anche con decimali. Il carico effettivo può essere inserito o modificato separatamente.

La bozza valida più recente ha precedenza sulla misura proposta al momento della conferma. Un avvio o un reset azzera la durata di una bozza precedente e conserva il carico effettivo scelto. La correzione diretta di una prestazione confermata aggiorna il risultato e lascia intatto il countdown del recupero. La riapertura è un’azione distinta che riporta il lato o la serie allo stato da confermare e può invalidare il recupero associato. La successiva conferma esplicita segue le regole del motore.

## Motore, recupero e conflitti

`useSessionTimer` alimenta il timer circolare e il recupero fisso sopra la navigazione dalla stessa osservazione di sessione. Il selettore delle serie osserva solo il record persistito. Il layout e i dettagli dell’esercizio restano indipendenti dagli aggiornamenti del residuo. I completamenti passano dal motore, che decide atomicamente se avviare il recupero. Il pannello mostra il tempo, il progresso lineare, pausa e ripresa, ±15 s, salto e reset. Durante la navigazione mostra l’esercizio di origine quando diverso da quello aperto. La regolazione ±15 s modifica il timer corrente. L’editor «Recupero tra serie» resta la preferenza per l’esercizio nello snapshot.

La sostituzione di un countdown indica esercizio, serie e lato, quando presente. La conferma usa la revisione restituita dal conflitto. La navigazione da sola mantiene in corso il timer attivo. Le azioni esplicite di chiusura o annullamento mostrano il timer coinvolto e chiudono la sessione con le sole prestazioni confermate. Il recupero terminato è annunciato da uno stato testuale. L’anello e il tempo numerico rispettano reduced motion e gli annunci di accessibilità riguardano i cambi di stato. Il countdown visuale resta consultabile senza annunci a ogni tick.

Il ripristino usa scadenze assolute, IndexedDB e il lifecycle della fase 7. I feedback sono visivi. Su iOS il runtime della PWA può essere sospeso e lo stato viene riconciliato al ritorno. La verifica su iPhone fisico resta aperta.

## Riepiloghi e compatibilità

Il riepilogo in corso mostra target scelti e completamento per serie logica. Target uguali sui due lati si condensano in «per lato». Quando differiscono, i lati sono indicati separatamente. Il riepilogo finale conserva il layout e adatta le colonne alla misurazione e ai lati. Il volume esistente riguarda solo le prestazioni confermate di ripetizioni con carico. Il redesign di storico, Home e riepilogo finale appartiene alla fase 9.

La programmazione, gli ID di serie e il carry-over seguono le regole delle fasi precedenti. Per un target scelto di 45 s con una prestazione confermata di 17 s, la sessione successiva può riproporre 45 s. Dexie resta alla v2. Il lettore ZIP v7 accetta i backup precedenti. Le versioni dell’app antecedenti alla fase 7 possono rifiutare gli ZIP v7 che contengono i nuovi campi facoltativi del timer.

## File

| Area | File |
| --- | --- |
| Layout e navigazione | [WorkoutSession.tsx](../src/pages/WorkoutSession/WorkoutSession.tsx), [SessionExerciseDetails.tsx](../src/pages/WorkoutSession/SessionExerciseDetails.tsx), [SessionEndActions.tsx](../src/pages/WorkoutSession/SessionEndActions.tsx) |
| Prestazioni e selezione | [SessionPerformance.tsx](../src/pages/WorkoutSession/SessionPerformance.tsx), [SessionExerciseSets.tsx](../src/pages/WorkoutSession/SessionExerciseSets.tsx), [SessionSeriesSelection.tsx](../src/pages/WorkoutSession/SessionSeriesSelection.tsx), [SessionSetRemoval.tsx](../src/pages/WorkoutSession/SessionSetRemoval.tsx), [useSessionSetRemoval.ts](../src/pages/WorkoutSession/useSessionSetRemoval.ts), [session-controls.ts](../src/pages/WorkoutSession/session-controls.ts) |
| Timer e aggiornamenti atomici | [SessionTimedSets.tsx](../src/pages/WorkoutSession/SessionTimedSets.tsx), [SessionRestTimer.tsx](../src/pages/WorkoutSession/SessionRestTimer.tsx), [useSessionTimer.ts](../src/hooks/useSessionTimer.ts), [workout-session.ts](../src/apis/workout-session.ts), [session-timing.ts](../src/apis/session-timing.ts), [session-performance.ts](../src/apis/session-performance.ts) |
| Riepiloghi | [SessionOverview.tsx](../src/pages/WorkoutSession/SessionOverview.tsx), [SessionSummary.tsx](../src/pages/SessionSummary/SessionSummary.tsx), [format-exercise-sets.ts](../src/utils/format-exercise-sets.ts). Le funzioni di proiezione in `session-progress.ts` sono sostituite dal dominio. |
| Verifiche | [session-multitype.browser.mjs](../tests/session-multitype.browser.mjs), [engine.test.ts](../src/features/session-timer/engine.test.ts), [format-exercise-sets.test.ts](../src/utils/__tests__/format-exercise-sets.test.ts) |

## Screenshot mobile

Acquisiti sulla build di produzione a 390 × 844, in standalone simulato, usando gli esercizi di prova del test browser.

| Stato | Screenshot |
| --- | --- |
| Ripetizioni e carico | [Ripetizioni e carico](screenshots/phase-8/ripetizioni-carico-390x844.png) |
| Solo ripetizioni | [Solo ripetizioni](screenshots/phase-8/solo-ripetizioni-390x844.png) |
| Durata prima dell’avvio | [Durata prima dell’avvio](screenshots/phase-8/durata-prima-390x844.png) |
| Countdown in esecuzione | [Durata in corso](screenshots/phase-8/durata-in-corso-390x844.png) |
| Countdown scaduto | [Durata terminata](screenshots/phase-8/durata-terminata-390x844.png) |
| Durata e carico | [Durata e carico](screenshots/phase-8/durata-carico-390x844.png) |
| Lati indipendenti | [Esercizio unilaterale](screenshots/phase-8/unilaterale-390x844.png) |
| Recupero | [Recupero attivo](screenshots/phase-8/recupero-attivo-390x844.png) |
| Riepilogo | [Riepilogo in corso](screenshots/phase-8/riepilogo-in-corso-390x844.png) |

## Verifiche e baseline

| Controllo | Esito |
| --- | --- |
| Build, type checking, lint e `git diff --check` | Passati. |
| Vitest su Chromium e WebKit | 300 passati, da 298 nella fase 7. Il nuovo scenario verifica bozza temporale, correzione, revisione del recupero e carry-over nella sessione successiva. |
| Suite originale delle sessioni | 22 su 22 passati sulla build finale, con gli script originali. |
| Reload reale del timer | 2 su 2 passati. |
| Suite della sessione multitype | 4 su 4 passati sulla build finale. Copre i quattro tracking mode, i lati, la correzione, i conflitti, il recupero e la navigazione. Verifica anche reload attivo e in pausa, scadenza durante la sospensione simulata, ripresa dalla Home offline, annullamento con timer attivo e conclusione parziale. |
| Aggiornamento PWA | Riprodotti i due timeout della baseline sul messaggio «Preferenze ripristinate.» e il conseguente fallimento del test padre. |

I test mobile usano anche un viewport 320 × 568, controllano la geometria del footer, i target da almeno 44 px del pannello di recupero, il gesto orizzontale e il posizionamento del campo con tastiera simulata. I test originali conservano le verifiche su video, immagine offline, note, indicatori Home e layout a 320, 375, 390 e 430 px.

Restano aperti il test di aggiornamento PWA e la verifica su iPhone fisico. La fase 8 è stata approvata. [Storico, riepiloghi e Home nella fase 9](multi-type-exercises-phase-9.md)
