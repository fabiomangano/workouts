# Gym Tracker · Fase 5 del catalogo esercizi

## Lista e filtri

Il catalogo usa le quattro tipologie del dominio per la barra orizzontale e il pannello «Filtri». L'API applica insieme ricerca per nome o alias, tipologia, gruppo muscolare e attrezzatura. I chip hanno un'area interattiva di almeno 44 px e scorrono su una sola riga nei viewport stretti. Le card mantengono immagini, titoli, informazioni secondarie e navigazione. La tipologia compare nel sottotitolo di «Tutti» e il filtro selezionato comunica la categoria nelle viste filtrate.

`EmptyState` distingue catalogo vuoto, ricerca senza risultati e filtri senza corrispondenze. Da un catalogo vuoto si può aprire direttamente la creazione. Dalla ricerca si può cancellare il testo. Dai risultati filtrati si possono azzerare i criteri oppure rimuovere singolarmente i filtri secondari attivi.

## Creazione, modifica e dettaglio

Il form raggruppa i campi in «Informazioni generali», «Modalità di esecuzione» e «Descrizione e media». La tipologia usa i chip esistenti, in una griglia 2×2 sui viewport più stretti. La misurazione usa radio verticali con descrizione della voce selezionata. La lateralità usa tre segmenti con semantica radio. La scelta dei lati specifici appartiene alla configurazione dell'allenamento.

| Tipologia di un nuovo esercizio | Misurazione suggerita |
| --- | --- |
| Forza | Ripetizioni e carico |
| Mobilità | Ripetizioni |
| Stretching | Durata |
| Respirazione | Durata |

Il suggerimento segue la tipologia solo finché la persona deve ancora scegliere esplicitamente la misurazione. Anche cliccare il radio già selezionato fissa quella scelta. Modifica e duplicazione iniziano dai valori già salvati. Un cambio di tipologia in queste schermate conserva sia la misurazione sia la lateralità. La validazione e il salvataggio passano dalle API della fase 4.

Nel dettaglio, tipologia, misurazione e lateralità sono riunite in un elenco compatto di definizioni. Immagini, video, descrizione, tecnica, gruppi muscolari, attrezzatura e azioni conservano i propri componenti. Nei seed del catalogo v4 sono assenti esercizi builtin di respirazione. È possibile creare esercizi personalizzati, modificarli, cercarli e filtrarli per Respirazione.

## Builtin, override e allenamenti esistenti

La modifica di un builtin confronta il form con i valori effettivi e salva il cambiamento come override. «Ripristina dati originali» applica anche i default v4 alla bozza. Il ripristino a database avviene al salvataggio. L'editor segnala gli effetti del cambiamento quando l'esercizio è già configurato in un allenamento e viene modificata una delle proprietà del profilo. Il controllo usa l'indice `exerciseId`. Le verifiche confrontano configurazione, sessione attiva e sessione storica dopo salvataggio e ripristino.

## Componenti e file

| Area | Componenti e file |
| --- | --- |
| Lista e filtri | `Exercises.tsx`, `ExerciseCard.tsx`, `ExerciseFiltersSheet.tsx`, `ExerciseTypeIcon.tsx`. Riutilizzati `ExerciseSearchBar`, `ExerciseFilterChip`, `CatalogCard` ed `EmptyState`. |
| Form | `CreateEditExercise.tsx`, `ExerciseFormSheet.tsx` e il nuovo componente locale `ExerciseExecutionFields.tsx`. Riutilizzati `ExerciseChoices`, `ExerciseFormRow`, i fogli di selezione e media, gli editor a schermo intero e `ConfirmationSheet`. |
| Dettaglio | `Exercise.tsx` riusa `ExerciseMedia`, `ExerciseTechnique` e le azioni esistenti. |
| API e metadata | `src/apis/exercise.ts`, `src/hooks/useEsercises.ts`, `src/constants/exercise.ts`, `src/utils/format-exercise-sets.ts`. |
| Verifiche | `tests/exercise-catalog.browser.mjs`, `tests/workout-session.browser.mjs` per il riallineamento dei tre scenari del catalogo. |

## Screenshot mobile

- Catalogo 430 × 932 e filtro Respirazione 320 × 568. [Catalogo](screenshots/phase-5/catalogo-430x932.png) · [Filtro Respirazione](screenshots/phase-5/filtro-respirazione-320x568.png)
- Creazione, modifica dell'esecuzione e sezione media a 390 × 844. [Creazione](screenshots/phase-5/creazione-390x844.png) · [Modifica](screenshots/phase-5/modifica-esecuzione-390x844.png) · [Descrizione e media](screenshots/phase-5/descrizione-media-390x844.png)
- Dettaglio del builtin v4 a 390 × 844. [Dettaglio](screenshots/phase-5/dettaglio-390x844.png)

## Verifiche e baseline

I test mirati coprono le quattro tipologie, tutte le modalità e le lateralità, l'indipendenza del suggerimento, l'uso da tastiera, i filtri combinati, le tre viste vuote, la persistenza dopo reload, il ripristino dei builtin e la visualizzazione di un record realmente migrato da IndexedDB v1. Gli screenshot e i test browser usano viewport mobile emulati. L'esecuzione su un iPhone fisico resta da verificare.

| Controllo | Risultato |
| --- | --- |
| Build e type checking | Passati sulla build finale. |
| Vitest | 258 passati su Chromium e WebKit. |
| E2E del catalogo sulla build finale | 16 passati, tra cui sei casi nuovi. Le verifiche comprendono la simulazione della tastiera virtuale nell'editor fullscreen e il layout standalone su viewport mobili. |
| Suite E2E esistente | 24 passati e 9 fallimenti già tracciati, rispetto ai 15 della fase 4. Il run completo ha preceduto l'ultima rifinitura visiva, seguita dalla riesecuzione mirata del catalogo. |
| Lint globale | Due errori React Hooks preesistenti in `CreateEditWorkoutExercise.tsx` e `Workout.tsx`. |

La fase 5 riallinea i sei timeout relativi a personalizzazione builtin, editor di esercizi e duplicazione su Chromium e WebKit. Restano due fallimenti del wizard, tre voci della suite aggiornamento PWA, incluso il test padre, e quattro timeout già isolati nei flussi di ripristino del database e ripresa della sessione. Il riallineamento di questi ultimi quattro test è ancora da integrare prima della fase 8. [Baseline della fase 4](multi-type-exercises-phase-4.md#verifiche-e-limiti)

La fase 5 è stata approvata. [Configurazione degli allenamenti nella fase 6](multi-type-exercises-phase-6.md)
