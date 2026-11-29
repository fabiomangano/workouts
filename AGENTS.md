# Workouts

Workouts è un diario personale di allenamento. La SPA gestisce catalogo esercizi, schede, allenamenti programmati, sessioni e storico. Questa guida descrive il codice nella working tree, comprese le modifiche già presenti al momento dell'analisi. Le indicazioni sull'ultimo commit sono esplicitate dove servono a spiegare una regressione.

## Stack e organizzazione

### Regole operative per gli agenti

- Progettare mobile-first e considerare iPhone in modalità PWA standalone per layout, navigazione e interazioni. Ridurre i passaggi richiesti all'utente e mantenere conferme mirate per azioni distruttive, come la sostituzione dei dati durante un ripristino.
- Trattare il funzionamento completamente offline come requisito di progetto. Ogni nuova funzione deve poter usare dati e risorse locali. Non introdurre backend, sincronizzazione o servizi remoti. Le lacune offline già presenti sono elencate nella sezione PWA.
- Preferire soluzioni semplici e manutenibili. Riutilizzare componenti condivisi, API locali e design token esistenti. Introdurre astrazioni solo quando risolvono un'esigenza concreta del task.
- Limitare le modifiche al task richiesto e preservare il lavoro già presente nella working tree. Non introdurre dipendenze senza approvazione e non effettuare commit automaticamente.
- Al termine di ogni implementazione, eseguire build, lint e test disponibili. Riepilogare i file modificati, gli esiti dei controlli e gli eventuali impedimenti, distinguendo i problemi preesistenti dalle regressioni.

### Stack e responsabilità

- React 19, TypeScript 6 e Vite 8, con moduli ESM e gestione delle dipendenze tramite npm e `package-lock.json`. React Router DOM 7 gestisce le rotte.
- Tailwind CSS 4 tramite il plugin Vite. Lucide React fornisce icone. Il manifest delle dipendenze include anche primitive Radix UI, Motion, Recharts, `clsx` e `tailwind-merge`.
- IndexedDB tramite Dexie 4, con `dexie-react-hooks` per le query reattive. UUID v4 per gli ID generati dalle API, Zod per la validazione dei backup e JSZip per gli archivi.
- `src/main.tsx` avvia l'inizializzazione del DB e monta React in `StrictMode`. `src/App.tsx` definisce le rotte.
- `src/pages/` raggruppa le viste per funzionalità, di norma con un componente TSX e un `index.tsx` che lo riesporta. `src/components/layout/` contiene shell, header e navigazione. `src/components/shared/` raccoglie soprattutto componenti per foto e video degli esercizi.
- `src/apis/` contiene le operazioni applicative locali e le transazioni. `src/domain/` contiene i contratti multitype, le regole delle serie, il progresso e le transizioni del timer. `src/db/` contiene tipi persistiti, schema e inizializzazione. `src/data/` contiene il catalogo incorporato e `src/constants/` le etichette del dominio esercizi.
- `src/hooks/` contiene logica React riutilizzabile. `src/utils/` contiene helper per immagini, video, download e backup. `src/schemas/` contiene gli schemi Zod del backup. Gli asset statici sono in `public/`, gli stili di base in `src/styles/` e la configurazione di build, PWA e test in `vite.config.ts`.

## Modello dati e persistenza

`src/db/database.ts` espone `createDatabase(name)` e il singleton `db` con nome `Workouts`. Dexie v2 normalizza i record v1 in un'unica transazione. Le due versioni condividono store, chiavi e indici. Tutte le tabelle usano `id` come chiave primaria.

| Tabella | Contenuto e relazioni | Indici oltre a `id` |
| --- | --- | --- |
| `workoutPlans` | Scheda con nome, obiettivo informativo facoltativo, flag di attività, durata in settimane facoltativa a livello di valore (`number \| null`) e `startDate` opzionale. | `createdAt` |
| `workouts` | Allenamento di una scheda tramite `planId`, con ordine e giorni da 1 (lunedì) a 7 (domenica). | `planId`, `[planId+order]`, `*weekdays` (multi-entry) |
| `exercises` | Catalogo `builtin` o `custom`, con tipo `strength`, `mobility`, `stretching` o `breathing`, default di tracking e lateralità, muscoli, attrezzatura, media e override builtin. | `name`, `muscleGroup`, `equipment`, `imageId`, `type` |
| `exerciseConfigurations` | Associazione tra allenamento ed esercizio, con ordine, profilo di misurazione, lati richiesti, recupero, note e serie pianificate con ID stabili. | `workoutId`, `exerciseId`, `[workoutId+order]` |
| `workoutSessions` | Sessione con stato `in_progress`, `completed` o `cancelled`, nome salvato, data programmata opzionale, ultimo esercizio visitato e timer con revisione. `workoutId` è opzionale per conservare lo storico. | `workoutId`, `status`, `startedAt`, `scheduledDate` |
| `sessionExercises` | Snapshot dell'esercizio, programmazione, target scelti e risultati effettivi confermati per lato. Il modello rappresenta i target legacy indisponibili con `legacy_unknown`. | `sessionId`, `[sessionId+order]` |
| `appSettings` | Record singleton `app` con valori predefiniti, incrementi e versione del catalogo. | |
| `exerciseImages` | Immagini locali come `Uint8Array` e MIME type, collegate agli esercizi tramite `imageId`. | |

- Le API gestiscono le relazioni con ID e applicano le regole di dominio. L'attivazione di una scheda disattiva le altre nella stessa transazione, richiede almeno un allenamento programmato, impedisce sovrapposizioni dei giorni e richiede esercizi per ciascun allenamento programmato. La rimozione di una scheda elimina allenamenti e configurazioni, scollega le sessioni storiche e si ferma se trova una sessione in corso.
- Le serie usano chilogrammi, secondi per target e recuperi e millisecondi per durate effettive e timer. `null` indica un carico non specificato. Una serie logica è completa quando sono confermati tutti i lati richiesti. I timestamp delle entità sono stringhe ISO e `scheduledDate` usa `YYYY-MM-DD`.
- `initializeDatabase` apre il DB e delega a `src/db/catalog-migrations.ts`. Il catalogo ufficiale parte dalla v1 con 99 esercizi e la v4 introduce i default multitype. Le migrazioni incrementali aggiornano dati e versione nella stessa transazione. Il bootstrap attende il completamento prima di montare il router. La personalizzazione dei builtin usa override separati dai valori originali. I builtin si possono duplicare come custom e gli archiviati restano disponibili tramite i riferimenti esistenti.
- `src/features/session-timer/` collega il motore deterministico alle API e fornisce una sottoscrizione per sessione. L'ora di scadenza assoluta permette di ricostruire il residuo dopo sospensione. Le transizioni persistono tramite revisione e la scadenza lascia la prestazione in attesa di conferma.

## Convenzioni di sviluppo

- Seguire i confini già presenti. Le pagine orchestrano viste e interazioni, le API applicano le regole di dominio e le transazioni, i tipi delle entità sono in `src/db/entities.ts`. Usare le transazioni Dexie quando più scritture formano una singola operazione.
- Usare import relativi e `import type` per i tipi. Componenti e pagine usano PascalCase, gli hook il prefisso `use` e i moduli API nomi di dominio in kebab-case. I componenti pagina sono per lo più export nominati. `useExercises` è definito nel file `useEsercises.ts`.
- `tsconfig.app.json` usa target ES2023, JSX automatico, risoluzione `bundler` e `verbatimModuleSyntax`. ESLint applica le configurazioni raccomandate JavaScript, TypeScript, React Hooks e React Refresh. Rispettare le dipendenze degli hook e derivare dal render i valori calcolabili da props e stato.
- Le pagine usano stato e hook React. Il catalogo usa `useLiveQuery` tramite `useExercises`, mentre altre viste caricano i dati in modo asincrono attraverso le API e tengono in stato caricamento, dati ed errori.
- Mantenere le etichette dell'interfaccia in italiano e riusare i token semantici. Per le immagini locali, seguire il flusso di ottimizzazione via canvas, persistenza in byte e rilascio degli URL oggetto al cleanup.
- Quando cambia un'entità persistita, verificare insieme indici Dexie, lettura dei record già presenti, API che la consumano, validazione ZIP e fixture. I test usano database isolati creati con `createDatabase`.

## Errori, caricamento e feedback

- Distinguere caricamento, risultati vuoti, record mancanti, errori e salvataggi in corso. `Home` e `WorkoutSession` gestiscono gli errori nelle operazioni asincrone e mostrano un messaggio italiano di ripiego se l'eccezione non è un `Error`.
- Per i caricamenti avviati da effetti, seguire il cleanup già usato nelle pagine per ignorare risultati arrivati dopo lo smontaggio o un cambio di parametri. `Settings` usa `busy` per evitare azioni sovrapposte e lo azzera in `finally`. Rende gli errori con `role="alert"` e gli esiti positivi con `role="status"`.
- Il fallback di `Suspense` indica l'attesa del modulo della pagina. Gestire nella vista il caricamento dei dati e le operazioni utente. Nel catalogo, `useExercises` considera il risultato `undefined` come caricamento.

## Design system

`src/index.css` importa Tailwind e `theme.css`, `globals.css`, `effects.css`. I token sono definiti in `src/styles/theme.css` tramite `@theme` e alimentano utility come `bg-app-bg`, `text-text-secondary` e `rounded-control`.

Usare `src/styles/theme.css` per palette, tipografia e raggi e la scala di spaziatura Tailwind già attiva in `vite.config.ts`. `src/styles/globals.css` definisce le utility trasversali. Per una schermata nuova partire dai margini, dalle aree interattive e dalle safe area di `AppShell` e `AppHeader`. Riutilizzare i componenti in `src/components/shared/`; i form e le viste delle schede condividono `WorkoutPlanFields`, `WorkoutPlanOverview` e le classi in `workout-plan-styles.ts`. Motivare eventuali deviazioni da queste convenzioni.

| Token | Valore |
| --- | --- |
| `app-bg`, `surface`, `surface-elevated` | `#090a09`, `#1b1d1b`, `#292c29` |
| `text-primary`, `text-secondary` | `#f5f5f5`, `#a3a6a3` |
| `primary`, `success`, `danger` | `#c6ff00`, `#42d89a`, `#ff555f` |
| `border-subtle` | `#343834` |
| raggi `card`, `control` | `1.25rem`, `0.875rem` |
| testo da `xs` a `4xl` | `0.75rem`, `0.875rem`, `1rem`, `1.25rem`, `1.5625rem`, `1.9375rem`, `2.4375rem`, `3.0625rem` |

La famiglia sans parte da Inter, con fallback di sistema e nessun caricamento esplicito di Inter nel progetto. Il layout è mobile-first e centrato con larghezza massima nella shell. Gli effetti condivisi includono `.surface-glass`, `.glow-primary` e `.bottom-navigation`.

Riusare `AppHeader`, `AppLogo` e `Breadcrumbs` per gli elementi di layout. Per i media degli esercizi, partire da `ExerciseMedia`, `ExerciseVideoPreview`, `ExerciseVideoOverlay`, `ExerciseVideoPlayer` e `PhotoCredit`. Le viste compongono card e controlli con utility Tailwind e token semantici.

## Navigazione

- `createBrowserRouter` e `RouterProvider` montano le pagine ordinarie in lazy loading sotto `AppShell` via `Outlet`. `Suspense` usa uno sfondo a schermo intero. Le sezioni principali sono `/`, `/sessions`, `/exercises`, `/workout-plans` e `/settings`.
- Il dettaglio del catalogo usa `/exercise/:id`, mentre creazione e modifica usano `/exercises/new` e `/exercises/:id/edit`. Allenamenti e configurazioni usano URL sotto `/workout-plans/:planId/workouts`. Sessione e riepilogo usano `/sessions/:sessionId` e `/sessions/:sessionId/summary`.
- La shell definisce titolo, destinazione del ritorno e modalità `flow`. I flussi nascondono la navigazione principale. Per chiudere un form, la shell usa `location.state.returnTo` quando è un percorso interno accettato, con ripiego sulla destinazione configurata. Le sessioni usano il proprio ritorno esplicito.
- In modalità standalone, `BottomNav` mostra Home, Sessioni, Esercizi, Schede e il pulsante centrale per creare una scheda o un esercizio. Nel browser, l'header apre il drawer `BrowserNav`, che include anche Impostazioni e gestisce focus, Escape e blocco dello scroll. Se si aggiunge una rotta, verificare anche i metadati della shell e i relativi link.
- Con la cronologia browser, l'hosting deve servire `index.html` per gli URL dell'app aperti direttamente. Workbox fornisce il fallback per le navigazioni già sotto il controllo del service worker. Una rotta catch-all restituisce una vista vuota.

## Wizard di creazione scheda

- `/workout-plans/new` monta la feature in `src/features/workout-plan-wizard/` fuori da `AppShell`. Riusa `AppHeader`, con layout autonomo, footer persistente, viewport dinamico e safe area. I cinque step condividono una bozza React locale. La freccia cambia step, mentre X e Indietro del browser possono uscire dal wizard. `useBlocker` protegge la bozza nelle navigazioni gestite dal router. Un refresh o la chiusura dell’app perde la bozza.
- I form del wizard leggono il catalogo e le impostazioni locali. Gli ID temporanei, l’ordine, le serie e gli altri valori restano in memoria fino a **Salva scheda**. L’abbandono scarta la bozza.
- `workoutPlanApi.createWithWorkouts` valida l’aggregato e usa una transazione su schede, allenamenti, configurazioni e catalogo. Salva la scheda inattiva e senza `startDate`. Il riepilogo offre l’attivazione tramite `workoutPlanApi.activate` come operazione separata. Dopo la scelta di attivare o rimandare, il riepilogo resta visibile in sola lettura e offre «Torna alla Home».
- La prima sessione completata valorizza `startDate` con la data locale del suo inizio, nella stessa transazione del completamento. Attivare e disattivare conserva il valore. La finestra di calendario usa `durationWeeks` e termina prima del giorno corrispondente dopo il numero di settimane impostato. Il record non contiene una data di fine.

## Backup e ripristino

- `BackupSettings` gestisce il download ZIP e la selezione del file da ripristinare nella rotta `/settings/backup`. Dopo un ripristino riuscito chiede di ricaricare l'app per aggiornare le altre schermate. Le preferenze salvate vengono rilette tornando a Impostazioni.
- `src/apis/backup.ts` espone `createBackupApi(database)` e `backupApi`. `exportAll` legge le tabelle in una transazione e genera uno ZIP v7 con `manifest.json`, `data.json` e immagini in `images/<id>`. `restoreAll` legge ZIP v5, v6 e v7 e valida record, riferimenti, timer e immagini prima di sostituire le tabelle e applicare le migrazioni mancanti nella stessa transazione. Le build precedenti al refactoring con supporto fino a ZIP v6 rifiutano v7.
- Gli schemi Zod verificano manifest e dati. Gli helper in `src/utils/backup.ts` applicano limiti di dimensione, controlli sui nomi e sulle voci ZIP e validazione dei contenuti delle immagini. Tenere allineati entità, schema ZIP, fixture e compatibilità del formato quando si interviene su dati persistiti.

## PWA, offline e iOS

- `vite-plugin-pwa` genera manifest e service worker in build, con registrazione `prompt` da `src/features/pwa/`. L'aggiornamento richiede conferma, attende che le attività protette siano concluse e si blocca quando sono aperti altri client dello stesso scope. Il manifest usa `display: standalone`, `start_url: /`, `scope: /` e icone PNG da 192 e 512 px, con variante maskable.
- Workbox configura il precache per JS, CSS, HTML, SVG, PNG, WebP e ICO, con `navigateFallback: /index.html`. I dati utente e le immagini caricate restano in IndexedDB. Il catalogo incorporato arriva con il bundle. Le funzioni locali dipendono dalla disponibilità del DB e, per il caricamento offline dell'app, da un precache già popolato. Il codice non configura un backend, sincronizzazione o cache a runtime.
- I video YouTube e TikTok e le miniature YouTube richiedono rete. Gli sfondi locali della Home sono inclusi nel precache e richiesti dalla pagina quando servono.
- `index.html` imposta `viewport-fit=cover`, la modalità web app Apple, la status bar `black-translucent` e l'Apple touch icon. Il colore di fondo del documento è disponibile prima di React. Gli inset di safe area posizionano il contenuto interattivo e lo sfondo standalone resta indipendente dalla shell. `useStandalone` riconosce sia `navigator.standalone` sia `display-mode: standalone`. Il marchio statico inline appare subito. In caso di successo resta visibile per almeno 600 ms, mentre il bootstrap procede in parallelo. La dissolvenza dura 150 ms e viene saltata con movimento ridotto. Gli errori di inizializzazione sono mostrati subito. La Home fa parte del bundle iniziale, le altre pagine sono caricate in lazy loading.
- I test WebKit verificano operazioni sul DB e sul backup a livello browser. La configurazione non include controlli end-to-end per installazione, safe area o avvio offline su un dispositivo iOS.

## Comandi e verifiche

| Comando | Effetto |
| --- | --- |
| `npm ci` | Installa le dipendenze dal lockfile. |
| `npm run dev` | Avvia Vite in sviluppo. |
| `npm run build` | Esegue `tsc -b`, poi produce il bundle Vite e gli asset PWA in `dist/`. |
| `npm run preview` | Serve localmente la build prodotta. |
| `npm run lint` | Esegue ESLint per TypeScript e React, con `dist/` esclusa. |
| `npm run test:install-browsers` | Installa Chromium e WebKit per Playwright. |
| `npm test` | Esegue Vitest in modalità browser headless su Chromium e WebKit. |
| `npm run test:watch` | Avvia Vitest in modalità watch. |
| `npm run test:chromium` | Esegue Vitest limitando il browser a Chromium. |
| `node --test tests/workout-plan-wizard.browser.mjs` | Esegue il flusso del wizard e la navigazione del dettaglio su Chromium e WebKit. |

Vitest seleziona `src/**/*.test.ts`; le suite coprono IndexedDB, rollback, inizializzazione e backup. Le fixture e gli helper del DB sono sotto `src/db/__tests__/`, i test del backup sotto `src/apis/__tests__/`. Gli screenshot generati in `.vitest/attachments/` restano locali e sono ignorati da Git.

## Incongruenze rilevate

- **Versionamento.** App, schema Dexie, catalogo e backup hanno versioni indipendenti. Il README documenta la baseline, le release e la verifica della PWA su iPhone.
- **Avvio.** `AppBootstrap` attende IndexedDB e il catalogo prima di montare il router. In caso di errore mostra una schermata con un nuovo tentativo. La traccia temporanea dell’avvio si attiva con `?startupTrace=1` e si disattiva con `?startupTrace=0`. Su iPhone standalone, per la diagnostica viewport toccare cinque volte il numero della versione in Impostazioni → Informazioni.
- **Feedback incompleto.** `useExercises` espone `error` e `isLoadingMore`, ma restituisce sempre `null` e `false` per quei campi. Le sezioni della lista dedicate a questi stati non ricevono indicazioni dall'hook. In `Settings`, un errore nel caricamento iniziale può lasciare visibile anche il messaggio «Caricamento...».
- **Aspetto PWA.** `index.html` contiene due meta `theme-color` con valori diversi. Il manifest usa `#080909`, mentre il token `app-bg` usa `#090a09`.
- **Documentazione e confini.** `src/utils/index.ts` riesporta un helper da `src/db/__tests__/`.
