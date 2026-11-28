# Gym Tracker · Fase 9 di storico, riepiloghi e Home

## Schermate

Il riepilogo finale legge la sessione e gli snapshot in un’unica transazione. Riusa l’indicatore circolare con check bold della Home. La parte alta distingue «Ottimo lavoro!» da «Risultati salvati» e mostra durata, esercizi e serie logiche. Le metriche specifiche compaiono quando c’è un valore applicabile. «Torna alla Home» rimane raggiungibile anche negli allenamenti lunghi.

Lo storico conserva le sezioni settimanali e mensili, il calendario e l’eliminazione tramite foglio di conferma. Le righe riportano nome salvato, data, durata, stato e rapporto di esercizi completati. L’accesso dallo storico apre lo stesso riepilogo in modalità compatta, con titolo e data in testa e ritorno alla lista o al calendario di origine. Da entrambe le viste si possono aprire le sezioni dei singoli esercizi o espanderle tutte.

La Home continua a usare lo sfondo, la composizione e le azioni dei diversi stati già approvati. La lettura del progresso passa dalla stessa API che usa il dominio. L’anello rappresenta esercizi completati diviso esercizi totali. Avanzare tra gli esercizi e confermare un solo lato di una serie su due lati lasciano invariato il numero di esercizi completati. La vista di un allenamento previsto usa le configurazioni tipizzate. I percorsi di avvio, ripresa, consultazione, giorno di riposo e allenamento anticipato seguono le regole già presenti.

Il dettaglio dell’allenamento programmato usa già la formattazione dei target tipizzati. Il riepilogo della scheda continua ad aprire il dettaglio dell’allenamento. La progressione è gestita dal carry-over del dominio e non ha una schermata dedicata.

## Metriche e formattazione

`getSessionResultMetrics` centralizza i valori del riepilogo finale. La durata complessiva è la differenza tra timestamp di conclusione e avvio e include pause e recuperi. La visualizzazione usa i minuti interi trascorsi, con «Meno di 1 min» al di sotto del primo minuto e «—» se la durata è indisponibile. L’avanzamento usa `getSessionProgress`, che conta una serie logica quando tutti i lati richiesti sono confermati.

Il **volume di carico in kg** è la somma di `ripetizioni effettive × carico effettivo in kg` per ciascuna esecuzione richiesta e confermata di tipo `reps_weight` con carico specificato. Ogni lato richiesto contribuisce una volta con i propri valori. Il carico mantiene il significato del valore inserito durante la sessione, senza moltiplicatori per mano o attrezzatura. Lo zero è una misura valida. Un carico assente viene escluso e, se sono presenti valori noti, il riepilogo indica quante esecuzioni confermate hanno contribuito. Gli esercizi a tempo con carico restano consultabili con entrambe le dimensioni nei risultati.

L’**esecuzione a tempo** somma i millisecondi effettivi delle esecuzioni confermate in `duration` e `duration_weight`, compresi i lati confermati di una serie parziale. Un target di 45 s con durata confermata di 17 s contribuisce per 17 s. L’aggregazione usa la prestazione salvata, quindi pause, target, bozze e countdown in attesa di conferma non contribuiscono. Una misura effettiva pari a zero rimane distinguibile da un valore assente.

I riepiloghi brevi mostrano le prestazioni confermate, con durata leggibile anche oltre un minuto. Per serie differenti mostrano intervalli e carico variabile o parziale. L’indicazione «per lato» compare quando le prestazioni confermate coincidono serie per serie. Altrimenti la sintesi separa sinistra e destra.

## Lateralità, sessioni parziali e dati legacy

La durata su due lati usa la tabella compatta Serie, Sinistra, Destra. Le misurazioni con più dimensioni mantengono righe per lato con colonne coerenti con il tracking mode. Se è richiesto un solo lato, il dettaglio mostra quel lato e le relative prestazioni. Un trattino e lo stato «Non confermata» distinguono una prestazione mancante da un risultato pari a zero. Nomi e valori si spezzano nei viewport stretti.

Gli snapshot sono la fonte del nome salvato, della misurazione, dei lati, delle serie e delle prestazioni. Il dettaglio distingue il carico non specificato da quello storico sconosciuto e segnala un target legacy indisponibile. Le vecchie bozze restano fuori da tabelle e aggregazioni. L’attrezzatura, quando presente nello snapshot, è mostrata come contesto. Le sessioni concluse ma incomplete mantengono progresso, testo e indicatore coerenti con i risultati confermati.

I record Dexie e gli archivi ZIP continuano a usare i contratti delle fasi precedenti. Il lettore attuale accetta i backup supportati delle versioni precedenti. Gli ZIP v7 con i campi aggiuntivi del timer possono essere rifiutati dalle build antecedenti alla fase 7. Il carry-over continua a rispettare la programmazione compatibile e la separazione tra target e prestazione.

## File e componenti

| Area | File |
| --- | --- |
| Aggregazione e formato | [session-metrics.ts](../src/domain/session-metrics.ts), [format-exercise-sets.ts](../src/utils/format-exercise-sets.ts), [workout-session.ts](../src/apis/workout-session.ts) |
| Riepilogo finale e dettaglio storico | [SessionSummary.tsx](../src/pages/SessionSummary/SessionSummary.tsx), [SessionExerciseResults.tsx](../src/pages/SessionSummary/SessionExerciseResults.tsx) |
| Lista, calendario e accesso alle sessioni | [Sessions.tsx](../src/pages/Sessions/Sessions.tsx), [StartWorkout.tsx](../src/pages/Sessions/StartWorkout.tsx) |
| Home e indicatore condiviso | [Home.tsx](../src/pages/Home/Home.tsx), [ActiveWorkout.tsx](../src/pages/Home/ActiveWorkout.tsx), [WorkoutIndicator.tsx](../src/components/shared/WorkoutIndicator.tsx) |
| Prove | [session-metrics.test.ts](../src/domain/session-metrics.test.ts), [format-exercise-sets.test.ts](../src/utils/__tests__/format-exercise-sets.test.ts), [session-history.browser.mjs](../tests/session-history.browser.mjs), [session-multitype.browser.mjs](../tests/session-multitype.browser.mjs), [workout-session.browser.mjs](../tests/workout-session.browser.mjs) |

Le viste riusano `Button`, `AppHeader`, `ExerciseTypeIcon`, le classi delle righe, `EmptyState`, `SessionCalendar`, `ConfirmationSheet` e i token del tema.

## Screenshot mobile

Acquisiti dalla build di produzione a 390 × 844 con la modalità standalone simulata.

| Stato | Screenshot |
| --- | --- |
| Forza | [Riepilogo forza](screenshots/phase-9/riepilogo-forza-390x844.png) |
| Posturale | [Riepilogo posturale](screenshots/phase-9/riepilogo-posturale-390x844.png) |
| Allenamento misto | [Riepilogo misto](screenshots/phase-9/riepilogo-misto-390x844.png) |
| Conclusione parziale | [Sessione parziale](screenshots/phase-9/sessione-parziale-390x844.png) |
| Lista | [Lista delle sessioni](screenshots/phase-9/lista-sessioni-390x844.png) |
| Prestazioni unilaterali | [Dettaglio unilaterale](screenshots/phase-9/storico-unilaterale-390x844.png) |
| Sessione migrata | [Dettaglio legacy](screenshots/phase-9/dettaglio-legacy-390x844.png) |
| Home con sessione in corso | [Home in corso](screenshots/phase-9/home-in-corso-390x844.png) |
| Home con sessione terminata | [Home conclusa](screenshots/phase-9/home-conclusa-390x844.png) |

## Verifiche e baseline

| Controllo | Esito |
| --- | --- |
| Build, type checking, lint e `git diff --check` | Passati. |
| Vitest su Chromium e WebKit | 306 passati, da 300 nella fase 8. I nuovi test coprono metriche universali, valori nulli, zero, durate confermate e risultati per lato. |
| Suite originale delle sessioni | 22 su 22. La prova Home attende esplicitamente il ritorno alla pagina prima di verificare il rapporto degli esercizi. |
| Sessione multitype e reload del timer | 4 su 4 e 2 su 2. La prova multitype verifica il lato mancante nella tabella compatta. |
| Nuovi scenari di storico, riepiloghi e Home | 4 su 4 su Chromium e WebKit. Comprendono modifica successiva di catalogo e scheda, dettaglio legacy, reload offline, sessione parziale e ripresa. |
| Wizard e dettaglio allenamento | 8 su 8. |
| Catalogo e configurazione | 6 su 6 per ciascuna suite, inclusi override, migrazione v1, duplicazione e configurazione offline. |
| Aggiornamento PWA | Riprodotti i due timeout già tracciati sul messaggio «Preferenze ripristinate.» e il conseguente fallimento del test padre. |

Le 52 prove browser funzionali includono un viewport da 320 × 568, un nome di esercizio lungo e la verifica dell’assenza di scorrimento orizzontale nello storico. I test originali coprono anche i viewport da 375, 390 e 430 px. Durante le prove di configurazione WebKit riproduce i messaggi intermittenti di importazione sul server Vite di sviluppo già rilevati nella fase 6. Tutte le asserzioni di configurazione risultano superate.

Alla chiusura della fase 9 restavano aperti i timeout dell’aggiornamento PWA e la verifica su iPhone fisico con PWA installata. La fase 9 è stata approvata. [Testing, stabilizzazione e preparazione al rilascio](multi-type-exercises-phase-10.md)
