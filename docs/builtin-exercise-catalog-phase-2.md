# Catalogo builtin · Fase 2 di ampliamento

## Esito

Proposta da 220 esercizi totali, costruita sui 99 record normalizzati della fase 1 e 121 nuove proposte. Il catalogo applicativo resta alla versione 4. Nessun seed, codice applicativo, database, override, configurazione o sessione è stato modificato.

## Verifica della lateralità

Nel dominio `requiredExecutionSides` restituisce una sola registrazione `single` per `none` e `bilateral`; soltanto `unilateral` espone `left/right` (o il lato configurato). La UI di configurazione mostra il controllo lati solo con profilo unilaterale, mentre sessione e storico registrano separatamente ogni lato richiesto. Il numero di serie rimane logico e non viene duplicato.

Sono state controllate tutte le 78 differenze tra v4 e fase 1, distinguendo gesto contemporaneo, lavoro per lato e cicli alternati. Correzioni nella proposta finale:

| ID | Proposta fase 1 | Proposta fase 2 | Motivo |
|---|---|---|---|
| builtin-dead-bug | unilateral | none | Ripetizione definita come ciclo alternato delle due diagonali; non si registrano side performance. |
| builtin-bird-dog | unilateral | none | Ripetizione definita come ciclo alternato delle due diagonali; una sola registrazione per ciclo. |
| builtin-lunge | unilateral | unilateral, istruzioni esplicitate | Per rendere il matching lato/performance coerente, le ripetizioni sono completate su un lato alla volta. |

Sono confermati 76 cambi di lateralità; due delle 78 proposte originarie sono state corrette. Per l’affondo in avanti le istruzioni ora specificano di registrare le ripetizioni per un lato alla volta, coerentemente con il profilo unilaterale. In particolare Pallof press resta unilaterale perché l'orientamento verso il cavo distingue la prestazione; side plank è per lato di appoggio; 90/90 e cerchi articolari restano singole registrazioni quando il target è un ciclo completo; spinte e tirate simultanee restano bilaterali. Le etichette `none` non attivano controlli lato.

## Distribuzione per tipologia

| Tipologia | Prima (fase 1) | Nuove proposte | Dopo |
|---|---:|---:|---:|
| Forza | 56 | 64 | 120 |
| Stretching | 31 | 19 | 50 |
| Mobilità | 12 | 28 | 40 |
| Respirazione | 0 | 10 | 10 |
| **Totale** | **99** | **121** | **220** |

## Distribuzioni del catalogo finale

### Gruppo muscolare principale

| Gruppo | Conteggio |
|---|---:|
| (non classificato) | 21 |
| back | 33 |
| biceps | 8 |
| calves | 10 |
| chest | 17 |
| core | 20 |
| glutes | 10 |
| hamstrings | 14 |
| hips | 19 |
| neck | 9 |
| quadriceps | 21 |
| shoulders | 29 |
| triceps | 9 |

La respirazione non riceve gruppi anatomici inventati. La tassonomia corrente non dispone di un valore “nessuno/globale”, quindi i record respiratori e le due squadre globali hanno gruppo e secondari vuoti; il campo accetta stringhe e la UI mostra l'assenza di etichetta.

### Attrezzatura

| Valore | Conteggio |
|---|---:|
| (non classificato) | 21 |
| barbell | 17 |
| bodyweight | 113 |
| cable | 17 |
| dumbbell | 27 |
| foam_roller | 2 |
| machine | 23 |

Gli esercizi con elastico hanno attrezzatura vuota perché non esiste un valore tassonomico per bande elastiche; il nome e le istruzioni dichiarano l'attrezzo. Kettlebell ha attrezzatura vuota perché non esiste un valore tassonomico specifico; il nome e le istruzioni dichiarano l’attrezzo. Sono limiti di ricerca/filtraggio, non una modifica allo schema.

### Tracking predefinito

| Modalità | Conteggio |
|---|---:|
| duration | 66 |
| duration_weight | 3 |
| reps | 59 |
| reps_weight | 92 |

### Lateralità predefinita

| Modalità | Conteggio |
|---|---:|
| bilateral | 108 |
| none | 31 |
| unilateral | 81 |

## Nuovi esercizi

### Forza (64)

- **Leg press a 45°** — builtin-leg-press-45 · quadriceps · machine · reps_weight · bilateral
- **Hack squat alla macchina** — builtin-hack-squat · quadriceps · machine · reps_weight · bilateral
- **Split squat** — builtin-split-squat · quadriceps · bodyweight · reps · unilateral
- **Affondo inverso** — builtin-reverse-lunge · quadriceps · bodyweight · reps · unilateral
- **Stacco da terra con bilanciere** — builtin-conventional-deadlift · hamstrings · barbell · reps_weight · bilateral
- **Adduzione dell'anca alla macchina** — builtin-adductor-machine · hips · machine · reps_weight · bilateral
- **Croci alla macchina pec deck** — builtin-pec-deck · chest · machine · reps_weight · bilateral
- **Croci inverse alla macchina** — builtin-reverse-pec-deck · shoulders · machine · reps_weight · bilateral
- **Shoulder press alla macchina** — builtin-machine-shoulder-press · shoulders · machine · reps_weight · bilateral
- **Curl alla panca Scott** — builtin-preacher-curl · biceps · machine · reps_weight · bilateral
- **Crunch al cavo** — builtin-cable-crunch · core · cable · reps_weight · none
- **Farmer's walk con manubri** — builtin-farmers-walk · core · dumbbell · duration_weight · bilateral
- **Wall sit** — builtin-wall-sit · quadriceps · bodyweight · duration · bilateral
- **Y-T-W da prono** — builtin-prone-ytw · shoulders · bodyweight · reps · bilateral
- **Chest press con elastico** — builtin-band-chest-press · chest · attrezzatura non classificabile · reps_weight · bilateral
- **Panca piana presa stretta** — builtin-close-grip-bench · triceps · barbell · reps_weight · bilateral
- **Pushdown tricipiti a un braccio** — builtin-single-arm-triceps-pushdown · triceps · cable · reps_weight · unilateral
- **Stacco rumeno a una gamba** — builtin-single-leg-rdl · hamstrings · dumbbell · reps_weight · unilateral
- **Front squat con bilanciere** — builtin-barbell-front-squat · quadriceps · barbell · reps_weight · bilateral
- **Step-up a corpo libero** — builtin-step-up-bodyweight · quadriceps · bodyweight · reps · unilateral
- **Sissy squat assistito** — builtin-sissy-squat · quadriceps · bodyweight · reps · bilateral
- **Abduzione dell'anca al cavo** — builtin-cable-hip-abduction · glutes · cable · reps_weight · unilateral
- **Calf raise a una gamba** — builtin-single-leg-calf-raise · calves · bodyweight · reps · unilateral
- **Calf press alla leg press** — builtin-calf-press-machine · calves · machine · reps_weight · bilateral
- **Scrollate con bilanciere** — builtin-barbell-shrug · shoulders · barbell · reps_weight · bilateral
- **Face pull al cavo alto** — builtin-cable-face-pull-high · shoulders · cable · reps_weight · bilateral
- **Aperture con elastico** — builtin-band-pull-apart · shoulders · attrezzatura non classificabile · reps_weight · bilateral
- **Aperture posteriori al cavo** — builtin-cable-rear-delt · shoulders · cable · reps_weight · bilateral
- **Arnold press con manubri** — builtin-arnold-press · shoulders · dumbbell · reps_weight · bilateral
- **Spinta landmine a un braccio** — builtin-landmine-press · shoulders · barbell · reps_weight · unilateral
- **Rotazione esterna con elastico** — builtin-band-external-rotation · shoulders · attrezzatura non classificabile · reps_weight · unilateral
- **Rotazione interna con elastico** — builtin-band-internal-rotation · shoulders · attrezzatura non classificabile · reps_weight · unilateral
- **Lat machine a un braccio** — builtin-single-arm-lat-pulldown · back · machine · reps_weight · unilateral
- **Pulldown a braccia tese con elastico** — builtin-straight-arm-band-pulldown · back · attrezzatura non classificabile · reps_weight · bilateral
- **Rematore con manubri su panca inclinata** — builtin-chest-supported-dumbbell-row · back · dumbbell · reps_weight · bilateral
- **Seal row con bilanciere** — builtin-seal-row · back · barbell · reps_weight · bilateral
- **Rematore inverso** — builtin-inverted-row · back · bodyweight · reps · bilateral
- **Trazioni presa supina** — builtin-chin-up · back · bodyweight · reps · bilateral
- **Trazioni assistite alla macchina** — builtin-assisted-pull-up · back · machine · reps_weight · bilateral
- **Rematore al cavo a un braccio** — builtin-cable-row-single · back · cable · reps_weight · unilateral
- **Rematore con elastico** — builtin-band-row · back · attrezzatura non classificabile · reps_weight · bilateral
- **Pullover con bilanciere** — builtin-barbell-pullover · back · barbell · reps_weight · bilateral
- **Flessione polsi con manubri** — builtin-wrist-curl-dumbbell · gruppo non disponibile · dumbbell · reps_weight · bilateral
- **Estensione polsi con manubri** — builtin-reverse-wrist-curl · gruppo non disponibile · dumbbell · reps_weight · bilateral
- **Pronazione dell'avambraccio con manubrio** — builtin-wrist-pronation · gruppo non disponibile · dumbbell · reps_weight · unilateral
- **Supinazione dell'avambraccio con manubrio** — builtin-wrist-supination · gruppo non disponibile · dumbbell · reps_weight · unilateral
- **Curl inverso con bilanciere** — builtin-barbell-reverse-curl · biceps · barbell · reps_weight · bilateral
- **Rematore convergente alla macchina** — builtin-hammer-strength-row · back · machine · reps_weight · bilateral
- **Stacco da terra con kettlebell** — builtin-kettlebell-deadlift · hamstrings · attrezzatura non classificabile · reps_weight · bilateral
- **Goblet squat con kettlebell** — builtin-kettlebell-goblet-squat · quadriceps · attrezzatura non classificabile · reps_weight · bilateral
- **Swing con kettlebell** — builtin-kettlebell-swing · glutes · attrezzatura non classificabile · reps_weight · bilateral
- **Tenuta sopra la testa con kettlebell** — builtin-kettlebell-overhead-carry · shoulders · attrezzatura non classificabile · duration_weight · unilateral
- **Rotazione diagonale al cavo** — builtin-cable-woodchop · core · cable · reps_weight · unilateral
- **Tenuta antirotazionale al cavo** — builtin-pallof-hold · core · cable · duration_weight · unilateral
- **Tenuta hollow body** — builtin-hollow-body-hold · core · bodyweight · duration · none
- **Sollevamento gambe alla sbarra** — builtin-hanging-leg-raise · core · bodyweight · reps · bilateral
- **Rollout con ruota addominale** — builtin-ab-wheel-rollout · core · bodyweight · reps · none
- **Crunch inverso** — builtin-reverse-crunch · core · bodyweight · reps · none
- **Flessione laterale con manubrio** — builtin-side-bend-dumbbell · core · dumbbell · reps_weight · unilateral
- **Tenuta Bird dog** — builtin-bird-dog-hold · core · bodyweight · duration · unilateral
- **Glute-ham raise assistito** — builtin-glute-ham-raise · hamstrings · bodyweight · reps · bilateral
- **Pullover con manubrio** — builtin-dumbbell-pullover · chest · dumbbell · reps_weight · bilateral
- **Lat machine presa supina** — builtin-reverse-grip-lat-pulldown · back · machine · reps_weight · bilateral
- **Avvolgimento al rullo per avambracci** — builtin-wrist-roller · gruppo non disponibile · attrezzatura non classificabile · reps_weight · bilateral

### Stretching (19)

- **Stretch pettorale alla porta, braccio basso** — builtin-pectoral-doorway-low · chest · bodyweight · duration · unilateral
- **Stretch dorsale inginocchiato su panca** — builtin-lat-kneeling-bench · back · bodyweight · duration · bilateral
- **Stretch trapezio superiore da seduto** — builtin-upper-trap-seated · neck · bodyweight · duration · unilateral
- **Stretch elevatore scapola da seduto** — builtin-levator-scapulae-seated · neck · bodyweight · duration · unilateral
- **Stretch scaleni** — builtin-scalene-stretch · neck · bodyweight · duration · unilateral
- **Stretch cervicale in flessione** — builtin-neck-flexion-stretch · neck · bodyweight · duration · none
- **Rotazione cervicale dolce** — builtin-neck-rotation-stretch · neck · bodyweight · duration · unilateral
- **Stretch bicipite al muro** — builtin-biceps-wall-stretch · biceps · bodyweight · duration · unilateral
- **Stretch tricipite sopra la testa al muro** — builtin-triceps-overhead-wall · triceps · bodyweight · duration · unilateral
- **Stretch flessori dell'avambraccio** — builtin-forearm-flexor-stretch · gruppo non disponibile · bodyweight · duration · unilateral
- **Stretch estensori dell'avambraccio** — builtin-forearm-extensor-stretch · gruppo non disponibile · bodyweight · duration · unilateral
- **Stretch adduttori da seduto** — builtin-hip-adductor-seated · hips · bodyweight · duration · bilateral
- **Stretch adduttori in mezzo inginocchio** — builtin-adductor-half-kneeling · hips · bodyweight · duration · unilateral
- **Stretch tensore fascia lata al muro** — builtin-tfl-wall-stretch · hips · bodyweight · duration · unilateral
- **Stretch quadrato dei lombi in piedi** — builtin-quadratus-lumborum-stretch · core · bodyweight · duration · unilateral
- **Squadra Mézières supina con gambe al muro** — builtin-mezieres-supine-wall · gruppo non disponibile · bodyweight · duration · bilateral
- **Squadra Mézières da seduto** — builtin-mezieres-seated · gruppo non disponibile · bodyweight · duration · bilateral
- **Stretch flessori dell'anca in piedi** — builtin-hip-flexor-standing · hips · bodyweight · duration · unilateral
- **Stretch femorali con cinghia** — builtin-hamstring-strap · hamstrings · bodyweight · duration · unilateral

### Mobilità (28)

- **Open book da sdraiato** — builtin-open-book · back · bodyweight · reps · unilateral
- **Thread the needle** — builtin-thread-needle · back · bodyweight · reps · unilateral
- **Rotazione toracica da seduto** — builtin-thoracic-rotation-seated · back · bodyweight · reps · unilateral
- **Wall slide con lift-off** — builtin-wall-slide-liftoff · shoulders · bodyweight · reps · bilateral
- **Shoulder CARs** — builtin-shoulder-cars · shoulders · bodyweight · reps · unilateral
- **Hip CARs** — builtin-hip-cars · hips · bodyweight · reps · unilateral
- **Ankle CARs** — builtin-ankle-cars · calves · bodyweight · reps · unilateral
- **Adductor rock back** — builtin-adductor-rockback · hips · bodyweight · reps · unilateral
- **Mobilità dinamica femorali da supino** — builtin-hamstring-dynamic-floss · hamstrings · bodyweight · reps · unilateral
- **Flessione spalle al muro** — builtin-shoulder-flexion-wall · shoulders · bodyweight · reps · bilateral
- **Rotazione interna dell'anca da seduto** — builtin-hip-internal-rotation · hips · bodyweight · reps · unilateral
- **Rotazione esterna dell'anca da seduto** — builtin-hip-external-rotation · hips · bodyweight · reps · unilateral
- **Circonduzioni dei polsi** — builtin-wrist-circles · gruppo non disponibile · bodyweight · reps · bilateral
- **Oscillazioni di mobilità dei polsi** — builtin-wrist-rocks · gruppo non disponibile · bodyweight · reps · bilateral
- **Flessione del ginocchio assistita** — builtin-knee-flexion-mobility · quadriceps · bodyweight · reps · unilateral
- **Estensione del ginocchio da seduto** — builtin-knee-extension-mobility · quadriceps · bodyweight · reps · unilateral
- **Oscillazioni caviglia in affondo** — builtin-ankle-rocking · calves · bodyweight · reps · unilateral
- **Estensione toracica al muro** — builtin-thoracic-extension-wall · back · bodyweight · reps · bilateral
- **Mobilità cervicale controllata** — builtin-cervical-cars · neck · bodyweight · reps · none
- **Circonduzioni delle scapole** — builtin-scapular-circles · shoulders · bodyweight · reps · bilateral
- **Scapular wall slide** — builtin-scapular-wall-slide · shoulders · bodyweight · reps · bilateral
- **Cat-cow segmentale** — builtin-cat-cow-segmental · back · bodyweight · reps · none
- **Rock back in quadrupedia** — builtin-quadruped-rockback · hips · bodyweight · reps · bilateral
- **Sollevamento attivo gamba in 90/90** — builtin-hip-90-90-lift · hips · bodyweight · reps · unilateral
- **Transizioni attive 90/90** — builtin-hip-switches · hips · bodyweight · reps · none
- **Flessione spalle da supino** — builtin-shoulder-flexion-floor · shoulders · bodyweight · reps · bilateral
- **Angeli al muro** — builtin-wall-angel · shoulders · bodyweight · reps · bilateral
- **Spostamenti laterali Cossack assistiti** — builtin-cossack-shift · hips · bodyweight · reps · bilateral

### Respirazione (10)

- **Respirazione diaframmatica supina** — builtin-breathing-supine-diaphragmatic · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione diaframmatica da seduto** — builtin-breathing-seated-diaphragmatic · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione diaframmatica prona** — builtin-breathing-prone-diaphragmatic · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione costale laterale** — builtin-breathing-lateral-costal · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione a 360 gradi** — builtin-breathing-360 · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione in posizione 90/90** — builtin-breathing-90-90 · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione con labbra socchiuse** — builtin-breathing-pursed-lips · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Box breathing a ritmo confortevole** — builtin-breathing-box · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione con espirazione prolungata** — builtin-breathing-long-exhale · gruppo non disponibile · attrezzatura non classificabile · duration · none
- **Respirazione lenta controllata** — builtin-breathing-slow-controlled · gruppo non disponibile · attrezzatura non classificabile · duration · none

## Duplicati e copertura

Non sono stati introdotti nuovi titoli o alias normalizzati in collisione tra ID distinti: 0 collisioni nel catalogo proposto. Le varianti richieste già presenti non sono state replicate. Tra queste: Goblet squat, Bulgarian split squat, Hip thrust, stacco rumeno, macchina abduttori, Chest press, rematore con supporto al petto, plank, side plank, dead bug, bird dog, Face pull e Chin tuck.

Sono stati aggiunti i movimenti mancanti elencati nella richiesta, incluso Leg press orizzontale mantenendo l'ID storico `builtin-leg-press`, e Leg press a 45° come nuovo ID. “Split squat” indica la variante statica a piede posteriore a terra; non duplica lo squat bulgaro. Farmer's walk usa durata e carico come misura del trasporto, senza introdurre distanza o cardio. Y-T-W è una ripetizione del ciclo, non tre prestazioni distinte.

Le squadre Mézières sono classificate come stretching globale a durata e descritte come posizioni, senza attribuzioni terapeutiche. Le dieci proposte respiratorie usano solo durata, sono non lateralizzate e non richiedono apnee; le pause del box breathing sono facoltative e brevi.

## Correzioni ereditate dalla fase 1

- Le quattro correzioni di lateralità riportate sopra riflettono la definizione di unità registrabile della UI.
- `builtin-leg-press` è specificato come variante orizzontale per dare una forma univoca al record generico, conservando ID e alias “Leg press”. Il movimento a 45° ha ID distinto.
- Nessun record storico è cancellato, accorpato o riutilizzato. Gli alias dei possibili duplicati semantici preesistenti rimangono associati ai record originali per preservare ricerca e identità.

## Tassonomia raccomandata, fuori dalla proposta validabile

1. Aggiungere `forearms` e `adductors` come gruppi muscolari localizzati, con etichette italiane e aggiornamento di filtri, selettori, form, dettagli e backup. Oggi i record per avambraccio e polsi hanno il gruppo vuoto per non attribuire falsamente i bicipiti; quelli per adduttori usano `hips`. La limitazione è esplicita e reversibile.
2. Aggiungere `resistance_band`, `kettlebell`, `pull_up_bar`, `parallel_bars`, `bench`, `stick` e `suspension_trainer` all'attrezzatura. Per ora elastici e kettlebell hanno stringa vuota, evitando di filtrarli come cavi o manubri; i nomi e le istruzioni dichiarano l'attrezzo. Una futura estensione deve aggiornare labels, filtri, form, query, backup e dati builtin con migrazione/catalog version esplicita.
3. Valutare un gruppo “globale/nessuno” per stretching globale e respirazione; fino ad allora il gruppo vuoto evita un falso gruppo anatomico.

## Compatibilità e impatto

- Tutti i 99 ID v4 sono conservati. I nuovi ID hanno prefisso `builtin-` e non collidono con gli ID esistenti.
- Le modifiche sono soltanto proposte. Integrazione nel seed v5 dovrà avvenire tramite migrazione ufficiale separata, preservando override e configurazioni per ID e snapshot storici.
- La specificazione del nome e dell'esecuzione non riscrive la sessione storica. Un override utente sul builtin deve continuare a vincere secondo la normale precedenza dell'app.
- Gruppo primario vuoto per respirazione e fallback tassonomici non impediscono validazione del modello, ma riducono la qualità dei filtri attuali. La prossima fase dovrà decidere se prima ampliare tassonomia o accettare questa limitazione temporanea.

## Risultati della validazione

- Numero proposto: 220; 99 record iniziali, 121 nuovi.
- ID: unicità verificata; sovrapposizioni dei nuovi ID con il catalogo storico: 0.
- Titoli/alias: nessuna collisione normalizzata tra ID distinti.
- Valori tipo, tracking e lateralità sono quelli degli enum correnti. I valori gruppo/attrezzatura appartengono alle label esistenti oppure sono vuoti come descritto.
- Ogni nuovo record ha tre istruzioni, due errori comuni e alias di ricerca distinti dal titolo. Gli errori sono adattati a tipologia, distretto e modalità di esecuzione; una revisione editoriale umana può rifinire le varianti meno comuni prima dell’integrazione.
- JSON sottoposto allo schema reale di backup e ai validatori di profilo e serie nel browser, sui due motori disponibili.

## File prodotti

- `builtin-exercise-catalog-phase-2.json` — catalogo proposto completo.
- `builtin-exercise-catalog-phase-2-new.json` — soli nuovi record.
- `builtin-exercise-catalog-phase-2.md` — questo report.
