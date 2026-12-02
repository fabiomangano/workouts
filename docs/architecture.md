# Workouts — Architettura e implementazione

Workouts è un diario personale di allenamento progettato per l’uso su iPhone come PWA installata. Il catalogo, le schede, le sessioni, lo storico e le foto risiedono sul dispositivo. L’applicazione è una SPA statica. Dopo il primo avvio e il popolamento della cache, le operazioni locali sono disponibili offline. Il backup ZIP permette di trasferire i dati fra installazioni.

## Indice

| Capitolo | Argomenti |
| --- | --- |
| [01 · Runtime e distribuzione](#01--runtime-e-distribuzione) | React, TypeScript, Vite, bootstrap e hosting |
| [02 · Architettura e dominio](#02--architettura-e-dominio) | Confini dei moduli, unioni discriminate, serie e lateralità |
| [03 · Dati e migrazioni](#03--dati-e-migrazioni) | IndexedDB, chiavi, indici, catalogo e immagini |
| [04 · Transazioni e concorrenza](#04--transazioni-e-concorrenza) | Scritture atomiche, rollback e revisioni |
| [05 · Schede, calendario e sessioni](#05--schede-calendario-e-sessioni) | Wizard, attivazione, snapshot, progressione e storico |
| [06 · Timer e sospensione](#06--timer-e-sospensione) | Scadenza assoluta, conferme e ripresa |
| [07 · PWA e navigazione](#07--pwa-e-navigazione) | Interfaccia mobile, offline e aggiornamenti |
| [08 · Backup e trasferimento](#08--backup-e-trasferimento) | Contratto ZIP, validazione e sostituzione dei dati |
| [09 · Verifiche e rilascio](#09--verifiche-e-rilascio) | Test, compatibilità, rollback e compromessi |

## 01 · Runtime e distribuzione

```text
TypeScript e React → tsc -b → Vite → dist/ → hosting statico
Browser → index.html → bootstrap IndexedDB e catalogo → router → schermata
```

Node e npm sono strumenti di sviluppo e build. In produzione, il JavaScript gira nel browser. React 19 gestisce l’interfaccia, React Router 7 gli URL, Tailwind 4 gli stili e Lucide le icone. TypeScript 6 verifica i tipi prima della build di Vite 8. Dexie espone IndexedDB tramite API asincrone, Zod convalida i dati a runtime e JSZip gestisce il formato di trasferimento. Il lockfile fissa le versioni usate da `npm ci`. [Dipendenze e comandi](../package.json) · [Configurazione di build](../vite.config.ts)

`index.html` mostra subito il marchio di avvio. `main.tsx` monta React in `StrictMode`. `AppBootstrap` apre il database, applica le migrazioni del catalogo e attende il risultato prima di montare le route. In caso di successo il marchio resta visibile almeno 600 ms, con una dissolvenza di 150 ms disattivata quando l’utente preferisce movimento ridotto. Un errore viene mostrato appena rilevato e offre un nuovo tentativo. La Home è importata all’avvio. Le altre schermate vengono caricate su richiesta. [HTML iniziale](../index.html) · [Entry point](../src/main.tsx) · [Bootstrap](../src/AppBootstrap.tsx) · [Router](../src/App.tsx)

`npm run build` produce HTML, bundle JavaScript e CSS, asset statici, manifest e service worker in `dist/`. L’hosting serve `index.html` anche per le route aperte direttamente, come `/sessions/:sessionId/summary`. Per le navigazioni già controllate, Workbox usa lo stesso documento come fallback. Gli asset con hash identificano il contenuto della build. [Configurazione di build](../vite.config.ts) · [Pubblicazione](../README.md#pubblicazione-e-verifica-dellaggiornamento-pwa)

## 02 · Architettura e dominio

```text
Router e shell
  → pagine, componenti e hook
  → API applicative locali
  → Dexie → IndexedDB

Regole e schemi del dominio → condivisi da interfaccia, API e backup
```

| Area | Responsabilità |
| --- | --- |
| [`src/pages/`](../src/pages/) e [`src/components/`](../src/components/) | Composizione delle schermate, navigazione, input e feedback |
| [`src/features/`](../src/features/) | Flussi con stato proprio, come wizard, timer e aggiornamento della PWA |
| [`src/apis/`](../src/apis/) | Operazioni applicative, vincoli tra record e confini delle transazioni |
| [`src/domain/`](../src/domain/) e [`src/schemas/`](../src/schemas/) | Profili di esecuzione, regole delle serie, transizioni del timer, metriche e validazione |
| [`src/db/`](../src/db/) e [`src/data/`](../src/data/) | Entità persistite, indici, migrazioni e dati iniziali del catalogo |

### Tipologia, misurazione e lateralità

Il profilo combina tre dimensioni. La tipologia descrive la natura dell’esercizio (`strength`, `mobility`, `stretching`, `breathing`). La modalità di misurazione determina i campi disponibili (`reps_weight`, `reps`, `duration`, `duration_weight`). La lateralità può richiedere un’esecuzione unica oppure, per un esercizio unilaterale, solo il lato sinistro, solo il destro o entrambi. Le unioni discriminate di TypeScript legano ogni modalità ai suoi campi. Zod verifica gli stessi vincoli per i dati letti da un backup o scritti attraverso le API che usano questi schemi. [Profili e schemi](../src/domain/exercises.ts) · [Schema di sessione](../src/schemas/session.ts)

| Livello | Dato |
| --- | --- |
| Catalogo | Profilo suggerito per configurare l’esercizio |
| Configurazione | Modalità, lati, recupero e target programmati con ID di serie stabili |
| Sessione | Copia della programmazione, target scelto per lato e risultato in bozza o confermato |

Il carico si misura in chilogrammi. `null` indica un carico non specificato e `0` rappresenta un valore esplicito. Target a tempo e recuperi sono espressi in secondi. Timer e durate effettive sono espressi in millisecondi. Nello storico migrato `legacy_unknown` rappresenta un target assente. Una serie logica è completa quando tutti i lati richiesti sono confermati. [Regole delle serie](../src/domain/exercise-series.ts) · [Normalizzazione dei record legacy](../src/db/legacy-records.ts)

```typescript
const target = { mode: "duration", durationSeconds: 30 } satisfies SetTarget;
const actual = { mode: "duration", durationMs: 27_400 } satisfies ActualPerformance<"duration">;
```

## 03 · Dati e migrazioni

### Schema IndexedDB

Il database si chiama `Workouts`. `createDatabase(name)` usa lo stesso schema per le istanze isolate dei test. Tutti gli store hanno chiave primaria `id`. Gli indici composti consentono di leggere per genitore e ordine. L’indice multi-entry `weekdays` dà un’entrata per ciascun giorno dell’array. Le relazioni sono riferimenti per ID e le API applicano i vincoli quando modificano più store. [Schema Dexie](../src/db/database.ts) · [Entità persistite](../src/db/entities.ts)

| Store | Contenuto | Indici oltre a `id` |
| --- | --- | --- |
| `workoutPlans` | Schede, obiettivo, attività, durata e data di inizio | `createdAt` |
| `workouts` | Allenamenti di una scheda, ordine e giorni programmati | `planId`, `[planId+order]`, `*weekdays` |
| `exercises` | Catalogo integrato e personale, profili, media e override | `name`, `muscleGroup`, `equipment`, `imageId`, `type` |
| `exerciseConfigurations` | Esercizi programmati, serie, note e recuperi di un allenamento | `workoutId`, `exerciseId`, `[workoutId+order]` |
| `workoutSessions` | Ciclo di vita, data assegnata, ultimo esercizio e timer | `workoutId`, `status`, `startedAt`, `scheduledDate` |
| `sessionExercises` | Snapshot degli esercizi, serie e risultati per lato | `sessionId`, `[sessionId+order]` |
| `appSettings` | Record `app` con preferenze e versione del catalogo | |
| `exerciseImages` | Byte e MIME type delle foto locali | |

### Versioni indipendenti

| Livello | Versione | Effetto |
| --- | --- | --- |
| Applicazione | 1.0.0 | Versione di `package.json` inserita nella build |
| Schema Dexie | 2 | Riusa store, chiavi e indici di v1 e normalizza i record legacy in transazione |
| Catalogo integrato | 5 | Aggiorna i 99 ID originali e aggiunge 121 esercizi, per 220 su una nuova installazione |
| Backup | ZIP v7 | Formato scritto dalla build corrente e lettura dei formati v5, v6 e v7 |

Il bootstrap apre IndexedDB e poi applica le migrazioni del catalogo in ordine. Ogni passo aggiorna le voci e `appSettings.builtinCatalogVersion` nella stessa transazione. Una seconda apertura salta i passi già applicati. La v5 conserva le personalizzazioni dei builtin, le foto, gli URL video e lo stato di archiviazione. La vista del catalogo risolve gli override sopra i valori di base. Gli esercizi archiviati escono dalle nuove selezioni e restano accessibili dalle schede che li referenziano. [Migrazioni](../src/db/catalog-migrations.ts) · [Versioni del catalogo](../src/data/exercises/index.ts) · [Risoluzione degli override](../src/db/exercise-resolution.ts) · [Collaudo v5](builtin-exercise-catalog-phase-3.md)

### Foto locali e video esterni

Le foto selezionate passano da canvas. L’ottimizzatore conserva le proporzioni, limita il lato maggiore a 512 px e cerca un WebP di massimo 200 KiB. Il database conserva la foto come `Uint8Array`. L’hook di visualizzazione costruisce un URL oggetto e lo revoca al cambio di foto o allo smontaggio. I video sono URL esterni. YouTube, TikTok e le miniature YouTube richiedono rete. [Ottimizzatore](../src/utils/image.ts) · [Lettura della foto](../src/hooks/useExerciseImage.ts) · [Media](../src/components/shared/ExerciseMedia.tsx)

## 04 · Transazioni e concorrenza

Una transazione comprende la lettura dello stato, i controlli che dipendono da quello stato e le scritture correlate. Quando un’operazione fallisce prima del commit, IndexedDB annulla le modifiche della transazione. Questo consente, per esempio, di salvare una scheda con tutti i suoi allenamenti oppure di ripristinare insieme lo storico, le preferenze e il catalogo. I test di rollback esercitano l’annullamento delle scritture. La conservazione nel tempo dipende dallo storage del browser, che l’utente può cancellare. Il backup è la copia trasferibile al di fuori di quello storage. [Salvataggio scheda](../src/apis/workout-plan.ts) · [Test di migrazione](../src/db/__tests__/persistence-v2.test.ts) · [Test di backup](../src/apis/__tests__/backup.test.ts)

### Operazioni da finestre concorrenti

| Operazione | Controllo nella stessa transazione |
| --- | --- |
| Attivare una scheda | Verifica giorni ed esercizi, disattiva le schede attive precedenti e attiva quella scelta |
| Avviare una sessione | Verifica che il database non abbia già una sessione in corso e salva sessione e snapshot |
| Modificare il timer | Confronta la revisione attesa con quella corrente e persiste solo la transizione valida |
| Confermare una serie a tempo | Registra la prestazione e avvia l’eventuale recupero nella stessa operazione |
| Ripristinare un backup | Sostituisce tutti gli store e applica le migrazioni di catalogo richieste |

Le transazioni di scrittura su store sovrapposti serializzano le operazioni. Se due finestre provano ad avviare una sessione, la seconda verifica lo stato dopo la prima scrittura. Il controllo della revisione aggiunge una garanzia per il timer. Un’azione partita da una schermata obsoleta può ricevere un conflitto anche quando la sua scrittura sarebbe tecnicamente possibile. [API schede](../src/apis/workout-plan.ts) · [API sessioni](../src/apis/workout-session.ts) · [Test del motore](../src/features/session-timer/engine.test.ts)

## 05 · Schede, calendario e sessioni

### Dalla bozza al calendario

```text
Dettagli scheda → Allenamento → Selezione esercizi → Configurazione → Riepilogo
                                                                        ↓
                                                              Salvataggio atomico
                                                                        ↓
                                                              Attivazione facoltativa
```

Il wizard conserva la bozza nello stato React fino a **Salva scheda**. Il router intercetta l’uscita da una bozza modificata. Un refresh o la chiusura dell’app la scarta. `createWithWorkouts` valida l’insieme e salva la scheda inattiva. Per attivarla serve almeno un allenamento programmato, ogni giorno può appartenere a un solo allenamento della scheda e ciascun allenamento programmato deve contenere almeno un esercizio. [Wizard](../src/features/workout-plan-wizard/WorkoutPlanWizard.tsx) · [API schede](../src/apis/workout-plan.ts)

Il calendario usa giorni da 1 (lunedì) a 7 (domenica) e date locali nel formato `YYYY-MM-DD`. La prima sessione completata salva come `startDate` il giorno locale del suo avvio. Per una scheda di otto settimane, il giorno che cade esattamente otto settimane dopo `startDate` è fuori dalla finestra. Per recuperare o anticipare un allenamento si sceglie una ricorrenza libera della settimana di esecuzione. Una sessione libera parte senza data assegnata. I timestamp degli eventi sono stringhe ISO. [Calendario e sessioni](../src/apis/workout-session.ts) · [Vista di avvio](../src/pages/Sessions/StartWorkout.tsx)

### Snapshot e progressione

All’avvio la sessione copia il nome dell’allenamento e crea uno snapshot per esercizio con ordine, profilo, serie programmate e note. Per ogni lato lo snapshot registra il target scelto e, quando confermato, il risultato effettivo. Il target iniziale può riprendere la sessione completata più recente dello stesso allenamento quando configurazione, esercizio, serie, profilo, lato e target programmato sono compatibili. Per le ripetizioni si usano le prestazioni precedenti confermate. Nelle serie a tempo la durata misurata resta nello storico e per il nuovo target si può riusare la durata precedentemente scelta. La modalità durata e carico può anche riprendere il carico effettivo confermato. [Creazione dello snapshot](../src/apis/session-snapshot.ts) · [Test dei profili](../src/apis/__tests__/exercise-profiles.test.ts)

Una sessione in corso è riprendibile dalla Home e riapre l’ultimo esercizio visitato, se ancora presente. Può concludersi anche con un progresso parziale. Lo storico calcola il progresso dagli snapshot. Il volume somma `ripetizioni × kg` per le esecuzioni `reps_weight` confermate con carico noto. Il tempo effettivo somma le durate confermate. Rimuovere una scheda scollega le sessioni precedenti dagli allenamenti eliminati e ne conserva lo storico. Se c’è una sessione in corso per la scheda, la rimozione viene bloccata. [Vista sessione](../src/pages/WorkoutSession/WorkoutSession.tsx) · [Metriche](../src/domain/session-metrics.ts) · [API schede](../src/apis/workout-plan.ts) · [Storico](../src/pages/Sessions/Sessions.tsx)

## 06 · Timer e sospensione

Ogni sessione possiede al massimo un timer. Un timer di esecuzione è associato a esercizio, serie e lato. Un timer di recupero è associato alla serie logica completata. Il modulo di dominio calcola le transizioni a partire dallo stato, dal comando e dall’ora ricevuta. Il motore fornisce l’ora e chiama le API. Lo store condiviso osserva IndexedDB e aggiorna le viste sottoscritte. [Transizioni](../src/domain/session-timer.ts) · [Motore](../src/features/session-timer/engine.ts) · [Store](../src/features/session-timer/store.ts)

| Stato | Valore persistito | Comportamento al rientro |
| --- | --- | --- |
| In esecuzione | Scadenza assoluta `endsAt` | Ricostruisce il residuo da `endsAt − Date.now()` entro la durata disponibile |
| In pausa | Residuo `remainingMs` | Riparte dal residuo salvato quando l’utente riprende |
| Terminato | Stato finale ed eventuale motivo | La prestazione a tempo misurata attende conferma |
| Inattivo | Ultima revisione, se presente | Una nuova partenza usa una revisione successiva |

I tick aggiornano la vista. Le scritture avvengono sulle transizioni, compresa la riconciliazione di una scadenza. `visibilitychange` e `pageshow` permettono di ricalcolare il residuo dopo una sospensione. Se l’orologio di sistema cambia, il timer attivo può anticipare o posticipare la scadenza entro i limiti della durata disponibile. La pausa conserva il proprio residuo. Suoni, vibrazioni e avvisi a PWA sospesa sono fuori dal contratto. [Contratto del timer](multi-type-exercises-phase-7.md) · [Prova di ripresa dopo reload](../tests/session-timer.browser.mjs)

## 07 · PWA e navigazione

### Shell e installazione

| Accesso | Percorso |
| --- | --- |
| Allenamento previsto, ripresa e stato della giornata | `/` |
| Storico, calendario, sessione e risultati | `/sessions`, `/sessions/:sessionId`, `/sessions/:sessionId/summary` |
| Avvio manuale | `/workouts/start` |
| Catalogo e dettaglio | `/exercises`, `/exercise/:id` |
| Schede, wizard e allenamenti | `/workout-plans`, `/workout-plans/new`, `/workout-plans/:planId/workouts/:workoutId` |
| Preferenze e backup | `/settings`, `/settings/backup` |

La shell imposta titolo, destinazione di ritorno e modalità della schermata. In standalone presenta la navigazione inferiore. Nel browser usa il menu dell’header. I flussi di compilazione e sessione riducono la navigazione disponibile e il wizard usa un layout dedicato. Manifest, `viewport-fit=cover`, viewport dinamico e safe area adattano contenuto e controlli alla PWA su iPhone. `theme.css` definisce i token usati da componenti e pagine. [Route](../src/App.tsx) · [Shell](../src/components/layout/AppShell.tsx) · [Token](../src/styles/theme.css) · [Manifest](../vite.config.ts)

### Cache, dati e aggiornamenti

Workbox mette in precache HTML, script, fogli di stile, icone e immagini locali, inclusi gli sfondi della Home. La cache serve il codice e gli asset. IndexedDB conserva i dati utente. Entrambi sono associati all’origine del sito, quindi un cambio di protocollo, host o porta richiede di trasferire i dati alla nuova installazione tramite ZIP. Dopo il primo caricamento online, il percorso offline richiede che il browser abbia installato il worker e completato il precache. [Configurazione Workbox](../vite.config.ts) · [Prova di riapertura offline](../tests/pwa-update.browser.mjs)

```text
Nuova build → installazione del worker → worker in attesa
   → conferma utente → verifica finestre e attività → attivazione → ricarica
```

Il service worker in attesa verifica se ci sono altre finestre nello stesso scope. Il prompt appare sulle schermate idonee quando non sono in corso una sessione o un’operazione di backup. L’utente può rinviare e riaprire il prompt dalle Impostazioni. Le verifiche automatiche al ritorno in primo piano e online sono limitate a una al minuto. Prima di ricaricare, l’app controlla di nuovo che l’attività corrente lo consenta. Il browser può attivare il worker in attesa quando si chiude l’ultimo client. Il bootstrap successivo legge i dati rimasti in IndexedDB. [Coordinamento dalla pagina](../src/features/pwa/update-service.ts) · [Condizioni del prompt](../src/features/pwa/PwaUpdateLayout.tsx) · [Controllo delle finestre](../public/update-coordination.js)

## 08 · Backup e trasferimento

```text
backup.zip
├── manifest.json   tipo, versione del formato, data di esportazione
├── data.json       record e metadati delle immagini
└── images/<id>     byte delle foto locali
```

L’export legge gli otto store in una transazione di sola lettura. Poi convalida lo snapshot e produce in memoria un `Blob` ZIP compresso. I video rimangono riferimenti URL. L’operazione di ripristino, accessibile in **Impostazioni → Dati e backup**, chiede conferma per la sostituzione dell’archivio. [API backup](../src/apis/backup.ts) · [Schermata del backup](../src/pages/Settings/BackupSettings.tsx)

1. Legge il manifest e seleziona lo schema del formato. Accetta ZIP v5–v7 e normalizza i record legacy di v5 e v6.
2. Controlla lo schema corrente, le voci ZIP, gli ID duplicati, i riferimenti operativi e i timer. I riferimenti storici a esercizi o allenamenti rimossi sono ammessi.
3. Verifica che il catalogo dell’archivio sia compatibile con la build. Legge le foto e verifica le firme binarie rispetto ai MIME type dichiarati.
4. Sostituisce gli store e applica le migrazioni di catalogo mancanti in un’unica transazione. Una scrittura o migrazione fallita annulla la sostituzione.
5. A ripristino completato, chiede di ricaricare l’app per rileggere i dati nelle schermate.

Il lettore impone 50 MiB per lo ZIP caricato, 100 MiB complessivi estratti e 10 MiB per ciascuna voce JSON o immagine letta. La decompressione a blocchi consente di interrompere una voce sovradimensionata prima di accumularla interamente. I record validi e le immagini restano comunque in memoria prima del commit. [Limiti e lettore ZIP](../src/utils/backup.ts) · [Schemi del backup](../src/schemas/backup.ts)

## 09 · Verifiche e rilascio

### Strategia di test

| Comando | Copertura |
| --- | --- |
| `npm run build` | Controllo dei tipi, bundle di produzione, manifest e service worker |
| `npm run lint` | Regole JavaScript, TypeScript e React |
| `npm test` | Vitest su Chromium e WebKit reali in modalità headless. Dominio, integrazione IndexedDB, migrazioni, rollback e backup |
| `node --test --test-concurrency=1 tests/*.browser.mjs` | Flussi browser dopo la build, inclusi catalogo, wizard, sessioni, storico e aggiornamento PWA |

| Baseline documentata | Vitest su Chromium e WebKit | Scenari funzionali su Chromium e WebKit |
| --- | --- | --- |
| Fine del refactoring multitype, catalogo v4 | 157 casi, 314 esecuzioni superate | 29 scenari per browser, 58 esecuzioni superate |
| Integrazione catalogo v5 | 160 casi, 320 esecuzioni superate | 29 scenari per browser, 58 esecuzioni superate |

Le suite Node riportano anche il test padre dell’aggiornamento PWA. La prova di aggiornamento serve due build di produzione sullo stesso origin e verifica rinvio, blocco con altre finestre, ricarica e riapertura offline. La build v5 documentata misura circa 579 kB di JavaScript minificato per il chunk `index` (153 kB gzip) e 2.117 KiB di precache totale. Il collaudo di safe area, tastiera, VoiceOver e sospensione richiede un iPhone fisico e resta aperto nei report. [Report multitype](multi-type-exercises-phase-10.md#risultati-e-confronto-con-la-baseline) · [Report v5](builtin-exercise-catalog-phase-3.md#verifiche) · [Checklist iPhone](multi-type-exercises-iphone-checklist.md)

### Rilascio e rollback

L’artefatto da pubblicare è `dist/`. Una transizione fra due build mantiene origine, scope e URL di `sw.js`. HTML e script del service worker devono poter essere rivalidati. Gli asset con hash precedenti restano disponibili durante la transizione. In staging si verifica l’aggiornamento e il riavvio offline prima di promuovere la build. [Procedura di pubblicazione](../README.md#pubblicazione-e-verifica-dellaggiornamento-pwa)

Il rollback del codice lascia IndexedDB alla versione già migrata. Dopo l’aggiornamento a catalogo v5, una build ferma alla v4 rifiuta il database aggiornato e gli ZIP che dichiarano il catalogo v5. Per tornare alla v4 serve un’istanza isolata con un backup compatibile pre-aggiornamento. Per conservare le attività registrate dopo l’aggiornamento sul profilo corrente serve una build compatibile con Dexie v2, catalogo v5 e ZIP v7. [Rollback del catalogo](builtin-exercise-catalog-phase-3.md#rollback) · [Prova di rollback fra schemi](multi-type-exercises-phase-10.md#rilascio-e-rollback)

### Scelte e compromessi

| Scelta | Vantaggio e limite |
| --- | --- |
| SPA statica con IndexedDB | Operazioni locali senza infrastruttura applicativa. Dati legati all’origine e al profilo del browser. |
| Snapshot di sessione | Storico leggibile dopo modifiche o rimozioni. Alcuni dati di catalogo e configurazione vengono replicati. |
| Transazioni Dexie e revisioni | Coerenza delle operazioni che toccano più record e gestione delle azioni concorrenti sul timer. Le regole devono essere applicate dalle API. |
| Timer a scadenza assoluta | Ricostruzione dopo sospensione o reload. Il conto alla rovescia attivo dipende dall’orologio del dispositivo. |
| Aggiornamento PWA con conferma | L’utente sceglie quando attivare una build. L’aggiornamento assistito attende la fine delle attività protette e la chiusura delle altre finestre. |
| Archivio ZIP a sostituzione integrale | Trasferisce uno snapshot coerente, comprese le foto. Richiede memoria per la validazione e sostituisce i dati dell’installazione di destinazione. |
