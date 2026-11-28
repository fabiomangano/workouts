# Catalogo builtin v5 · Integrazione e collaudo

La v5 installa **220 esercizi** in un database nuovo. Aggiunge 121 esercizi e aggiorna le schede storiche usando i 99 ID originali. La proposta della fase 2 resta disponibile per confronto. [Seed definitivo](../src/data/exercises/versions/v5.ts) · [Proposta approvata](builtin-exercise-catalog-phase-2.md)

## Distribuzione definitiva

| Tipo | v4 | v5 |
| --- | ---: | ---: |
| Forza | 56 | 120 |
| Stretching | 31 | 50 |
| Mobilità | 12 | 40 |
| Respirazione | 0 | 10 |
| Totale | 99 | 220 |

| Gruppo primario | v5 | Attrezzatura | v5 |
| --- | ---: | --- | ---: |
| Schiena | 36 | Corpo libero | 100 |
| Spalle | 28 | Manubri | 27 |
| Core | 21 | Macchina | 23 |
| Quadricipiti | 20 | Bilanciere | 18 |
| Petto | 17 | Cavi | 17 |
| Anche | 14 | Nessuna | 10 |
| Femorali | 14 | Elastico | 7 |
| Nessuno | 12 | Sbarra | 6 |
| Polpacci | 11 | Kettlebell | 4 |
| Avambracci | 10 | Foam roller | 2 |
| Glutei | 8 | Panca | 1 |
| Tricipiti | 8 | Parallele | 1 |
| Bicipiti | 7 | Bastone | 1 |
| Collo | 7 | Ruota addominale | 1 |
| Adduttori | 4 | Rullo per avambracci | 1 |
| Abduttori | 3 | Cinghia da stretching | 1 |

| Default di misurazione | v5 | Default di lateralità | v5 |
| --- | ---: | --- | ---: |
| Ripetizioni e carico | 90 | Bilaterale | 107 |
| Ripetizioni | 60 | Unilaterale | 83 |
| Durata | 66 | Nessuna | 30 |
| Durata e carico | 4 | | |

## Tassonomia ed esecuzione

- Sono disponibili i gruppi Adduttori, Abduttori e Avambracci. Le attrezzature aggiunte sono elastico, kettlebell, sbarra, parallele, panca, bastone, ruota addominale, rullo per avambracci e cinghia da stretching. Il catalogo candidato non contiene esercizi con suspension trainer.
- Le etichette alimentano il dettaglio, i filtri, il gruppo primario, i muscoli secondari e la scelta dell’attrezzo. Quando un esercizio combina più attrezzi, il filtro usa quello principale. Per il curl Scott con bilanciere EZ, la panca è indicata nella scheda e il filtro usa Bilanciere.
- I dieci esercizi di respirazione e le due squadre Mézières hanno gruppo primario e secondari vuoti. Il form consente di selezionare «Nessuno» anche per gli esercizi personali. Le squadre sono tenute di stretching globale a durata. Le schede di respirazione guidano verso un ritmo comodo e descrivono le pause del box breathing come facoltative. [Indicazioni NHS sul respiro confortevole](https://www.asph.nhs.uk/nervous-system-regulation)
- I gesti simultanei bilaterali e i cicli con lateralità assente producono una registrazione per serie. I profili unilaterali consentono di registrare separatamente i due lati. Per Dead bug, Bird dog e Cossack il ciclo verso entrambi i lati conta come una ripetizione. Per affondi, step-up e split squat conta il lato della gamba che guida. Le trazioni assistite contano ripetizioni perché il contrappeso riduce il carico. Per gli elastici il carico resta facoltativo e può essere lasciato vuoto se non misurato.
- I tipi persistiti e le validazioni di API e ZIP usano stringhe per gruppi e attrezzature. Le voci ufficiali del seed sono verificate contro le etichette; i valori legacy o personalizzati sono ancora leggibili. Dexie resta v2 e il formato di scrittura resta ZIP v7. [Etichette](../src/constants/exercise.ts) · [Schema ZIP](../src/schemas/backup.ts)

## Verifica editoriale e copertura

I 99 record storici mantengono gli ID e le revisioni editoriali approvate. Per le voci nuove sono stati rivisti impostazione, movimento, conteggio, errori specifici e muscoli secondari. La leg press orizzontale mantiene l’ID storico e la leg press a 45° ha un proprio ID. Face pull, rematore a petto appoggiato, trazioni, plank, side plank, Chin tuck e gli altri movimenti già coperti restano disponibili.

| Copertura prioritaria | Voci presenti |
| --- | --- |
| Palestra | Leg press orizzontale e a 45°, hack squat, Goblet squat, split squat, bulgaro, affondo inverso, stacco classico e rumeno, hip thrust, adduttori e abduttori alla macchina, chest press, pec deck e reverse, shoulder press alla macchina, rematore con supporto al petto, panca Scott, crunch al cavo, Farmer’s walk e wall sit |
| Forza e controllo | Plank, side plank, Dead bug, Bird dog, Face pull, Y-T-W da prono e Chin tuck nella mobilità cervicale |
| Stretching | Pettorali, dorsali, trapezio, elevatore della scapola, scaleni, cervicale, bicipite, tricipiti, avambracci, ileopsoas, quadricipiti, femorali, glutei, piriforme, adduttori, polpacci, soleo, tensore della fascia lata, quadrato dei lombi e le due squadre Mézières |
| Mobilità | Cat-cow, Open book, Thread the needle, estensione toracica sul rullo, rotazione in quadrupedia, wall slides e lift-off, CARs delle spalle, anche e caviglie, 90/90, Adductor rock back, femorali dinamici, mobilità della caviglia al muro, flessione delle spalle al muro, rotazioni dell’anca e mobilità dei polsi |
| Respirazione | Diaframmatica supina, seduta e prona, costale, 360°, 90/90, labbra socchiuse, box, espirazione prolungata e ritmo lento |

La revisione ha sostituito undici voci mai distribuite, così da preservare il totale. Le coppie seguenti mostrano gli ID senza il prefisso comune `builtin-`.

| Voce ridondante nella proposta | Voce della v5 |
| --- | --- |
| `cable-face-pull-high` | `cable-external-rotation` |
| `hammer-strength-row` | `machine-high-row` |
| `kettlebell-goblet-squat` | `suitcase-march` |
| `lat-kneeling-bench` | `lat-crossbody-stretch` |
| `upper-trap-seated` | `pec-minor-supine` |
| `levator-scapulae-seated` | `side-lying-thoracic-hold` |
| `triceps-overhead-wall` | `kneeling-instep-stretch` |
| `ankle-rocking` | `ankle-dorsiflexion-band` |
| `scapular-wall-slide` | `scapular-pull-up` |
| `cat-cow-segmental` | `shoulder-pass-through` |
| `hip-switches` | `standing-hip-extension-mobility` |

La verifica automatica confronta ID, distribuzione, campi editoriali, valori tassonomici, profili di serie e collisioni di titoli e alias normalizzati. Il confronto per ID ha trovato tutte le 69 voci prioritarie di palestra, stretching e mobilità, oltre alle 10 di respirazione. La distinzione tra varianti biomeccaniche resta una verifica editoriale. I sette possibili gruppi di duplicati già presenti in v4 conservano ogni record e riferimento. [Audit originale](builtin-exercise-catalog-phase-1.md#duplicati-semantici-e-record-canonici)

## Aggiornamento v4 → v5 e conservazione dei dati

La migrazione opera in una transazione sulle tabelle `exercises` e `appSettings`. Inserisce le 121 schede nuove, aggiorna i campi editoriali e i default delle schede builtin presenti e registra la versione 5. Un secondo avvio legge la versione già applicata e salta la migrazione. Le transazioni di IndexedDB serializzano gli avvii concorrenti. Una collisione di ID annulla l’intera v5.

Gli aggiornamenti preservano origine, date, stato di archiviazione, override, foto locali e URL video. Un builtin storico assente in un archivio resta assente. Gli esercizi personalizzati, le schede, le configurazioni, gli snapshot delle sessioni e i timer sono mantenuti. Le configurazioni esistenti continuano a usare il profilo salvato, mentre le nuove configurazioni usano il profilo effettivo del catalogo. Il dettaglio della tecnica in sessione può mostrare le descrizioni aggiornate perché consulta la scheda corrente.

La v5 legge gli archivi ZIP v5, v6 e v7. Ripristinare un archivio con catalogo v4 applica l’aggiornamento dentro la stessa transazione di ripristino. Lo ZIP v7 prodotto dopo l’aggiornamento ha `builtinCatalogVersion: 5`. Una build con catalogo v4 rifiuta quel file e un database già aggiornato a v5. Una build che supporta soltanto ZIP v5 e v6 richiede un archivio nel formato precedente.

## Verifiche

- `npm run build` e `npm run lint` superati. La build comprende il type checking con `tsc -b`. Vite segnala il bundle iniziale da 579 kB minificati e 153 kB gzip, rispetto a 417 kB e 121 kB gzip con v4. L'aumento è principalmente dovuto ai contenuti del seed. Il precache di produzione include il catalogo e totalizza 2.117 KiB.
- `npm test` superato con 160 casi unici e 320 esecuzioni su Chromium e WebKit, contro 157 casi e 314 esecuzioni della baseline. I nuovi casi controllano l'intero seed, l'aggiornamento e il ripristino v4 → v5 con dati utente, l'idempotenza e il rollback. Le prove ZIP v5, v6 e v7 continuano a far parte della suite.

La suite completa `node --test --test-concurrency=1 tests/*.browser.mjs` ha superato **58 esecuzioni browser** e il test padre PWA, per **59/59** nel riepilogo Node. Zero fallimenti, salti o retry nella candidata.

| Scenari | Chromium | WebKit |
| --- | ---: | ---: |
| Catalogo, filtri combinati, form e override | 3/3 | 3/3 |
| Configurazione allenamenti | 3/3 | 3/3 |
| Wizard | 4/4 | 4/4 |
| Sessioni originali | 11/11 | 11/11 |
| Sessioni multitype | 3/3 | 3/3 |
| Ripristino del timer dopo reload | 1/1 | 1/1 |
| Storico, riepiloghi e Home | 2/2 | 2/2 |
| Aggiornamento PWA v4 → v5 | 2/2 | 2/2 |

La prova PWA usa due build di produzione sullo stesso origin. La prima installa le migrazioni v1–v4, la seconda installa anche la v5. Le prove coprono conflitto con altre finestre, backup, attivazione con ricarica, riapertura offline di una nuova scheda e conservazione del timer e delle prestazioni. Le esecuzioni intermedie hanno evidenziato titoli e testi attesi da riallineare e un conteggio dei risultati letto prima dell’aggiornamento della ricerca. Un timeout di controllo del service worker è comparso durante una ricostruzione di `dist` e non si è ripresentato nella suite finale con build stabile. WebKit ha emesso gli avvisi di caricamento moduli già osservati sul server Vite di sviluppo. Le asserzioni sono passate.

## Rollback

1. Prima del collaudo, esporta uno ZIP dalla build v4, copialo fuori dall’app e annota versione, catalogo e origin. Verifica che lo ZIP si ripristini su un’istanza v4 isolata. Conserva gli asset della build v4.
2. Se la migrazione fallisce, conserva il database e i file, annota il messaggio e prova una build correttiva su una copia. Il test di collisione verifica che l’errore lasci invariati catalogo e versione.
3. Se la migrazione riesce e serve tornare alla build v4, esporta e verifica anche lo ZIP v7 post-aggiornamento dalla build v5. Per usare la v4, ripristina il backup pre-aggiornamento in un profilo o origin isolato. La build v4 legge la copia anteriore e il profilo principale conserva i dati v5.
4. Per tornare sullo stesso origin conservando il lavoro post-aggiornamento, usa una build correttiva capace di leggere catalogo v5, Dexie v2 e ZIP v7. Le differenze tra i due backup richiedono una decisione esplicita prima di sostituire dati. [Procedura generale](multi-type-exercises-phase-10.md#rilascio-e-rollback)

## Collaudo su iPhone fisico

Usa Safari e l’installazione su schermata Home di un origin HTTPS di staging con dati sintetici. Per la prova prepara due build con numeri applicativi distinti, prima con catalogo v4 e poi v5, mantenendo origin, scope e URL del service worker. Registra modello, versione iOS, build e risultato per ogni passaggio.

1. Installa la v4, aprila online e verifica in Impostazioni → Informazioni che riporti il catalogo 4. Personalizza un builtin con nome, foto, URL video e default, poi crea un esercizio personalizzato. Archivia un altro builtin.
2. Configura un allenamento con un esercizio legacy. Completa una sessione con serie registrate e avviane una con un timer in pausa. Esporta il backup v4 prima di pubblicare la build di collaudo sullo staging.
3. Con la sessione attiva, controlla la gestione dell’aggiornamento e verifica che timer, nota e valori si ritrovino riaprendo la sessione. Termina la sessione. Accetta l’aggiornamento e verifica che Impostazioni mostri il catalogo 5. Ripeti l’apertura e controlla che i nuovi esercizi compaiano una sola volta.
4. Controlla nome, foto e video personalizzati, esercizio personale, stato archiviato, profilo della scheda e serie storiche. Apri il form di un esercizio di respirazione e salvalo con «Gruppo muscolare · Nessuno». Prova i filtri Elastico, Sbarra e Adduttori, poi apri una leg press a 45° e una squadra Mézières.
5. Attiva la modalità aereo dopo che l’app ha popolato la cache. Chiudi e riapri l’app. Cerca un esercizio nuovo, programma una serie a tempo, esegui il timer e consulta lo storico. Riporta online il dispositivo. I video esterni richiedono connessione.
6. Esporta uno ZIP v7 dalla v5 e ripristinalo su un’istanza v5 isolata. Verifica dati, media e conteggi. Ripeti con il backup v4: la v5 deve applicare la migrazione e mantenere i dati iniziali. Verifica anche il percorso di ritorno a v4 usando il backup pre-aggiornamento e un’istanza separata. [Checklist iPhone estesa](multi-type-exercises-iphone-checklist.md)

## File coinvolti

- Seed e migrazione · `src/data/exercises/versions/v5.ts`, `src/data/exercises/index.ts`, `src/data/exercises/types.ts`, `src/db/catalog-migrations.ts`.
- Tassonomia e form · `src/constants/exercise.ts`, `src/pages/CreateEditExercise/CreateEditExercise.tsx`.
- Test di persistenza · `src/db/__tests__/catalog-migrations.test.ts`, `src/db/__tests__/initialize.test.ts`, `src/db/__tests__/persistence-v2.test.ts`, `src/apis/__tests__/backup.test.ts`.
- Test browser · `tests/exercise-catalog.browser.mjs`, `tests/pwa-update.browser.mjs`, `tests/workout-plan-wizard.browser.mjs`, `tests/workout-session.browser.mjs`.
- Documentazione · `README.md`, questo report e i tre deliverable della fase 2.

Il collaudo su iPhone fisico resta aperto.
