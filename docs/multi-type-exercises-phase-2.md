# Gym Tracker · Fase 2 del modello esercizi

## Baseline e rollback

Il branch `feat/multi-type-exercises` parte da `main` al commit `856ea47d97986da01e19632cee743fdceb8acb9e`. Prima delle modifiche, `npm run build` è passato e `npm test` ha passato 128 test su Chromium e WebKit. `npm run lint` ha segnalato due violazioni preesistenti di `react-hooks/set-state-in-effect`, in [CreateEditWorkoutExercise.tsx](../src/pages/CreateEditWorkoutExercise/CreateEditWorkoutExercise.tsx) alla riga 126 e in [Workout.tsx](../src/pages/Workout/Workout.tsx) alla riga 73.

La fase 2 usa Dexie v1, catalogo v3 e backup ZIP v6. Per provare la baseline con il branch ancora in lavorazione, estrarre il commit di partenza in una copia di lavoro separata. La build di baseline può leggere lo stesso database v1. Prima di provare la migrazione v2, esportare e verificare un backup v6 e usare un database isolato. Dopo un upgrade Dexie, un ritorno alla build v1 richiede il ripristino del backup in un database compatibile con la v1. Conservare separatamente il database v2 perché il backup precedente alla migrazione non contiene le prestazioni registrate dopo l'upgrade.

## Fixture legacy disponibili

| Copertura esistente | Fonte |
| --- | --- |
| Scheda, allenamento, configurazione, sessione conclusa, preferenze e immagine locale. | [Fixture backup](../src/db/__tests__/fixtures/backup.ts) |
| Serie storiche e riferimenti durante l'aggiornamento del catalogo. | [Test migrazioni catalogo](../src/db/__tests__/catalog-migrations.test.ts) |
| Importazione ZIP v5 e ZIP v6, inclusi override e immagini. | [Test backup](../src/apis/__tests__/backup.test.ts) |
| Ripresa di sessioni v1, note, carico nullo e storico offline. | [Scenari browser delle sessioni](../tests/workout-session.browser.mjs) |

Per la fase 3 servono una fixture Dexie v1 e archivi v5 e v6 con formato fissato. Devono includere una sessione attiva con serie miste, una sessione conclusa con riferimenti rimossi, immagini con override, carichi `null` e `0` nello stesso esercizio, e identificativi verificabili prima e dopo la migrazione. Il test deve verificare la conservazione dei valori effettivi anche quando il target originale è sconosciuto.

## Modello di dominio

La tipologia descrive la finalità dell'esercizio. Il catalogo propone tracking e lateralità come default iniziali. `none` è il valore iniziale generico per la lateralità e può essere sostituito da un default specifico dell'esercizio. La singola configurazione sceglie il profilo effettivo con modalità, lati richiesti, recupero e serie programmate. Quando cambia un default di catalogo, la configurazione già salvata conserva il proprio profilo. La riconfigurazione è esplicita e riguarda quel solo allenamento.

I target sono una discriminated union su `mode` e ammettono i soli campi applicabili. `null` rappresenta un carico non specificato, mentre `0` rappresenta zero chilogrammi. Il default iniziale per i target a tempo è 30 secondi, con passo di configurazione di 5 secondi.

La sessione conserva una copia della programmazione, i target scelti per ogni esecuzione e i risultati confermati. I target a tempo sono in secondi e i risultati misurati in millisecondi. Il modello distingue un esercizio aggiunto a una sessione libera da uno storico v1 con programmazione sconosciuta. Una serie unilaterale è completa quando tutti i lati richiesti sono confermati, in qualunque ordine. L'esercizio è completo quando ha almeno una serie logica e tutte le sue serie sono complete.

## Carry-over e progressione

All'avvio, l'API v1 cerca la sessione più recente con stato `completed` dello stesso allenamento e abbina gli esercizi per `exerciseId`. Quando trova una corrispondenza eredita tutte le serie, i loro valori e il recupero della sessione precedente. Il conteggio segue quindi la sessione precedente, anche quando la programmazione è stata aggiornata. Le serie precedenti vengono aperte come non completate. [Creazione della sessione](../src/apis/workout-session.ts)

La politica approvata dopo la fase 2 è uniforme. La scheda decide struttura, numero di serie, recupero, modalità e lati. La sessione precedente può contribuire ai soli valori delle esecuzioni compatibili e confermate, con abbinamento per configurazione, serie e lato. Una revisione della programmazione prevale sui valori precedenti. Le regole di abbinamento e i casi da verificare nella fase 4 sono nel [report della fase 3](multi-type-exercises-phase-3.md).

| Tracking mode | Valori proposti dalla sessione precedente |
| --- | --- |
| `reps_weight` | Ripetizioni e carico confermati. |
| `reps` | Ripetizioni confermate. |
| `duration` | Durata scelta come target per la sessione precedente, se la sua esecuzione è confermata. |
| `duration_weight` | Durata del target scelto e carico confermato. Se il target di durata è sconosciuto, si usa la durata della scheda. |

Se la scheda prevede 30 s, l'utente imposta 45 s per la sessione e conferma 17 s effettivi, la progressione può riproporre 45 s. Senza conferma il prossimo target torna ai 30 s programmati. I risultati già registrati restano nello storico con il loro valore effettivo.

## Verifiche della fase 2

`npm run build` ha passato il type checking e generato i file PWA. Il confronto con una build pulita della baseline ha trovato file di produzione identici. `npm test` ha passato 188 test su Chromium e WebKit, inclusi 30 nuovi casi di dominio per browser. Il lint dei file modificati passa, mentre il lint globale riporta i due errori della baseline.

Le tre suite Playwright aggiuntive riportano 18 test passati e 15 falliti, includendo il test padre della suite PWA. Gli scenari Home di avvio, avanzamento, completamento e sessione libera offline passano su entrambi i browser.

| Suite | Esito dei casi falliti |
| --- | --- |
| Wizard | L'asserzione sulle aree di scorrimento separate fallisce su Chromium e WebKit. Riprodotta sulla baseline. |
| Aggiornamento PWA | Il test scade in attesa di «Preferenze ripristinate.» su entrambi i browser. Riprodotto sulla baseline. |
| Sessioni | Cinque scenari per browser scadono durante personalizzazione builtin, modifica, duplicazione, ripristino del database e ripresa della sessione. Lo script dei test e la build servita coincidono con quelli della baseline. |

## Passaggio alla fase 3

La fase 2 è stata approvata con la politica uniforme di carry-over. La [fase 3](multi-type-exercises-phase-3.md) implementa Dexie v2, il catalogo v4 e ZIP v7 compatibile con v5 e v6. Prima delle fasi UI verranno presentate le proposte per catalogo, configurazione, esecuzione e storico.
