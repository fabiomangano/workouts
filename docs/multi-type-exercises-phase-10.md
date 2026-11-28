# Workouts · Rapporto conclusivo multitype

## Sintesi e stato del rilascio

Build di produzione, type checking e lint superati. Su Chromium e WebKit sono passati 157 casi Vitest e 29 scenari browser per motore. Entrambi i motori hanno completato anche una prova separata con la build precedente, l'upgrade sullo stesso origin e il ripristino di un backup v6 su un origin v1 isolato.

I due timeout PWA erano dovuti a interazioni obsolete nel test. Le prove aggiornate arrivano all'attivazione, verificano la rimozione dell'asset precache obsoleto e la riapertura offline. La revisione ha inoltre allineato la validazione dei timer fra API di sessione e ZIP v7. I backup con associazioni impossibili vengono rifiutati prima di sostituire i dati locali.

**Stato** · la fase tecnica è verificata su desktop con Chromium e WebKit. Il rilascio definitivo resta subordinato al collaudo su iPhone fisico e all'approvazione finale. [Checklist per il collaudo](multi-type-exercises-iphone-checklist.md)

## Architettura finale

| Area | Responsabilità |
| --- | --- |
| Dominio | `exercises.ts` separa tipologia, tracking e lateralità. Le unioni discriminate definiscono target, bozze ed effettivi. `exercise-series.ts` gestisce gli ID delle serie e le conversioni. `session-timer.ts` calcola il residuo e applica le transizioni. `session-metrics.ts` aggrega conferme, serie logiche, tempo e volume. |
| Persistenza | Dexie v2 ha gli stessi store, chiavi e indici di v1. La migrazione dati è transazionale. Il catalogo v4 aggiorna i builtin per ID, preservando override e configurazioni già salvate. I record legacy mantengono `legacy_unknown` per i target assenti. |
| API | Il catalogo gestisce default e override. Le configurazioni salvano il profilo effettivo. Le sessioni salvano una copia della programmazione, il target scelto e la prestazione separata per lato. Le scritture correlate, comprese conferma di un lato e partenza del recupero, avvengono nella stessa transazione. |
| Timer | Motore con clock iniettabile e API con revisione. Un solo store per sessione osserva IndexedDB, `visibilitychange` e `pageshow`. Il timer di esecuzione o recupero è associato a esercizio e serie, e al lato se richiesto. La UI riusa lo stesso motore. |
| Interfaccia | Il catalogo combina filtri e ricerca. Wizard e dettaglio condividono l'editor tipizzato. La sessione mantiene navigazione e contenuti esistenti. Storico e riepilogo leggono gli snapshot. La Home legge il completamento degli esercizi. |
| Backup | Il lettore normalizza ZIP v5 e v6, valida ZIP v7 e i riferimenti prima delle scritture e sostituisce tutti gli store in transazione. Le immagini locali sono archiviate in byte. I video rimangono riferimenti URL. |

La scansione delle dipendenze statiche relative di runtime ha attraversato 169 moduli e 441 collegamenti senza cicli. Il dominio multitype resta indipendente da React e Dexie. Gli schemi verificano i discriminanti e l'API verifica le relazioni tra record, con regole condivise per la validità di un timer. La revisione ha controllato le asserzioni TypeScript nei confini applicativi e le proiezioni legacy usate dai test di migrazione. L'eccezione di tipo relativa allo stream interno di JSZip è precedente al refactoring e rimane circoscritta alla lettura con limiti del backup.

## Modifiche delle dieci fasi

| Fase | Risultato |
| --- | --- |
| 1 · Assessment | Mappa dei percorsi, del modello a ripetizioni e carico, delle migrazioni e delle baseline. |
| 2 · Dominio | Quattro tracking mode, quattro tipologie, tre lateralità e prestazioni indipendenti per lato. |
| 3 · Persistenza | Dexie v2, catalogo v4, ZIP v7 con lettura di v5 e v6 e migrazione storica non distruttiva. |
| 4 · API | Validazione, snapshot, carry-over per ID, aggiornamento immediato delle prestazioni e formattazione condivisa. |
| 5 · Catalogo | Filtri per tipologia, campi del profilo, dettaglio e override dei builtin. |
| 6 · Configurazione | Campi e tabelle per tracking mode. Serie uniformi e personalizzate, durate, lati e conferme mirate. |
| 7 · Timer | Transizioni deterministiche, persistenza per revisione, recupero e riconciliazione dopo sospensione. |
| 8 · Sessione | Esecuzione multitype, timer, registrazione manuale, conflitti e recupero consultabile. |
| 9 · Storia dei risultati | Riepilogo finale e storico tipizzati, aggregazioni effettive e progresso reale nella Home. |
| 10 · Stabilizzazione | Validazione del timer allineata, suite PWA ripristinata, limiti e operazioni concorrenti verificati, collaudo e rollback documentati. |

I report [dominio](multi-type-exercises-phase-2.md), [migrazione](multi-type-exercises-phase-3.md), [API](multi-type-exercises-phase-4.md), [catalogo](multi-type-exercises-phase-5.md), [configurazione](multi-type-exercises-phase-6.md), [timer](multi-type-exercises-phase-7.md), [sessione](multi-type-exercises-phase-8.md) e [storico e Home](multi-type-exercises-phase-9.md) riportano le decisioni per fase.

## Problemi riprodotti e corretti

- **Aggiornamento PWA** · prima di toccare il test, entrambi i browser si fermavano dopo 12 secondi in attesa di «Preferenze ripristinate.» nell'editor Incrementi. La build chiude l'editor e chiede conferma tramite `ConfirmationSheet`. Il vecchio test attendeva un dialogo del browser. Le stesse interazioni obsolete erano presenti per i valori predefiniti e il backup. Il test usa ora i fogli di conferma effettivi, verifica gli esiti e conserva le asserzioni sui valori. La verifica delle informazioni usa catalogo 4, già atteso dalla lettura IndexedDB. Il service worker e i timeout della suite conservano la configurazione precedente.
- **Integrità del timer persistito** · un timer con validi ID poteva essere esportato e reimportato anche se la durata iniziale differiva dal target dell'esecuzione. Al ripristino il motore lo invalidava. La revisione ha riprodotto il caso con un target di 30 s e un timer di 45 s. Salvataggio e backup riusano ora la stessa verifica del motore. Un timer di esecuzione richiede un lato in attesa con target compatibile. Un recupero richiede una serie logica completata. Il controllo conserva la durata originaria di un recupero in corso anche se l'utente modifica il recupero per le serie successive. In pausa il residuo deve rientrare nella durata del timer.
- **Copertura del caso limite** · aggiunte prove sulla scadenza di un secondo contro pausa e conferma concorrenti. Solo una transizione con la revisione attesa viene persistita e il recupero parte una volta, dopo conferma. Sono coperti anche ZIP vuoto o incompleto, una scheda legacy inattiva, uno storico legacy parziale e l'avvio di una nuova sessione dopo la migrazione.

## Invarianti e scenari verificati

- **Configurazione e carry-over** · target con sole dimensioni applicabili. `null`, `0` e `legacy_unknown` risultano distinti. Verificati note, cambio target, riordinamento, aggiunta ed eliminazione di serie, incompatibilità di modalità e lati, copie delle configurazioni e riconfigurazioni confermate. Una sessione parziale contribuisce con le sole esecuzioni compatibili confermate. Target programmato e scelto di 45 s con prestazione confermata di 17 s produce uno storico a 17 s e un target successivo a 45 s. [Test API](../src/apis/__tests__/exercise-profiles.test.ts)
- **Forza, mobilità, stretching, respirazione e misto** · verificati ripetizioni e carico, sola ripetizione con recupero zero, mobilità con timer di un secondo, respirazione da quattro minuti, pause, interruzione, registrazione manuale, due lati con durate differenti e durata con carico. Le prove includono swipe, selezione non sequenziale, riepilogo, sostituzione, annullamento e conclusione parziale. [Scenari di sessione](../tests/session-multitype.browser.mjs)
- **Legacy** · verificati ripresa della sessione migrata, storico parziale, riferimenti rimossi e nuova sessione con target della scheda quando mancano ID compatibili. I successivi snapshot tipizzati permettono la progressione sulle esecuzioni confermate. [Test Dexie e ZIP](../src/db/__tests__/persistence-v2.test.ts)
- **Aggregazioni e Home** · una serie logica conta una sola volta quando tutti i lati richiesti sono confermati. Il volume è la somma di `ripetizioni × kg` delle esecuzioni `reps_weight` confermate con peso noto. Il tempo effettivo somma soltanto le durate confermate. Un riepilogo posturale mostra le metriche temporali senza volume di forza. La Home conserva vuoto, previsto, attivo, concluso integrale o parziale e riposo. L'anticipo rimane identificato dalla data assegnata. L'avvio manuale permette di selezionare una ricorrenza precedente o successiva, mentre «Allenati comunque» avvia una sessione libera. [Storico e Home](../tests/session-history.browser.mjs) · [Sessione libera, recupero e anticipo](../tests/workout-session.browser.mjs)
- **Offline e accessibilità** · build di produzione usata con rete disattivata per catalogo, creazione, configurazione, avvio, countdown, navigazione, prestazioni, salvataggio e storico. Verificati ripresa e reload offline, e ritorno online con risultati identici. Le prove mobile includono viewport larghi 320, 375, 390 e 430 px, standalone simulato, nomi lunghi, tastiera simulata, aree interattive del recupero, swipe sui controlli, focus e assenza di overflow. Il residuo del countdown è leggibile senza annunci per tick. I cambi di stato hanno un riscontro testuale. Contrasto calcolato sui token solidi da 5,75:1 per testo secondario su superficie elevata a 16,72:1 per testo scuro su azione lime. Le misurazioni su aree di sistema, tastiera reale e VoiceOver sono parte della checklist iPhone.

## Risultati e confronto con la baseline

| Controllo | Prima del refactoring `856ea47` | Fase 9 `54d34ef` | Fase 10 |
| --- | --- | --- | --- |
| Build e type checking | Passati | Passati | Passati |
| Lint | 2 errori React Hooks | Passato | Passato |
| Vitest | 64 casi unici, 128 esecuzioni passate | 153 casi unici, 306 esecuzioni passate | 157 casi unici, 314 esecuzioni passate. 0 fallite, saltate o in sospeso. |
| Browser funzionali | 16 scenari unici, 32 esecuzioni. 18 passate, 14 fallite. Il runner riportava anche il contenitore PWA fallito. | 26 scenari passati per browser. Due timeout dello scenario PWA e contenitore fallito. | 29 scenari per browser, 58 esecuzioni passate. Il runner riporta 59 passaggi includendo il contenitore PWA. 0 fallite, saltate o annullate. |
| Sessioni originali | 10 timeout sulle 22 prove | 22 su 22 | 22 su 22, 11 casi per browser |
| Prova di rilascio e rollback | Baseline di partenza | Non eseguita | 1 scenario, 2 esecuzioni passate fuori dalla suite standard |

| Suite browser finale | Casi unici | Chromium | WebKit |
| --- | ---: | ---: | ---: |
| Catalogo | 3 | 3/3 | 3/3 |
| Configurazione | 3 | 3/3 | 3/3 |
| Wizard | 4 | 4/4 | 4/4 |
| Sessioni originali | 11 | 11/11 | 11/11 |
| Sessioni multitype | 3 | 3/3 | 3/3 |
| Reload del timer | 1 | 1/1 | 1/1 |
| Storico, riepiloghi e Home | 2 | 2/2 | 2/2 |
| Aggiornamento PWA | 2 | 2/2 | 2/2 |

Comandi eseguiti · `npm run build`, `npm run lint`, `npm test`, `node --test --test-concurrency=1 tests/*.browser.mjs`, `git diff --check`. Le suite complete sono state eseguite senza retry automatici. WebKit continua a emettere i messaggi intermittenti di caricamento moduli già registrati sul server Vite di sviluppo per wizard e configurazione. Le asserzioni di entrambe le suite sono passate. Vitest emette avvisi di cleanup Dexie e `act` React nei test di integrazione e registra gli errori iniettati nei test di rollback. Non risultano casi flaky nel run finale. Il collaudo su iPhone fisico è fuori dal conteggio automatico. [Baseline storica e fallimenti originari](multi-type-exercises-phase-2.md#verifiche-della-fase-2)

## Performance e comportamento temporale

Confronto fra build di produzione di `856ea47` e candidata con lo stesso lockfile e Vite 8.3.8. Valori gzip in KiB, calcolati per file. Gli asset iniziali sono i JS e CSS referenziati direttamente o tramite `modulepreload` nell'HTML. La misura quantifica il trasferimento, senza stimare il tempo di avvio su iPhone.

| Asset | Baseline | Candidata |
| --- | ---: | ---: |
| JS e CSS totali | 385,7 | 408,2 |
| JS e CSS iniziali | 187,3 | 219,1 |
| Modulo WorkoutSession | 67,8 | 73,9 |
| Modulo SessionSummary | 2,5 | 3,7 |
| Voci precache e dimensione grezza | 75 · 1.890,2 KiB | 81 · 1.959,1 KiB |

Il carico JS/CSS iniziale aumenta di 31,8 KiB gzip. I timer ridisegnano le sezioni del countdown e del recupero tramite la sottoscrizione condivisa. Il layout della sessione non riceve il tick. Il test Strict Mode osserva un solo intervallo e listener e verifica che il tick non invochi l'API temporale. I timer scrivono in IndexedDB sulle transizioni e il ritorno in foreground riconcilia una scadenza al massimo una volta per revisione. Lo storico aggrega gli snapshot in una lettura indicizzata per sessione e i contenuti multimediali mantengono il recupero locale delle immagini.

## Compatibilità di dati, backup e PWA

| Sorgente | Comportamento verificato |
| --- | --- |
| DB Dexie v1 con catalogo v3 | Upgrade a Dexie v2 e catalogo v4. Preservati ID, riferimenti, ordine, timestamp, note, media locali, URL, override, configurazioni e sessioni. Upgrade fallito e import interrotto ripristinano i dati precedenti. Una seconda apertura lascia invariati i record già migrati. |
| ZIP ufficiale v5 | Import supportato con normalizzazione legacy. Il formato non registra gli override del catalogo. |
| ZIP ufficiale v6 | Import supportato con media, override e semantica originaria. |
| ZIP v7 | Import ed export verificati con sessione attiva, timer in esecuzione e in pausa, timer terminato, allenamenti misti e prestazioni unilaterali. I riferimenti storici a esercizi o allenamenti rimossi sono ammessi. Gli archivi corrotti, incompleti, incompatibili o con riferimenti operativi invalidi non sostituiscono i dati locali. |
| ZIP v7 in build precedente | La build `856ea47` supporta v5 e v6 e ha rifiutato v7 prima delle scritture in entrambi i browser. |

Il test PWA verificato installa due build di produzione sullo stesso origin, prova rinvio e blocco multi-finestra, attiva il nuovo worker, controlla la sostituzione dell'entry in precache e ricarica offline. Lo scenario con sessione attiva osserva il worker in attesa, prova la chiusura e riapertura offline e confronta il timer in pausa, i target e le prestazioni. L'attivazione assistita aspetta la fine delle attività protette. Il browser può attivare un worker in attesa quando l'ultimo client si chiude. In quel caso il ripristino resta governato da IndexedDB.

Il countdown in esecuzione si basa su `endsAt − Date.now()`. Un salto in avanti dell'orologio può anticipare la scadenza. Un salto indietro può far recuperare tempo fino alla durata disponibile. Il residuo in pausa rimane invariato. Durante una sospensione iOS il runtime può fermarsi. Quando l'app torna attiva ricostruisce il residuo o riconcilia lo stato scaduto. Suoni, vibrazioni o avvisi mentre la PWA è sospesa restano fuori dal contratto. Il primo avvio richiede la disponibilità della build, mentre i successivi avvii offline richiedono un precache popolato. I video esterni richiedono rete.

## Rilascio e rollback

### Procedura di rilascio

1. Prima di un aggiornamento, identifica la versione installata e il catalogo in Impostazioni → Informazioni. Da Dati e backup esporta lo ZIP della build precedente e conservalo fuori dall'app. Conserva gli asset della release precedente e prova lo ZIP su un origin isolato con la stessa versione.
2. Dopo il collaudo e l'approvazione, assegna un numero di versione distinto e costruisci l'artefatto candidato. Su staging conserva origin, scope e URL del service worker. Abilita la rivalidazione di HTML e `sw.js` e mantieni accessibili gli asset con hash precedenti durante la transizione.
3. Chiudi le altre istanze dello stesso origin. Completa le attività che proteggono l'aggiornamento, quindi usa Aggiorna ora. Al riavvio attendi il completamento del bootstrap. Una volta aperta l'app, verifica nuova versione e catalogo 4.
4. Confronta conteggi e campioni prima e dopo. Ispeziona schede, configurazioni, una sessione precedente, uno zero, un valore sconosciuto, una nota e una foto locale. Crea una sessione di prova, chiudila, verifica lo storico offline e riesporta ZIP v7.
5. Prima della promozione registra esito e versione del dispositivo reale. Se una verifica fallisce, sospendi la promozione e conserva l'archivio pre-upgrade e, se esportabile, lo ZIP v7 post-upgrade. [Checklist iPhone](multi-type-exercises-iphone-checklist.md)

### Strategia di rollback

1. Se l'upgrade Dexie fallisce, conserva lo store e la versione precedente. Il test transazionale verifica che anche le modifiche già iniziate vengano annullate. Raccogli la diagnosi e correggi la migrazione prima di riprovare.
2. Dopo un upgrade riuscito, il rollback del codice lascia il database a Dexie v2. Per un problema della build, privilegia una build correttiva verificata che sappia leggere Dexie v2 e ZIP v7, così si conservano i dati nuovi.
3. Se serve tornare alla release Dexie v1, usa un'istanza v1 con database compatibile su un origin isolato. Importa lo ZIP v5 o v6 pre-upgrade e confronta le prestazioni prima dello switch. Conserva separatamente il database v2 e, se disponibile, lo ZIP v7. Le prestazioni successive all'upgrade restano nel database o nello ZIP v7. Il ripristino v6 torna al momento dell'esportazione.
4. Evita cancellazioni dello storage e downgrade sul database v2 di produzione. Per il ripristino mirato di un backup, esporta prima lo stato corrente e verifica lo ZIP su una copia. Esegui la sostituzione solo dopo aver verificato archivio e istanza di destinazione.

**Evidenza della prova** · usate due origini locali con soli dati sintetici e build di produzione. La build precedente `856ea47` ha esportato ZIP v6 su Dexie v1. L'aggiornamento sullo stesso origin è passato da versione nativa IndexedDB 10 a 20. Sono stati confrontati scheda, allenamento, ID, record della sessione, zero e `legacy_unknown` e consultato lo storico offline. Il secondo origin con la build v1 ha ripristinato lo ZIP v6 e ha rifiutato lo ZIP v7 senza alterare i suoi dati o il database v2 di origine. Entrambe le esecuzioni, Chromium e WebKit, sono passate.

## Problemi residui e decisione

| Severità | Problema o limite | Impatto e decisione |
| --- | --- | --- |
| Critical | Nessun difetto di integrità osservato nelle prove. | Nessun blocco tecnico noto in questa classe. |
| High | Collaudo della PWA installata su iPhone fisico ancora da eseguire. | Bloccante per il rilascio definitivo. Verificare sospensione reale, safe area, tastiera, VoiceOver e aggiornamento sul dispositivo. |
| Medium | Il cambio manuale dell'orologio influisce sul timer in esecuzione. | Limite del clock assoluto, documentato. La pausa resta stabile. |
| Medium | Il rollback a una build v1 richiede uno ZIP pre-upgrade e un database v1 compatibile. | L'archivio v7 resta disponibile per una build compatibile e conserva le attività successive. La procedura è stata provata su origini isolati. |
| Low | Avvisi intermittenti di Vite in WebKit e messaggi di cleanup in Vitest. | Riguardano l'ambiente di test. Le suite su build di produzione e le asserzioni sui dati sono passate. |

La promozione non è autorizzata da questo report. Sono ancora richiesti collaudo su iPhone fisico e approvazione finale.

## File modificati nella fase 10

| Area | File |
| --- | --- |
| Timer e integrità ZIP | [session-timing.ts](../src/apis/session-timing.ts), [workout-session.ts](../src/apis/workout-session.ts), [backup.ts](../src/apis/backup.ts), [session.ts](../src/schemas/session.ts) |
| Prove di dominio e persistenza | [exercise-profiles.test.ts](../src/apis/__tests__/exercise-profiles.test.ts), [legacy.ts](../src/db/__tests__/fixtures/legacy.ts), [persistence-v2.test.ts](../src/db/__tests__/persistence-v2.test.ts), [engine.test.ts](../src/features/session-timer/engine.test.ts) |
| Prove browser | [pwa-update.browser.mjs](../tests/pwa-update.browser.mjs), [session-multitype.browser.mjs](../tests/session-multitype.browser.mjs) |
| Documentazione | [README](../README.md), [AGENTS](../AGENTS.md), [Fase 9](multi-type-exercises-phase-9.md), [Checklist iPhone](multi-type-exercises-iphone-checklist.md) e questo report. |
