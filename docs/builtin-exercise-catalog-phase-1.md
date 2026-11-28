# Catalogo builtin · Fase 1 di normalizzazione

Questa proposta revisiona tutti i 99 record del catalogo v4. I 99 ID, l'origine builtin, i timestamp dello snapshot e i riferimenti ai media sono conservati. Il JSON è una proposta editoriale separata dal seed. La versione di riferimento resta 4 e tutti i record mantengono lo stato originario.

[Snapshot v4 di partenza](builtin-exercise-catalog-v4.json) · [Proposta normalizzata](builtin-exercise-catalog-phase-1.json)

## Regole di classificazione

- **Tipologia.** Identifica lo scopo prevalente riportato nella scheda. Forza include anche il controllo del tronco sotto carico corporeo. Mobilità include l'esplorazione di un movimento o una posizione articolare. Stretching identifica la tenuta orientata all'allungamento. La tenuta in squat profondo resta mobilità anche con tracking a tempo. Le quattro tipologie e la tassonomia effettivamente usata nel JSON sono quelle del dominio corrente.
- **Gruppo principale e secondari.** Il gruppo principale rappresenta il bersaglio prevalente o la regione del gesto nelle schede di mobilità. I secondari includono i contributi direttamente utili alla ricerca. Gli array vuoti rimangono validi per movimenti locali. I 12 gruppi correnti coprono questa proposta. Per esempio, i glutei rimangono il gruppo principale dell'abduzione d'anca alla macchina. Il gruppo polpacci serve anche come raggruppamento della mobilità di caviglia. Gli stabilizzatori generici della postura sono facoltativi.
- **Attrezzatura.** Il campo singolo conserva lo strumento principale. Bilanciere, manubri, macchina e cavi identificano la resistenza. Il foam roller identifica un supporto con funzione specifica. Corpo libero descrive movimenti senza resistenza esterna. Sbarra, parallele, parete, panca e rialzo sono indicati nelle istruzioni dove necessari. I sei valori usati nella proposta restano quelli del catalogo corrente.
- **Tracking.** Il gesto dinamico a corpo libero usa `reps`. Il gesto dinamico con carico esterno usa `reps_weight`. Una tenuta senza carico usa `duration`. `duration_weight` è riservato a una tenuta con carico esplicitamente previsto dalla variante, assente dai 99 record. Esercizi che ammettono sovraccarico, come trazioni e dip, conservano una descrizione a corpo libero e propongono `reps` per la variante base.
- **Lateralità.** `bilateral` indica un'unica esecuzione con due arti che lavorano insieme, anche con due manubri. `unilateral` indica esecuzioni registrabili separatamente con un criterio stabile per il lato. `none` indica un gesto del tronco o una postura globale oppure un ciclo unico senza prestazioni distinte per lato. I due sensi di un cerchio descrivono la direzione del gesto. La mobilità 90/90 usa come singola ripetizione il ciclo verso entrambi i lati. Bird dog e Dead bug usano invece la gamba che si estende per identificare la diagonale. Analogamente, Affondi e Step-up usano la gamba che guida, il Pallof press usa il lato rivolto alla carrucola e il plank laterale usa il lato di appoggio.
- **Testi.** Il nome rende riconoscibile la variante, con termini italiani o prestiti comuni. La descrizione chiarisce finalità e caratteristiche. Le istruzioni distinguono posizione, gesto e ritorno o tenuta. Gli errori descrivono compensi osservabili. Gli alias sono sinonimi o nomi inglesi ricercabili. I titoli rinominati restano ricercabili e gli alias identici al titolo sono rimossi. Le note sui lati spiegano la modalità proposta per le nuove configurazioni. In una scheda già salvata valgono modalità, lati e unità già configurati.

## Duplicati semantici e record canonici

Le voci seguenti condividono lo stesso gesto nelle schede v4 o nella sua interpretazione più probabile. Il JSON mantiene tutti i record attivi. Gli alias in questa tabella indicano il consolidamento proposto **dopo l'approvazione**, quando le schede di provenienza potranno eventualmente essere archiviate senza cancellarle.

| Record canonico proposto | Record sovrapposti | Alias da consolidare e motivazione |
| --- | --- | --- |
| `builtin-half-kneeling-hip-flexor-stretch` | `builtin-hip-flexor-stretch` | «Stretching flessori dell'anca», «Hip flexor stretch», «Stretching dell’ileopsoas». Entrambe le schede descrivono un affondo con un ginocchio a terra e l'anca posteriore in allungamento. |
| `builtin-chest-wall-stretch` | `builtin-chest-stretch` | «Stretching pettorale», «Pectoral stretch», «Stretching pettorale monolaterale». Stesso avambraccio in appoggio e rotazione del tronco. La scheda generica ammette anche un altro supporto verticale stabile. |
| `builtin-overhead-triceps-stretch` | `builtin-triceps-stretch` | «Stretching tricipiti», «Triceps stretch». Stessa posizione del braccio sopra la testa, con gomito piegato e mano opposta di assistenza. |
| `builtin-standing-calf-wall-stretch` | `builtin-calf-stretch` | «Stretching polpacci», «Calf stretch», «Stretching polpacci al muro». Entrambe le schede usano parete, gamba posteriore e tallone a terra. La scheda generica lascia aperta la posizione del ginocchio. La proposta la allinea alla variante a ginocchio disteso. |
| `builtin-figure-four-glute-stretch` | `builtin-glute-stretch`, `builtin-piriformis-stretch` | «Stretching glutei», «Glute stretch», «Stretching piriforme», «Piriformis stretch». Tutte e tre le schede incrociano una caviglia e avvicinano la coscia di supporto al tronco. I nomi indicano enfasi diverse con lo stesso gesto descritto. |
| `builtin-standing-quadriceps-stretch` | `builtin-quadriceps-stretch` | «Stretching quadricipiti», «Quadriceps stretch». La scheda generica descrive già il tallone verso il gluteo e la caviglia afferrata dietro il corpo. La posizione in piedi è l'impostazione proposta da confermare prima del consolidamento. |
| `builtin-standing-hamstring-stretch` | `builtin-hamstring-stretch` | «Stretching femorali», «Hamstring stretch». Il record generico descrive una gamba avanti e l'inclinazione del busto. La posizione in piedi è una scelta editoriale plausibile. Verificare prima del consolidamento perché il testo v4 lascia aperta anche la posizione seduta. |

Le denominazioni alternative in inglese e italiano restano alias. Per esempio, «Flessioni sulle braccia» e «Push-up» cercano lo stesso record. Anche l'alias identico a «Pallof press» è ridondante, mentre «Spinta antirotazione al cavo» aggiunge una chiave di ricerca.

**Varianti da tenere distinte**

- Polpacci al muro a ginocchio disteso e soleo al muro a ginocchio piegato cambiano la posizione del ginocchio. Anche i calf raise alla macchina in piedi e da seduto offrono configurazioni distinte. [Studio sulle posizioni di caviglia e ginocchio](https://pmc.ncbi.nlm.nih.gov/articles/PMC6402278/) · [Kinoshita et al., calf raise in piedi e da seduti](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2023.1272106/full)
- Leg curl seduto e prono cambiano la flessione dell'anca. [Maeo et al., confronto fra leg curl seduto e prono](https://pubmed.ncbi.nlm.nih.gov/33009197/)
- Panca piana e inclinata cambiano l'orientamento del tronco. Manubri e bilanciere cambiano il vincolo tra le mani. Lat machine con barra e presa neutra cambiano l'impugnatura.
- Nell'affondo, nello squat bulgaro e nello step-up cambiano passo, rialzo e appoggi. Il Couch stretch si distingue dall'affondo sui flessori dell'anca per il piede posteriore rialzato. Figura quattro da seduto e da supino usano appoggi diversi. Anche quadricipiti sul fianco e femorali da seduto o supini conservano le impostazioni della variante.
- Pettorale monolaterale al muro, pettorali agli stipiti o all'angolo e apertura da supino sul rullo offrono posizioni e appoggi diversi. Gli appoggi alla panca, a una struttura da afferrare e alla parete distinguono le tre schede dei dorsali. La denominazione della variante specifica il requisito.

Un eventuale consolidamento può trasferire gli alias al canonico e archiviare i record secondari usando il meccanismo esistente di catalogo. Le configurazioni e le sessioni devono mantenere gli ID originari. Il record archiviato rimane risolvibile per ID, mentre il picker lo esclude dalle nuove selezioni. Prima di applicare questa scelta occorre verificare dettaglio diretto, configurazioni esistenti, duplicazione delle schede, restore e visibilità degli override dei record che verrebbero archiviati. Il JSON di questa fase conserva separatamente gli alias dei record ancora attivi. [Risoluzione e selezione nel catalogo](../src/apis/exercise.ts) · [Migrazioni e archiviazione](../src/db/catalog-migrations.ts)

## Tassonomia per l'ampliamento

| Voce valutata | Decisione proposta | Motivazione e ricaduta |
| --- | --- | --- |
| Adduttori | Aggiungere quando arrivano esercizi mirati | Serve un gruppo filtrabile per adduzione d'anca e stretching dell'interno coscia. Il gruppo «Anche» resta utile per la mobilità generale. |
| Avambracci | Aggiungere quando arrivano esercizi mirati | Un gruppo dedicato distingue presa, flessione ed estensione del polso dalla funzione del gruppo «Bicipiti». |
| Elastici | Aggiungere quando usati come resistenza principale | La disponibilità di elastici è un criterio di filtro e differisce dai cavi. Il tracking della singola variante deve considerare come si registra il carico con il modello disponibile, senza rappresentare come chilogrammi un valore sconosciuto. |
| Kettlebell | Aggiungere quando presente nel movimento di partenza | La distinzione rende filtrabili le schede con attrezzo dedicato e chiarisce quale peso usare. |
| Sbarra | Valutare come requisito separato | Trazioni e sollevamento ginocchia la richiedono pur usando il peso del corpo. Inserirla direttamente nel campo singolo sposterebbe questi esercizi fuori dal filtro «Corpo libero». |
| Parallele | Valutare come requisito separato | Stesso criterio per i dip. Il supporto richiesto e la resistenza corporea sono informazioni utili entrambe. |
| Panca | Mantenere nelle istruzioni per ora | Molte schede la combinano con manubri o bilanciere. Un valore singolo «Panca» farebbe perdere l'attrezzo principale nei filtri. |
| Bastone | Aggiungere solo con varianti che lo richiedono davvero | Per un appoggio facoltativo è sufficiente il testo. Per una serie di movimenti di mobilità con bastone indispensabile ha senso renderlo filtrabile. |
| Suspension trainer | Aggiungere quando arrivano movimenti dedicati | L'ancoraggio vincola l'esecuzione di tutta la variante. Si può renderlo filtrabile se serve selezionare gli esercizi per attrezzatura disponibile. |

Per i nuovi valori di gruppo o attrezzatura, lo schema attuale accetta stringhe. Servono label in italiano e verifiche di filtri, selettori del form, dettagli, backup e ricerca. Gli ID esistenti dei gruppi e dell'attrezzatura restano validi. Un futuro campo multivalore per accessori richiederebbe la revisione esplicita di entità, override, filtri, indici, backup e retrocompatibilità prima di decidere il versionamento. Il JSON di questa fase usa soltanto i valori correnti. [Label e valori correnti](../src/constants/exercise.ts) · [Filtri](../src/components/shared/ExerciseFiltersSheet.tsx) · [Schema di backup](../src/schemas/backup.ts)

## Compatibilità e applicazione futura

- L'override utente è applicato per campo sul record base builtin. Un'eventuale migrazione deve aggiornare soltanto i campi base autorizzati per ID, lasciando integri gli override anche quando un nuovo valore base coincide. Gli array personalizzati di istruzioni e alias sostituiscono i corrispondenti array base. La preservazione dei vecchi titoli con alias riguarda quindi la scheda base. [Risoluzione degli override](../src/db/exercise-resolution.ts)
- Le configurazioni esistenti persistono tracking, lato e set. I default del catalogo servono alla creazione di una configurazione. Il default unilaterale crea inizialmente una serie con entrambi i lati previsti. Riconfigurare una scheda esistente resta una scelta esplicita. Ripetizioni aggregate, ripetizioni per lato e secondi mantengono unità e significati distinti. [Creazione del profilo predefinito](../src/domain/exercise-series.ts)
- Le sessioni conservano i risultati e lo snapshot del profilo programmato. Una nuova sessione copia anche il nome attualmente effettivo dal catalogo e usa il profilo già salvato nella configurazione. Il dettaglio durante l'allenamento legge istruzioni e media dal catalogo per ID. Una modifica futura dei testi può quindi essere visibile anche quando la schermata di registrazione usa ancora il tracking precedente. La distinzione tra gesto e modalità di registrazione va verificata in una scheda v4 già attiva, in particolare per tenute, alternati e voci passate da `none` a `unilateral`. [Snapshot](../src/apis/session-snapshot.ts) · [Dettagli in sessione](../src/pages/WorkoutSession/SessionExerciseDetails.tsx)
- Il carry-over richiede la compatibilità di configurazione, serie, tracking e lato. Se un utente decide di cambiare profilo, servono i controlli già previsti dal dominio. Trasferire riferimenti da un ID secondario a quello canonico potrebbe cambiare il significato dei risultati e invalidare gli abbinamenti, quindi la proposta mantiene tutti i riferimenti. [Policy di carry-over](../src/apis/session-snapshot.ts)

## Distribuzione prima e dopo

Ogni tabella conta i 99 record attivi, compresi i candidati al consolidamento. Il gruppo conta il solo valore principale.

### Tipologia

| Valore | v4 | Proposta |
| --- | ---: | ---: |
| Forza `strength` | 56 | 56 |
| Stretching `stretching` | 31 | 31 |
| Mobilità `mobility` | 12 | 12 |
| Respirazione `breathing` | 0 | 0 |

### Gruppo muscolare principale

| Valore | v4 | Proposta |
| --- | ---: | ---: |
| Schiena `back` | 15 | 15 |
| Petto `chest` | 13 | 13 |
| Quadricipiti `quadriceps` | 10 | 10 |
| Spalle `shoulders` | 10 | 10 |
| Core `core` | 9 | 9 |
| Glutei `glutes` | 8 | 8 |
| Femorali `hamstrings` | 8 | 8 |
| Anche `hips` | 6 | 6 |
| Polpacci `calves` | 6 | 6 |
| Tricipiti `triceps` | 6 | 6 |
| Bicipiti `biceps` | 5 | 5 |
| Collo `neck` | 3 | 3 |

### Attrezzatura

| Valore | v4 | Proposta |
| --- | ---: | ---: |
| Corpo libero `bodyweight` | 51 | 51 |
| Manubri `dumbbell` | 17 | 17 |
| Macchina `machine` | 11 | 11 |
| Bilanciere `barbell` | 9 | 9 |
| Cavi `cable` | 9 | 9 |
| Foam roller `foam_roller` | 2 | 2 |

### Tracking predefinito

| Valore | v4 | Proposta |
| --- | ---: | ---: |
| Ripetizioni e carico `reps_weight` | 53 | 46 |
| Ripetizioni `reps` | 13 | 19 |
| Durata `duration` | 33 | 34 |
| Durata e carico `duration_weight` | 0 | 0 |

### Lateralità predefinita

| Valore | v4 | Proposta |
| --- | ---: | ---: |
| Nessuna `none` | 89 | 11 |
| Unilaterale `unilateral` | 7 | 36 |
| Bilaterale `bilateral` | 3 | 52 |

| Copertura | v4 | Proposta |
| --- | ---: | ---: |
| Record con muscoli secondari valorizzati | 68 | 68 |
| Alias complessivi | 99 | 245 |
| Video | 1 | 1 |
| Immagini | 0 | 0 |

La rilettura corregge il conteggio dell'assessment iniziale. Sono sette i record di forza a corpo libero che partono da `reps_weight`. La proposta li porta a `reps` e cambia inoltre la Tenuta in squat profondo da `reps` a `duration`.

## Verifiche

- I 99 record passano lo schema degli esercizi del backup ZIP v7. Il dominio genera e convalida una configurazione predefinita per ciascuno in Chromium e WebKit.
- Il confronto con v4 conferma ordine, insieme degli ID, tipo, gruppo principale, attrezzatura, origine, timestamp e metadati dei media. Sono stati verificati i termini di ricerca normalizzati e la ricercabilità esatta dei titoli rinominati. Le distribuzioni di base e proposta sommano entrambe a 99 per dimensione.
- Build con type checking e lint superati. Vitest registra 314 esecuzioni passate, zero fallite e zero saltate. La validazione della proposta usa lo schema e le funzioni pure del dominio, senza scrivere nel database.

## Revisione per esercizio

Il profilo riporta tutti i sei attributi revisionati. Le tabelle mostrano i valori precedenti e proposti per ogni campo modificato.

Aggiornamenti su 30 titoli, 8 tracking, 78 lateralità e 3 liste di muscoli secondari. Tipologia, gruppo principale e attrezzatura sono confermati per tutti i record.

<details>
<summary>Mobilità anche 90/90 · builtin-90-90-hip</summary>

**Profilo proposto** · Mobilità · Anche · secondari Glutei · Corpo libero · Ripetizioni · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di mobilità per i muscoli delle anche. Siediti con entrambe le ginocchia piegate a circa 90 gradi. Ruota le anche cambiando lato. Usa le mani come supporto se necessario.» | «Transizione a terra per la rotazione delle anche. Una ripetizione comprende il passaggio verso entrambi i lati e il ritorno alla posizione di partenza.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con entrambe le ginocchia piegate a circa 90 gradi» · «Ruota le anche cambiando lato» · «Usa le mani come supporto se necessario» | «Siediti con i piedi distanti e le ginocchia piegate. Usa le mani come appoggio se serve.» · «Porta entrambe le ginocchia da un lato, formando due angoli vicini a 90 gradi.» · «Passa con controllo dall'altro lato e torna nella posizione iniziale per contare una ripetizione.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare le ginocchia» · «Perdere controllo del movimento» | «Spingere le ginocchia verso il pavimento con le mani» · «Lasciare cadere le gambe da un lato con slancio» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «90/90 hip mobility» | «90/90 hip mobility» · «Rotazioni delle anche 90/90» · «90/90 hip switches» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Mobilità caviglia al muro · builtin-ankle-mobility</summary>

**Profilo proposto** · Mobilità · Polpacci · secondari vuoti · Corpo libero · Ripetizioni · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di mobilità per i polpacci. Posiziona un piede davanti al muro. Avvicina il ginocchio al muro mantenendo il tallone a terra. Ritorna lentamente.» | «Mobilità dinamica della caviglia in appoggio. La distanza dalla parete rende riconoscibile l'ampiezza del gesto per ciascun lato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Posiziona un piede davanti al muro» · «Avvicina il ginocchio al muro mantenendo il tallone a terra» · «Ritorna lentamente» | «Metti un piede davanti al muro con tallone e avampiede a terra.» · «Porta il ginocchio verso il muro seguendo la direzione delle dita del piede.» · «Ritorna senza spostare il piede e registra il lato della caviglia anteriore.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare il tallone» · «Far collassare il piede» | «Sollevare il tallone per toccare la parete» · «Far deviare il ginocchio verso l'interno» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Knee to wall ankle mobility» | «Knee to wall ankle mobility» · «Ginocchio al muro» · «Knee to wall» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Curl con bilanciere · builtin-barbell-curl</summary>

**Profilo proposto** · Forza · Bicipiti · secondari vuoti · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Curl bilanciere» | «Curl con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i bicipiti. Tieni i gomiti vicino al busto. Fletti i gomiti sollevando il bilanciere. Scendi lentamente.» | «Flessione dei gomiti in piedi con bilanciere. La presa supina e la barra comune fanno lavorare le due braccia insieme.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Tieni i gomiti vicino al busto» · «Fletti i gomiti sollevando il bilanciere» · «Scendi lentamente» | «Afferra il bilanciere con i palmi in alto e tieni i gomiti lungo i fianchi.» · «Solleva la barra flettendo i gomiti e mantieni fermo il busto.» · «Riabbassa la barra con controllo fino a distendere le braccia.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Oscillare il tronco» · «Piegare i polsi» | «Spingere il bacino in avanti per avviare il curl» · «Sollevare i gomiti per completare la ripetizione» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Barbell curl» | «Curl bilanciere» · «Barbell curl» · «Curl bicipiti con bilanciere» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Rematore con bilanciere · builtin-barbell-row</summary>

**Profilo proposto** · Forza · Schiena · secondari Bicipiti, Spalle, Core · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Rematore bilanciere» | «Rematore con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Inclina il busto flettendo le anche. Tira il bilanciere verso l’addome. Abbassalo senza muovere il tronco.» | «Tirata orizzontale con busto inclinato. L'appoggio è sui piedi e il tronco stabilizza la posizione mentre la schiena muove il carico.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Inclina il busto flettendo le anche» · «Tira il bilanciere verso l’addome» · «Abbassalo senza muovere il tronco» | «Fletti le anche e porta il busto in avanti con la barra sotto le spalle.» · «Tira i gomiti indietro portando la barra verso l'addome.» · «Distendi le braccia mantenendo la stessa inclinazione del busto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Arrotondare la schiena» · «Usare slancio» | «Raddrizzare il busto a ogni tirata» · «Lasciare cadere la barra nella discesa» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Barbell row» | «Rematore bilanciere» · «Barbell row» · «Bent-over barbell row» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Panca piana con bilanciere · builtin-bench-press</summary>

**Profilo proposto** · Forza · Petto · secondari Tricipiti, Spalle · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Panca piana bilanciere» | «Panca piana con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Descrizione | «Esercizio di forza per i pettorali. Sdraiati con piedi stabili e scapole addotte. Abbassa il bilanciere al petto con controllo. Spingi verso l’alto.» | «Spinta orizzontale per i pettorali con carico condiviso tra le due mani. La panca offre un appoggio stabile al tronco.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con piedi stabili e scapole addotte» · «Abbassa il bilanciere al petto con controllo» · «Spingi verso l’alto» | «Sdraiati con i piedi stabili e afferra la barra con i polsi sopra gli avambracci.» · «Abbassa la barra verso il petto con controllo, tenendo i gomiti sotto la presa.» · «Spingi verso l'alto mantenendo spalle e glutei appoggiati.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Rimbalzare sul petto» · «Sollevare i glutei» | «Far rimbalzare la barra sul petto» · «Sollevare i glutei dalla panca durante la spinta» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Barbell bench press» | «Panca piana bilanciere» · «Barbell bench press» · «Bench press» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching soleo al muro · builtin-bent-knee-calf-stretch</summary>

**Profilo proposto** · Stretching · Polpacci · secondari vuoti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i polpacci. Porta un piede indietro. Piega leggermente il ginocchio posteriore mantenendo il tallone a terra. Mantieni la tensione.» | «Allungamento del polpaccio al muro con ginocchio posteriore flesso. È la variante a ginocchio piegato della tenuta per il polpaccio.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Porta un piede indietro» · «Piega leggermente il ginocchio posteriore mantenendo il tallone a terra» · «Mantieni la tensione» | «Appoggia le mani al muro e porta il piede del lato da allungare dietro di te.» · «Piega leggermente il ginocchio posteriore tenendo il tallone a terra.» · «Mantieni la tensione moderata e registra il lato della gamba posteriore.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare il tallone» · «Forzare la caviglia» | «Distendere il ginocchio posteriore durante la tenuta» · «Sollevare il tallone per avvicinarsi alla parete» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Soleus stretch» | «Soleus stretch» · «Stretching polpaccio a ginocchio piegato» · «Bent-knee calf stretch» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Bird dog · builtin-bird-dog</summary>

**Profilo proposto** · Forza · Core · secondari Glutei, Schiena, Spalle · Corpo libero · Ripetizioni · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Tracking predefinito | «reps_weight» | «reps» | La variante descrive un gesto dinamico a corpo libero. Il carico esterno resta facoltativo in una configurazione esplicita. |
| Lateralità predefinita | «none» | «unilateral» | L'estensione è diagonale. Il lato della gamba in movimento permette di registrare le due diagonali separatamente. |
| Descrizione | «Esercizio di forza per i muscoli del tronco. Parti in quadrupedia. Estendi braccio e gamba opposti. Ritorna senza ruotare il bacino.» | «Esercizio di stabilità del tronco in quadrupedia. L'estensione di una coppia di arti opposti mette alla prova il controllo del bacino.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti in quadrupedia» · «Estendi braccio e gamba opposti» · «Ritorna senza ruotare il bacino» | «Appoggia le mani sotto le spalle e le ginocchia sotto le anche.» · «Estendi un braccio e la gamba opposta senza cambiare l'orientamento del bacino.» · «Riporta gli appoggi a terra con controllo. Registra il lato della gamba che si estende.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare troppo la gamba» · «Ruotare il tronco» | «Ruotare il bacino verso la gamba sollevata» · «Alzare la gamba inarcando la zona lombare» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Bird dog» | «Estensione controlaterale in quadrupedia» · «Quadruped opposite arm and leg raise» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Squat bulgaro · builtin-bulgarian-split-squat</summary>

**Profilo proposto** · Forza · Quadricipiti · secondari Glutei, Core · Manubri · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di forza per i quadricipiti. Appoggia il piede posteriore su un rialzo. Piega la gamba anteriore. Risali spingendo sul piede anteriore.» | «Squat in appoggio asimmetrico con il piede posteriore su un rialzo. La gamba anteriore sostiene la parte principale del lavoro.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia il piede posteriore su un rialzo» · «Piega la gamba anteriore» · «Risali spingendo sul piede anteriore» | «Tieni i manubri lungo i fianchi e appoggia il piede posteriore su un rialzo stabile.» · «Piega la gamba anteriore mantenendo tutto il piede a terra.» · «Risali spingendo sul piede anteriore e registra la serie per quel lato.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Perdere equilibrio» · «Spingere soprattutto con la gamba posteriore» | «Spingersi soprattutto con il piede posteriore» · «Far cedere verso l'interno il ginocchio anteriore» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Bulgarian split squat» | «Bulgarian split squat» · «Split squat con piede posteriore rialzato» · «Rear-foot-elevated split squat» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Curl ai cavi · builtin-cable-curl</summary>

**Profilo proposto** · Forza · Bicipiti · secondari vuoti · Cavi · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i bicipiti. Afferra il cavo basso. Fletti i gomiti mantenendoli stabili. Rilascia lentamente.» | «Flessione simultanea dei gomiti contro la trazione di un cavo basso. La barra permette di usare entrambe le mani nello stesso gesto.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra il cavo basso» · «Fletti i gomiti mantenendoli stabili» · «Rilascia lentamente» | «Collega una barra al cavo basso e afferrala con i palmi verso l'alto.» · «Fletti i gomiti mantenendo ferme le braccia vicino al busto.» · «Ritorna con controllo fino a estendere le braccia.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Usare il busto» · «Sollevare i gomiti» | «Arretrare con il busto per tirare la barra» · «Lasciare che il cavo trascini giù le mani» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Cable curl» | «Cable curl» · «Curl al cavo basso» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Croci ai cavi · builtin-cable-fly</summary>

**Profilo proposto** · Forza · Petto · secondari Spalle · Cavi · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i pettorali. Afferra le maniglie con busto stabile. Avvicina le mani ad arco. Ritorna controllando i cavi.» | «Chiusura delle braccia per i pettorali usando due cavi. La trazione laterale accompagna il gesto ad arco anche vicino alla chiusura.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra le maniglie con busto stabile» · «Avvicina le mani ad arco» · «Ritorna controllando i cavi» | «Afferra le due maniglie e trova un appoggio stabile con i piedi sfalsati.» · «Avvicina le mani davanti al petto conservando una leggera flessione dei gomiti.» · «Riapri le braccia finché riesci a mantenere il controllo delle spalle.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciare il busto» · «Trasformare il gesto in una spinta» | «Piegare ed estendere i gomiti come in una spinta» · «Oscillare con il busto per muovere le maniglie» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Cable crossover» | «Cable crossover» · «Cable fly» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Kickback al cavo · builtin-cable-kickback</summary>

**Profilo proposto** · Forza · Glutei · secondari Femorali, Core · Cavi · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di forza per i glutei. Fissa la cavigliera al cavo basso. Estendi l’anca mantenendo il bacino stabile. Ritorna lentamente.» | «Estensione dell'anca al cavo basso con cavigliera. Una gamba lavora mentre l'altra sostiene il corpo.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Fissa la cavigliera al cavo basso» · «Estendi l’anca mantenendo il bacino stabile» · «Ritorna lentamente» | «Fissa la cavigliera, afferra un appoggio e porta il peso sul piede di sostegno.» · «Porta indietro la gamba collegata al cavo senza girare il bacino.» · «Riporta la gamba in avanti lentamente e registra il lato della cavigliera.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare il bacino» · «Inarcare la schiena» | «Aprire il bacino verso la gamba in movimento» · «Inarcare la schiena per aumentare l'ampiezza» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Cable glute kickback» | «Cable glute kickback» · «Estensione d'anca al cavo» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Alzata laterale al cavo · builtin-cable-lateral-raise</summary>

**Profilo proposto** · Forza · Spalle · secondari vuoti · Cavi · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Alzate laterali ai cavi» | «Alzata laterale al cavo» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di forza per i muscoli delle spalle. Afferra il cavo basso. Solleva il braccio lateralmente. Ritorna controllando la tensione.» | «Sollevamento laterale di un braccio contro un cavo basso. La maniglia singola consente di gestire il carico separatamente per lato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra il cavo basso» · «Solleva il braccio lateralmente» · «Ritorna controllando la tensione» | «Mettiti di fianco alla carrucola bassa e afferra la maniglia con la mano più lontana.» · «Solleva lateralmente il braccio con il gomito morbido fino a circa l'altezza della spalla.» · «Riabbassa la maniglia senza inclinarti e registra il lato del braccio attivo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inclinare il busto» · «Strattonare il cavo» | «Sollevare la spalla verso l'orecchio per finire la salita» · «Accompagnare la maniglia con uno slancio del busto» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Cable lateral raise» | «Alzate laterali ai cavi» · «Cable lateral raise» · «Alzata laterale monolaterale al cavo» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching polpacci · builtin-calf-stretch</summary>

**Profilo proposto** · Stretching · Polpacci · secondari vuoti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i polpacci. Appoggia le mani al muro e porta un piede indietro. Mantieni il tallone a terra. Sposta il peso in avanti.» | «Allungamento al muro del polpaccio della gamba posteriore. La posizione prevede il ginocchio posteriore disteso e il tallone a terra.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia le mani al muro e porta un piede indietro» · «Mantieni il tallone a terra» · «Sposta il peso in avanti» | «Appoggia le mani al muro e porta indietro la gamba da allungare.» · «Tieni il ginocchio posteriore disteso e sposta gradualmente il peso in avanti.» · «Mantieni la posizione senza sollevare il tallone posteriore e registra quel lato.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare il tallone» · «Ruotare il piede» | «Ruotare il piede posteriore verso l'esterno» · «Piegare il ginocchio posteriore durante la tenuta» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Calf stretch» | «Calf stretch» · «Stretching polpaccio a gamba distesa» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Gatto-mucca · builtin-cat-cow</summary>

**Profilo proposto** · Mobilità · Schiena · secondari Core · Corpo libero · Ripetizioni · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di mobilità per i muscoli del dorso. Parti in quadrupedia. Alterna flessione ed estensione della colonna. Coordina il movimento con il respiro.» | «Mobilità della colonna in quadrupedia attraverso un ciclo di flessione ed estensione. Il bacino e il torace accompagnano il movimento.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti in quadrupedia» · «Alterna flessione ed estensione della colonna» · «Coordina il movimento con il respiro» | «Mettiti in quadrupedia con le mani sotto le spalle e le ginocchia sotto le anche.» · «Arrotonda la schiena portando gradualmente il bacino in retroversione.» · «Inverti il movimento aprendo il torace e torna alla posizione iniziale per completare il ciclo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare il collo» · «Muoversi a scatti» | «Muovere solo il collo lasciando ferma la schiena» · «Forzare l'estensione tutta nella zona lombare» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Cat cow» | «Cat cow» · «Cat-cow stretch» · «Mobilità della colonna in quadrupedia» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching pettorale all’angolo · builtin-chest-corner-stretch</summary>

**Profilo proposto** · Stretching · Petto · secondari Spalle · Corpo libero · Durata · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di allungamento per i pettorali. Posiziona gli avambracci sulle due pareti. Avanza lentamente verso l’angolo. Mantieni la tensione moderata.» | «Allungamento simultaneo dei pettorali all'angolo di una stanza. Le due pareti offrono un appoggio simmetrico agli avambracci.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Posiziona gli avambracci sulle due pareti» · «Avanza lentamente verso l’angolo» · «Mantieni la tensione moderata» | «Mettiti davanti all'angolo e appoggia un avambraccio su ciascuna parete.» · «Avvicina il torace all'angolo fino a sentire una tensione moderata.» · «Mantieni gli appoggi stabili e respira durante la tenuta.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Forzare le spalle» | «Spingere il bacino avanti inarcando la schiena» · «Sollevare i gomiti oltre l'altezza che riesci a controllare» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Corner pec stretch» | «Corner pec stretch» · «Apertura del petto all’angolo» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching pettorale alla porta · builtin-chest-doorway-stretch</summary>

**Profilo proposto** · Stretching · Petto · secondari Spalle · Corpo libero · Durata · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di allungamento per i pettorali. Appoggia gli avambracci agli stipiti. Avanza lentamente con un piede. Mantieni una tensione moderata.» | «Allungamento simultaneo dei pettorali con gli avambracci sugli stipiti. Il passo attraverso la porta regola la profondità della tenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia gli avambracci agli stipiti» · «Avanza lentamente con un piede» · «Mantieni una tensione moderata» | «Mettiti tra gli stipiti e appoggia entrambi gli avambracci con le spalle rilassate.» · «Fai un piccolo passo in avanti senza perdere il contatto con gli stipiti.» · «Mantieni la posizione con il tronco allineato e torna indietro per uscire.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Spingere troppo avanti» · «Forzare le spalle» | «Spostare tutto il peso in avanti di colpo» · «Alzare le spalle per mantenere gli avambracci in appoggio» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Doorway pec stretch» | «Doorway pec stretch» · «Apertura del petto alla porta» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Croci con manubri · builtin-chest-fly</summary>

**Profilo proposto** · Forza · Petto · secondari Spalle · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i pettorali. Sdraiati con manubri sopra il petto. Apri le braccia con gomiti leggermente flessi. Richiudi ad arco.» | «Chiusura ad arco delle braccia per i pettorali su panca piana. Il carico dei manubri aumenta la richiesta di controllo nella fase di apertura.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con manubri sopra il petto» · «Apri le braccia con gomiti leggermente flessi» · «Richiudi ad arco» | «Sdraiati sulla panca con i manubri sopra il petto e i gomiti leggermente piegati.» · «Apri entrambe le braccia lungo un arco finché controlli la posizione delle spalle.» · «Richiudi con la stessa flessione dei gomiti.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Scendere oltre la mobilità disponibile» · «Cambiare continuamente la flessione dei gomiti» | «Lasciare scendere i gomiti oltre l'ampiezza controllabile» · «Cambiare l'angolo dei gomiti per trasformare la chiusura in una spinta» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell fly» | «Dumbbell fly» · «Croci su panca piana» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching pettorale su foam roller · builtin-chest-foam-roller-stretch</summary>

**Profilo proposto** · Stretching · Petto · secondari Spalle · Foam roller · Durata · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di allungamento per i pettorali. Sdraiati longitudinalmente sul rullo sostenendo la testa. Apri le braccia lateralmente. Respira mantenendo una posizione comoda.» | «Allungamento dei pettorali da supino sul foam roller. Il supporto longitudinale lascia libere entrambe le braccia durante la tenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati longitudinalmente sul rullo sostenendo la testa» · «Apri le braccia lateralmente» · «Respira mantenendo una posizione comoda» | «Sdraiati lungo il rullo con testa e tronco sostenuti e piedi a terra.» · «Apri entrambe le braccia ai lati entro un'ampiezza comoda.» · «Mantieni la posizione respirando senza forzare le mani verso il pavimento.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Perdere equilibrio» · «Forzare le braccia a terra» | «Lasciare la testa oltre l'estremità del rullo senza appoggio» · «Forzare entrambe le braccia a toccare il pavimento» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Foam roller pec stretch» | «Foam roller pec stretch» · «Apertura pettorale sul rullo» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Chest press · builtin-chest-press</summary>

**Profilo proposto** · Forza · Petto · secondari Tricipiti, Spalle · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di forza per i pettorali. Regola il sedile con maniglie al petto. Spingi in avanti. Ritorna lentamente.» | «Spinta orizzontale per i pettorali su macchina. Schienale e maniglie guidate rendono ripetibile l'impostazione della serie.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Regola il sedile con maniglie al petto» · «Spingi in avanti» · «Ritorna lentamente» | «Regola il sedile in modo che le maniglie siano all'altezza del petto.» · «Spingi entrambe le maniglie in avanti tenendo il busto sullo schienale.» · «Ritorna con controllo fino alla posizione iniziale.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare le spalle» · «Rimbalzare a fine corsa» | «Staccare il busto dallo schienale per completare la spinta» · «Lasciare rimbalzare il pacco pesi tra le ripetizioni» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Machine chest press» | «Machine chest press» · «Spinta orizzontale alla macchina» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching pettorale · builtin-chest-stretch</summary>

**Profilo proposto** · Stretching · Petto · secondari Spalle · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i pettorali. Appoggia un avambraccio a un supporto. Ruota delicatamente il busto in direzione opposta. Mantieni respirando.» | «Allungamento di un pettorale con l'avambraccio su un supporto verticale. La rotazione del busto regola l'intensità sul lato in appoggio.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia un avambraccio a un supporto» · «Ruota delicatamente il busto in direzione opposta» · «Mantieni respirando» | «Appoggia un avambraccio a un supporto verticale all'incirca all'altezza della spalla.» · «Allontana lentamente il torace dal braccio fermo ruotando il busto.» · «Mantieni una tensione moderata e registra il lato del braccio in appoggio.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare la spalla» · «Rimbalzare» | «Lasciare che la spalla si sollevi durante la rotazione» · «Forzare il busto oltre la posizione controllabile» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Pectoral stretch» | «Pectoral stretch» · «Stretching pettorale monolaterale» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Rematore alla macchina con supporto al petto · builtin-chest-supported-row</summary>

**Profilo proposto** · Forza · Schiena · secondari Bicipiti, Spalle · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Rematore con supporto al petto» | «Rematore alla macchina con supporto al petto» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Appoggia il petto al supporto. Tira le maniglie verso il tronco. Rilascia con controllo.» | «Tirata orizzontale con appoggio toracico. Il supporto riduce il movimento del busto durante il lavoro della schiena.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia il petto al supporto» · «Tira le maniglie verso il tronco» · «Rilascia con controllo» | «Regola la macchina in modo da raggiungere le maniglie con il petto sul supporto.» · «Tira entrambe le maniglie portando i gomiti indietro.» · «Estendi le braccia con controllo mantenendo il contatto con il supporto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Staccare il petto» · «Strattonare il carico» | «Staccare il petto per allungare la tirata» · «Alzare le spalle invece di muovere i gomiti indietro» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Chest supported row» | «Rematore con supporto al petto» · «Chest supported row» · «Rematore con appoggio toracico» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching pettorale al muro · builtin-chest-wall-stretch</summary>

**Profilo proposto** · Stretching · Petto · secondari Spalle · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i pettorali. Appoggia un avambraccio al muro. Ruota il busto dalla parte opposta. Mantieni respirando.» | «Allungamento di un pettorale con l'avambraccio alla parete. La rotazione del torace regola la tensione sul lato in appoggio.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia un avambraccio al muro» · «Ruota il busto dalla parte opposta» · «Mantieni respirando» | «Mettiti di fianco alla parete e appoggia l'avambraccio con la spalla rilassata.» · «Ruota gradualmente il torace in direzione opposta al braccio appoggiato.» · «Mantieni respirando. Registra la tenuta per il lato a contatto con la parete.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Torcere il braccio» · «Forzare la rotazione» | «Torcere il polso o staccare l'avambraccio per ruotare di più» · «Spostare bruscamente la spalla in avanti» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Wall pec stretch» | «Wall pec stretch» · «Stretching pettorale con avambraccio al muro» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Posizione del bambino · builtin-child-pose</summary>

**Profilo proposto** · Stretching · Schiena · secondari Anche, Spalle · Corpo libero · Durata · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di allungamento per i muscoli del dorso. Parti in ginocchio. Porta il bacino verso i talloni e le braccia avanti. Respira rilassando il tronco.» | «Posizione di allungamento da inginocchiati per il dorso. Le braccia avanti aggiungono una componente di allungamento alle spalle.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti in ginocchio» · «Porta il bacino verso i talloni e le braccia avanti» · «Respira rilassando il tronco» | «Parti in ginocchio con le mani a terra davanti a te.» · «Porta il bacino verso i talloni e lascia che il tronco scenda tra o sopra le cosce.» · «Mantieni gli appoggi nella posizione comoda raggiunta e respira.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare le ginocchia» · «Trattenere il respiro» | «Spingere il bacino verso i talloni oltre la flessione confortevole» · «Sollevare le spalle per cercare più distanza con le mani» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Child pose» | «Child pose» · «Balasana» · «Posizione del bambino con braccia avanti» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Chin tuck · builtin-chin-tuck</summary>

**Profilo proposto** · Mobilità · Collo · secondari vuoti · Corpo libero · Ripetizioni · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di mobilità per i muscoli del collo. Mantieni lo sguardo orizzontale. Retrai delicatamente il mento. Rilascia senza inclinare la testa.» | «Retrazione orizzontale del mento. Il gesto è breve e si svolge con lo sguardo all'altezza dell'orizzonte.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Mantieni lo sguardo orizzontale» · «Retrai delicatamente il mento» · «Rilascia senza inclinare la testa» | «Siediti o stai in piedi con lo sguardo avanti.» · «Fai scorrere il mento indietro mantenendo la testa alla stessa altezza.» · «Rilascia lentamente tornando alla posizione iniziale.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Abbassare il mento» · «Spingere con forza» | «Abbassare il mento verso il petto» · «Spingere la testa all'indietro estendendo il collo» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Chin tuck» | «Retrazione del mento» · «Cervical retraction» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Stretching in posizione del cobra · builtin-cobra-stretch</summary>

**Profilo proposto** · Stretching · Core · secondari vuoti · Corpo libero · Durata · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Muscoli secondari | «hips» | `[]` | Nella variante proposta il bacino rimane appoggiato. La tenuta è orientata alla parte anteriore del tronco e le anche non sono un obiettivo distinto. |
| Descrizione | «Esercizio di allungamento per i muscoli del tronco. Sdraiati prono con mani sotto le spalle. Solleva dolcemente il torace. Mantieni una corsa confortevole.» | «Estensione del tronco da prono orientata all'allungamento della parte anteriore del busto. Il bacino rimane appoggiato e l'altezza del torace è regolabile.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati prono con mani sotto le spalle» · «Solleva dolcemente il torace» · «Mantieni una corsa confortevole» | «Sdraiati a pancia in giù e posiziona le mani vicino alle spalle.» · «Solleva gradualmente il torace mantenendo il bacino a terra.» · «Fermati a un'altezza comoda e mantieni respirando prima di rilasciare.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare la zona lombare» · «Sollevare le spalle» | «Spingere il torace in alto fino a sollevare il bacino» · «Mandare solo la testa indietro per aumentare l'arco» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Cobra stretch» | «Cobra stretch» · «Posizione del cobra» · «Bhujangasana» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Couch stretch · builtin-couch-stretch</summary>

**Profilo proposto** · Stretching · Anche · secondari Quadricipiti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i muscoli delle anche. Appoggia il ginocchio vicino a un supporto imbottito con piede rialzato. Mantieni il bacino stabile. Raddrizza il busto quanto tollerato.» | «Allungamento dei flessori dell'anca con ginocchio posteriore piegato e piede rialzato. Il rialzo distingue questa posizione dall'affondo con piede a terra.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia il ginocchio vicino a un supporto imbottito con piede rialzato» · «Mantieni il bacino stabile» · «Raddrizza il busto quanto tollerato» | «Appoggia il ginocchio posteriore su una superficie imbottita e il piede a un supporto rialzato stabile.» · «Porta il piede opposto a terra davanti a te e raddrizza gradualmente il busto.» · «Mantieni la posizione con il bacino controllato e registra il lato della gamba posteriore.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare la flessione del ginocchio» · «Iperestendere la schiena» | «Inarcare la schiena per tenere il busto verticale» · «Lasciare che il bacino ruoti verso il lato del piede rialzato» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Couch stretch» | «Stretching flessori dell’anca con piede rialzato» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Crunch · builtin-crunch</summary>

**Profilo proposto** · Forza · Core · secondari vuoti · Corpo libero · Ripetizioni · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Tracking predefinito | «reps_weight» | «reps» | La variante descrive un gesto dinamico a corpo libero. Il carico esterno resta facoltativo in una configurazione esplicita. |
| Descrizione | «Esercizio di forza per i muscoli del tronco. Sdraiati con ginocchia piegate. Solleva le scapole flettendo il tronco. Scendi lentamente.» | «Flessione del tronco a corpo libero per il lavoro degli addominali. Le scapole si sollevano dal pavimento mentre il bacino rimane appoggiato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con ginocchia piegate» · «Solleva le scapole flettendo il tronco» · «Scendi lentamente» | «Sdraiati con ginocchia piegate, piedi a terra e mani sulle cosce o sul petto.» · «Solleva le scapole avvicinando le costole al bacino.» · «Riappoggia la schiena con controllo prima della ripetizione successiva.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Tirare il collo» · «Usare slancio» | «Tirare la testa in avanti con le mani» · «Trasformare il gesto in una seduta completa» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Abdominal crunch» | «Abdominal crunch» · «Crunch a terra» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Dead bug · builtin-dead-bug</summary>

**Profilo proposto** · Forza · Core · secondari Anche, Spalle · Corpo libero · Ripetizioni · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Muscoli secondari | `[]` | «hips» · «shoulders» | La gamba si muove dall'anca e il braccio controlaterale dalla spalla, mentre il core stabilizza il tronco. |
| Tracking predefinito | «reps_weight» | «reps» | La variante descrive un gesto dinamico a corpo libero. Il carico esterno resta facoltativo in una configurazione esplicita. |
| Lateralità predefinita | «none» | «unilateral» | L'estensione è diagonale. Il lato della gamba in movimento permette di registrare le due diagonali separatamente. |
| Descrizione | «Esercizio di forza per i muscoli del tronco. Sdraiati con anche e ginocchia piegate. Estendi braccio e gamba opposti. Ritorna mantenendo stabile il tronco.» | «Esercizio da supino per controllare il tronco mentre si allontanano un braccio e la gamba opposta. Il lato registrato è quello della gamba in movimento.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con anche e ginocchia piegate» · «Estendi braccio e gamba opposti» · «Ritorna mantenendo stabile il tronco» | «Sdraiati con le braccia verso l'alto e anche e ginocchia piegate.» · «Allontana lentamente una gamba e il braccio opposto finché il tronco resta stabile.» · «Riporta gli arti al centro e registra la ripetizione per il lato della gamba.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Muoversi troppo velocemente» | «Lasciare che le costole si sollevino mentre la gamba scende» · «Distendere gli arti più di quanto il bacino riesca a controllare» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dead bug» | «Dead bug controlaterale» · «Insetto morto» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Tenuta in squat profondo · builtin-deep-squat-hold</summary>

**Profilo proposto** · Mobilità · Anche · secondari Quadricipiti, Glutei, Polpacci · Corpo libero · Durata · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Tracking predefinito | «reps» | «duration» | Le istruzioni descrivono una tenuta statica in accosciata. Il valore proposto misura i secondi della tenuta. |
| Descrizione | «Esercizio di mobilità per i muscoli delle anche. Scendi in squat entro una profondità confortevole. Mantieni i piedi stabili. Respira durante la tenuta.» | «Tenuta a corpo libero in accosciata profonda. La durata misura il tempo trascorso nella posizione scelta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Scendi in squat entro una profondità confortevole» · «Mantieni i piedi stabili» · «Respira durante la tenuta» | «Inizia con entrambi i piedi ben appoggiati e scendi piegando anche e ginocchia.» · «Fermati alla profondità alla quale i talloni restano a terra.» · «Mantieni la posizione respirando, poi risali con controllo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare la profondità» · «Ignorare il dolore» | «Rimbalzare in fondo per scendere più in basso» · «Mantenere una profondità che stacca i talloni dal suolo» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Deep squat hold» | «Deep squat hold» · «Tenuta in accosciata profonda» · «Deep squat stretch» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Panca piana con manubri · builtin-dumbbell-bench-press</summary>

**Profilo proposto** · Forza · Petto · secondari Tricipiti, Spalle · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Panca piana manubri» | «Panca piana con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i pettorali. Sdraiati con manubri ai lati del petto. Spingi verso l’alto. Scendi lentamente.» | «Spinta orizzontale con due carichi indipendenti. I manubri permettono di regolare la traiettoria di ciascun braccio nella stessa ripetizione.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con manubri ai lati del petto» · «Spingi verso l’alto» · «Scendi lentamente» | «Sdraiati con i piedi stabili e tieni un manubrio per mano ai lati del petto.» · «Spingi entrambi i manubri in alto con gli avambracci sotto il carico.» · «Scendi lentamente portando i manubri vicino ai lati del petto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Urtare i manubri» · «Perdere stabilità delle spalle» | «Urtare i manubri nella parte alta» · «Perdere il controllo di un lato durante la discesa» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell bench press» | «Panca piana manubri» · «Dumbbell bench press» · «Distensioni con manubri su panca piana» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Curl con manubrio a un braccio · builtin-dumbbell-curl</summary>

**Profilo proposto** · Forza · Bicipiti · secondari vuoti · Manubri · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Curl manubri» | «Curl con manubrio a un braccio» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Descrizione | «Esercizio di forza per i bicipiti. Parti con braccia lungo i fianchi. Fletti i gomiti ruotando i palmi verso l’alto. Abbassa lentamente.» | «Flessione del gomito con rotazione graduale del palmo. La serie si registra per il braccio che muove il carico.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti con braccia lungo i fianchi» · «Fletti i gomiti ruotando i palmi verso l’alto» · «Abbassa lentamente» | «Tieni il manubrio al fianco con il gomito vicino al busto.» · «Fletti il gomito e ruota gradualmente il palmo verso l'alto.» · «Riabbassa il manubrio con controllo e registra la serie per il braccio attivo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciare i manubri» · «Avanzare molto i gomiti» | «Portare il gomito in avanti per finire il curl» · «Ruotare il busto per far salire il manubrio» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell curl» | «Curl manubri» · «Dumbbell curl» · «Curl monolaterale con manubrio» · «Single-arm dumbbell curl» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stacco rumeno con manubri · builtin-dumbbell-rdl</summary>

**Profilo proposto** · Forza · Femorali · secondari Glutei, Schiena, Core · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Stacco rumeno manubri» | «Stacco rumeno con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i femorali. Tieni i manubri vicino alle cosce. Porta indietro le anche. Risali senza inarcare la schiena.» | «Estensione delle anche con manubri e ginocchia leggermente flesse. La traiettoria vicina alle gambe facilita il controllo della discesa.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Tieni i manubri vicino alle cosce» · «Porta indietro le anche» · «Risali senza inarcare la schiena» | «Tieni i manubri davanti alle cosce con i piedi ben appoggiati.» · «Porta il bacino indietro e fai scorrere i manubri vicino alle gambe.» · «Torna in piedi estendendo le anche, senza spingere il bacino oltre il tronco.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Allontanare i manubri» · «Forzare la discesa» | «Allontanare i manubri dalle gambe» · «Piegare sempre più le ginocchia per far scendere i manubri» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell Romanian deadlift» | «Stacco rumeno manubri» · «Dumbbell Romanian deadlift» · «RDL con manubri» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Rematore con manubrio a un braccio · builtin-dumbbell-row</summary>

**Profilo proposto** · Forza · Schiena · secondari Bicipiti, Spalle · Manubri · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Rematore manubrio» | «Rematore con manubrio a un braccio» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Appoggia una mano su una panca. Tira il manubrio verso il fianco. Abbassalo lentamente.» | «Tirata a un braccio con appoggio sulla panca. Il supporto aiuta a mantenere orientati bacino e torace durante la tirata.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia una mano su una panca» · «Tira il manubrio verso il fianco» · «Abbassalo lentamente» | «Appoggia la mano libera su una panca stabile e lascia il manubrio sotto la spalla di lavoro.» · «Tira il gomito verso il fianco evitando di aprire il torace.» · «Riabbassa il manubrio lentamente e registra il lato del braccio attivo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare il busto» · «Sollevare la spalla» | «Ruotare il torace per trascinare il manubrio più in alto» · «Tirare sollevando la spalla verso l'orecchio» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «One arm dumbbell row» | «Rematore manubrio» · «One arm dumbbell row» · «Rematore monolaterale con manubrio» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Shoulder press con manubri · builtin-dumbbell-shoulder-press</summary>

**Profilo proposto** · Forza · Spalle · secondari Tricipiti · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Shoulder press manubri» | «Shoulder press con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli delle spalle. Porta i manubri all’altezza delle spalle. Spingi verso l’alto. Ritorna lentamente.» | «Spinta verticale per le spalle con un manubrio per mano. Le braccia lavorano simultaneamente con percorsi indipendenti.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Porta i manubri all’altezza delle spalle» · «Spingi verso l’alto» · «Ritorna lentamente» | «Porta i manubri vicino alle spalle con gli avambracci sotto il carico.» · «Spingi entrambi verso l'alto mantenendo il busto stabile.» · «Abbassa i manubri con controllo fino all'altezza iniziale.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Urtare i manubri» | «Inarcare la schiena per superare l'ultimo tratto» · «Lasciare che i polsi arretrino rispetto ai gomiti» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell shoulder press» | «Shoulder press manubri» · «Dumbbell shoulder press» · «Distensioni sopra la testa con manubri» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Face pull · builtin-face-pull</summary>

**Profilo proposto** · Forza · Spalle · secondari Schiena · Cavi · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli delle spalle. Afferra la corda all’altezza del viso. Tira verso il viso separando le mani. Ritorna controllando.» | «Tirata con corda verso il viso per deltoidi posteriori e muscoli della parte alta della schiena. Entrambe le braccia completano lo stesso gesto.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra la corda all’altezza del viso» · «Tira verso il viso separando le mani» · «Ritorna controllando» | «Regola il cavo circa all'altezza del viso e afferra le estremità della corda.» · «Porta le mani ai lati del viso aprendo la corda.» · «Distendi di nuovo le braccia senza oscillare con il busto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Tirare verso il petto» | «Tirare la corda verso il petto» · «Inclinarsi all'indietro per vincere il carico» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Face pull» | «Tirata al viso con corda» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Stretching glutei a figura quattro da supino · builtin-figure-four-glute-stretch</summary>

**Profilo proposto** · Stretching · Glutei · secondari Anche · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Stretching glutei a figura quattro» | «Stretching glutei a figura quattro da supino» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i glutei. Sdraiati e incrocia una caviglia sulla coscia opposta. Afferra la coscia di supporto. Avvicinala al busto.» | «Allungamento del gluteo della gamba incrociata sopra la coscia opposta. L'appoggio della schiena consente di regolare la tenuta senza caricare l'equilibrio.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati e incrocia una caviglia sulla coscia opposta» · «Afferra la coscia di supporto» · «Avvicinala al busto» | «Sdraiati con le ginocchia piegate e porta una caviglia sopra la coscia opposta.» · «Afferra la coscia di appoggio e avvicinala lentamente al busto.» · «Mantieni il bacino appoggiato e registra il lato della gamba incrociata.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Premere sul ginocchio» · «Tirare a scatti» | «Spingere con una mano sul ginocchio della gamba incrociata» · «Sollevare la testa per avvicinare maggiormente le gambe» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Figure four stretch» | «Stretching glutei a figura quattro» · «Figure four stretch» · «Supine figure four stretch» · «Figura quattro da supino» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Alzate frontali con manubri · builtin-front-raise</summary>

**Profilo proposto** · Forza · Spalle · secondari vuoti · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Alzate frontali» | «Alzate frontali con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli delle spalle. Solleva i manubri davanti al corpo. Fermati circa all’altezza delle spalle. Abbassa lentamente.» | «Sollevamento simultaneo delle braccia davanti al corpo per il lavoro della parte anteriore delle spalle.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Solleva i manubri davanti al corpo» · «Fermati circa all’altezza delle spalle» · «Abbassa lentamente» | «Parti con i manubri davanti alle cosce e i gomiti leggermente piegati.» · «Solleva entrambi davanti a te fino a circa l'altezza delle spalle.» · «Riabbassali mantenendo fermo il busto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Oscillare» · «Inarcare la schiena» | «Slanciare i manubri con un colpo d'anca» · «Compensare alzando le spalle verso le orecchie» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Front raise» | «Alzate frontali» · «Front raise» · «Alzate anteriori con manubri» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Glute bridge · builtin-glute-bridge</summary>

**Profilo proposto** · Forza · Glutei · secondari Femorali, Core · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Tracking predefinito | «reps_weight» | «reps» | La variante descrive un gesto dinamico a corpo libero. Il carico esterno resta facoltativo in una configurazione esplicita. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i glutei. Sdraiati con ginocchia piegate. Solleva il bacino contraendo i glutei. Ritorna lentamente.» | «Estensione delle anche da supino a corpo libero. L'appoggio a terra lascia il bacino libero di sollevarsi senza un carico esterno.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con ginocchia piegate» · «Solleva il bacino contraendo i glutei» · «Ritorna lentamente» | «Sdraiati con i piedi a terra e le ginocchia piegate.» · «Spingi con entrambi i piedi e solleva il bacino fino ad allineare busto e cosce.» · «Riappoggia il bacino con controllo iniziando dalle anche.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Spingere con il collo» | «Continuare a salire inarcando la zona lombare» · «Lasciare che le ginocchia si chiudano durante la salita» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Glute bridge» | «Ponte glutei a terra» · «Ponte per i glutei» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Stretching glutei · builtin-glute-stretch</summary>

**Profilo proposto** · Stretching · Glutei · secondari Anche · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i glutei. Sdraiati e incrocia una caviglia sulla coscia opposta. Avvicina la coscia al busto. Mantieni respirando.» | «Allungamento del gluteo in posizione supina, con la caviglia sopra la coscia opposta. La gamba incrociata identifica il lato della tenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati e incrocia una caviglia sulla coscia opposta» · «Avvicina la coscia al busto» · «Mantieni respirando» | «Mettiti supino e incrocia una caviglia sulla coscia opposta.» · «Avvicina la gamba di supporto al busto mantenendo le spalle appoggiate.» · «Mantieni senza forzare il ginocchio e registra il lato della gamba incrociata.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Premere sul ginocchio» · «Sollevare la testa» | «Premere sul ginocchio per aprire la posizione» · «Staccare il bacino da terra mentre avvicini la coscia» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Glute stretch» | «Glute stretch» · «Stretching gluteo da supino» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Goblet squat · builtin-goblet-squat</summary>

**Profilo proposto** · Forza · Quadricipiti · secondari Glutei, Core · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i quadricipiti. Tieni il manubrio davanti al petto. Scendi flettendo anche e ginocchia. Risali mantenendo il tronco stabile.» | «Squat con un manubrio tenuto davanti al petto. Il carico anteriore distingue questa variante dallo squat con bilanciere sulle spalle.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Tieni il manubrio davanti al petto» · «Scendi flettendo anche e ginocchia» · «Risali mantenendo il tronco stabile» | «Tieni un manubrio vicino al petto e trova una posizione stabile per i piedi.» · «Scendi piegando anche e ginocchia senza staccare i talloni.» · «Spingi con entrambi i piedi per tornare in piedi mantenendo vicino il manubrio.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare i talloni» · «Lasciare cadere il carico» | «Lasciare avanzare il manubrio lontano dal petto» · «Sollevare i talloni per scendere più in basso» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Goblet squat» | «Squat goblet con manubrio» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Stretching flessori dell’anca in affondo · builtin-half-kneeling-hip-flexor-stretch</summary>

**Profilo proposto** · Stretching · Anche · secondari Quadricipiti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di allungamento per i muscoli delle anche. Appoggia un ginocchio a terra. Contrai il gluteo della gamba posteriore. Avanza leggermente con il bacino.» | «Allungamento dei flessori dell'anca posteriore in mezzo affondo. La contrazione del gluteo aiuta a controllare la posizione del bacino durante la tenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia un ginocchio a terra» · «Contrai il gluteo della gamba posteriore» · «Avanza leggermente con il bacino» | «Appoggia un ginocchio a terra e l'altro piede davanti a te.» · «Contrai leggermente il gluteo posteriore e porta il bacino appena avanti.» · «Mantieni il busto verticale e registra il lato del ginocchio a terra.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Spingere troppo avanti» | «Spingere avanti il bacino inarcando la schiena» · «Ruotare le anche verso la gamba anteriore» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Half kneeling hip flexor stretch» | «Half kneeling hip flexor stretch» · «Allungamento flessori dell’anca in mezzo inginocchio» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Hammer curl · builtin-hammer-curl</summary>

**Profilo proposto** · Forza · Bicipiti · secondari vuoti · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i bicipiti. Mantieni i palmi rivolti tra loro. Fletti i gomiti. Ritorna lentamente.» | «Curl con presa neutra. Questa variante usa i due manubri simultaneamente e mantiene i palmi rivolti uno verso l'altro.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Mantieni i palmi rivolti tra loro» · «Fletti i gomiti» · «Ritorna lentamente» | «Tieni un manubrio per mano lungo i fianchi con i pollici rivolti in avanti.» · «Fletti entrambi i gomiti mantenendo la stessa presa.» · «Abbassa lentamente i manubri fino a distendere le braccia.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Oscillare il busto» · «Flettere i polsi» | «Far ruotare i palmi verso l'alto durante la salita» · «Spingere i gomiti in avanti per guadagnare ampiezza» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Hammer curl» | «Curl a martello» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Stretching femorali · builtin-hamstring-stretch</summary>

**Profilo proposto** · Stretching · Femorali · secondari vuoti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i femorali. Estendi una gamba davanti a te. Inclina il busto dalle anche. Mantieni una tensione moderata.» | «Allungamento dei femorali con una gamba davanti al corpo. L'inclinazione dalle anche regola la tensione sulla coscia anteriore.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Estendi una gamba davanti a te» · «Inclina il busto dalle anche» · «Mantieni una tensione moderata» | «In piedi, porta un tallone davanti a te e tieni il ginocchio della gamba anteriore morbido.» · «Inclina il busto in avanti dalle anche mantenendo il bacino orientato in avanti.» · «Mantieni la posizione con controllo e registra il lato della gamba anteriore.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Arrotondare eccessivamente la schiena» · «Forzare il ginocchio» | «Curvare la schiena per abbassare il busto» · «Spingere il ginocchio anteriore oltre la sua estensione comoda» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Hamstring stretch» | «Hamstring stretch» · «Allungamento dei muscoli posteriori della coscia» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Sollevamento ginocchia alla sbarra · builtin-hanging-knee-raise</summary>

**Profilo proposto** · Forza · Core · secondari Anche · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Tracking predefinito | «reps_weight» | «reps» | La variante descrive un gesto dinamico a corpo libero. Il carico esterno resta facoltativo in una configurazione esplicita. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del tronco. Appenditi alla sbarra. Solleva le ginocchia controllando il bacino. Abbassa senza oscillare.» | «Sollevamento delle ginocchia in sospensione. Il controllo del bacino limita l'oscillazione mentre le due gambe si muovono insieme.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appenditi alla sbarra» · «Solleva le ginocchia controllando il bacino» · «Abbassa senza oscillare» | «Appenditi a una sbarra stabile con entrambe le mani e lascia le gambe ferme.» · «Solleva le ginocchia verso il petto accompagnando il movimento con il bacino.» · «Riabbassa entrambe le gambe lentamente prima di iniziare la ripetizione successiva.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciarsi» · «Inarcare la schiena» | «Innescare il sollevamento con uno slancio delle gambe» · «Lasciare che la discesa generi un'oscillazione» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Hanging knee raise» | «Hanging knee raise» · «Hanging knee tuck» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Abduzione dell’anca alla macchina · builtin-hip-abduction</summary>

**Profilo proposto** · Forza · Glutei · secondari vuoti · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Macchina abduttori» | «Abduzione dell’anca alla macchina» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i glutei. Siediti con bacino stabile. Apri le ginocchia contro i supporti. Richiudi lentamente.» | «Apertura delle cosce su macchina da seduti. I glutei laterali contribuiscono a spostare le gambe contro i supporti.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con bacino stabile» · «Apri le ginocchia contro i supporti» · «Richiudi lentamente» | «Regola il sedile e appoggia l'esterno delle cosce ai supporti.» · «Apri entrambe le ginocchia mantenendo il bacino sul sedile.» · «Lascia tornare le gambe con controllo fino alla posizione iniziale.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciare il busto» · «Rimbalzare» | «Lanciare le ginocchia verso l'esterno per muovere il carico» · «Spostare il bacino sul sedile per aumentare la corsa» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Hip abduction machine» | «Macchina abduttori» · «Hip abduction machine» · «Abduzioni da seduto» · «Abduttori alla macchina» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Circonduzioni delle anche · builtin-hip-circles</summary>

**Profilo proposto** · Mobilità · Anche · secondari Core · Corpo libero · Ripetizioni · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di mobilità per i muscoli delle anche. Stai in piedi con appoggio stabile. Descrivi cerchi controllati con il bacino. Inverti il senso.» | «Mobilità del bacino in piedi con rotazioni controllate. Il senso di rotazione è una direzione del gesto e usa un conteggio comune.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Stai in piedi con appoggio stabile» · «Descrivi cerchi controllati con il bacino» · «Inverti il senso» | «Mettiti in piedi con le ginocchia morbide e le mani ai fianchi.» · «Descrivi un cerchio con il bacino mantenendo entrambi i piedi a terra.» · «Completa il cerchio e distribuisci le ripetizioni nei due sensi senza cambiare appoggio.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Muovere a scatti» · «Forzare la zona lombare» | «Spostare i piedi a ogni cambio di direzione» · «Ottenere tutta l'ampiezza inarcando la zona lombare» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Hip circles» | «Hip circles» · «Cerchi con il bacino» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching flessori dell'anca · builtin-hip-flexor-stretch</summary>

**Profilo proposto** · Stretching · Anche · secondari Quadricipiti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di allungamento per i muscoli delle anche. Parti in affondo con un ginocchio a terra. Porta il bacino in lieve retroversione. Avanza delicatamente.» | «Allungamento dei flessori dell'anca con un ginocchio a terra. L'anca della gamba posteriore è il riferimento per il lato registrato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti in affondo con un ginocchio a terra» · «Porta il bacino in lieve retroversione» · «Avanza delicatamente» | «Parti in affondo con un ginocchio a terra e il piede opposto davanti.» · «Inclina leggermente il bacino all'indietro e portalo in avanti di poco.» · «Mantieni il torace sopra il bacino e registra il lato del ginocchio in appoggio.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Forzare l’affondo» | «Inarcare la zona lombare al posto di muovere l'anca» · «Fare un affondo profondo perdendo la posizione del bacino» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Hip flexor stretch» | «Hip flexor stretch» · «Allungamento ileopsoas» · «Stretching dell’ileopsoas» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Hip thrust con bilanciere · builtin-hip-thrust</summary>

**Profilo proposto** · Forza · Glutei · secondari Femorali, Core · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Hip thrust» | «Hip thrust con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i glutei. Appoggia la parte alta della schiena alla panca. Solleva il bacino spingendo sui piedi. Abbassa con controllo.» | «Estensione delle anche con la parte alta della schiena su panca. Il carico del bilanciere appoggia sul bacino.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia la parte alta della schiena alla panca» · «Solleva il bacino spingendo sui piedi» · «Abbassa con controllo» | «Stabilizza la panca e posiziona il bilanciere sul bacino con una protezione adatta.» · «Spingi con entrambi i piedi finché busto e cosce sono allineati.» · «Abbassa il bacino mantenendo il bilanciere stabile e ripeti.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Iperestendere la schiena» · «Spingere sulle punte» | «Spingere le costole in alto inarcando la schiena» · «Caricare un piede più dell'altro durante la salita» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Barbell hip thrust» | «Hip thrust» · «Barbell hip thrust» · «Spinta d'anca con bilanciere» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Panca inclinata con bilanciere · builtin-incline-bench-press</summary>

**Profilo proposto** · Forza · Petto · secondari Spalle, Tricipiti · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Panca inclinata bilanciere» | «Panca inclinata con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i pettorali. Regola la panca a inclinazione moderata. Abbassa il bilanciere verso il petto alto. Spingi mantenendo i piedi stabili.» | «Spinta con tronco inclinato che cambia la direzione della spinta rispetto alla panca piana. Le due mani condividono la barra.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Regola la panca a inclinazione moderata» · «Abbassa il bilanciere verso il petto alto» · «Spingi mantenendo i piedi stabili» | «Regola la panca, stabilizza i piedi e porta la barra sopra la parte alta del petto.» · «Abbassa il bilanciere con controllo verso il petto alto.» · «Spingi in alto conservando il contatto del busto con la panca.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inclinare troppo la panca» · «Inarcare eccessivamente la schiena» | «Inarcare il busto fino a perdere l'inclinazione impostata» · «Lasciare che gli avambracci si inclinino molto rispetto alla barra» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Incline barbell press» | «Panca inclinata bilanciere» · «Incline barbell press» · «Incline bench press» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Curl su panca inclinata · builtin-incline-curl</summary>

**Profilo proposto** · Forza · Bicipiti · secondari vuoti · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i bicipiti. Siediti sulla panca inclinata. Lascia le braccia pendere e fletti i gomiti. Scendi con controllo.» | «Curl con manubri su panca inclinata. L'appoggio del busto mantiene le braccia dietro o in linea con il tronco nella posizione iniziale.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti sulla panca inclinata» · «Lascia le braccia pendere e fletti i gomiti» · «Scendi con controllo» | «Siediti sulla panca inclinata con i manubri ai fianchi e i palmi in avanti.» · «Fletti entrambi i gomiti mantenendo le spalle appoggiate.» · «Riabbassa i manubri con controllo fino alla posizione iniziale.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Spostare le spalle in avanti» · «Forzare l’allungamento» | «Staccare le spalle dalla panca durante la salita» · «Far avanzare i gomiti per terminare il curl» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Incline dumbbell curl» | «Incline dumbbell curl» · «Curl inclinato con manubri» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Panca inclinata con manubri · builtin-incline-dumbbell-press</summary>

**Profilo proposto** · Forza · Petto · secondari Spalle, Tricipiti · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Panca inclinata manubri» | «Panca inclinata con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i pettorali. Regola la panca inclinata. Porta i manubri ai lati del petto. Spingi e ritorna lentamente.» | «Spinta con tronco inclinato e manubri indipendenti. L'inclinazione distingue la direzione della spinta rispetto alla variante su panca piana.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Regola la panca inclinata» · «Porta i manubri ai lati del petto» · «Spingi e ritorna lentamente» | «Appoggia il busto alla panca inclinata e porta i manubri ai lati del petto.» · «Spingi entrambi i manubri verso l'alto mantenendoli allineati agli avambracci.» · «Riportali ai lati del petto con controllo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Allargare troppo i gomiti» · «Inarcare la schiena» | «Sollevare un manubrio prima dell'altro per compensare» · «Inarcare la schiena fino a perdere l'inclinazione della panca» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Incline dumbbell press» | «Panca inclinata manubri» · «Incline dumbbell press» · «Distensioni con manubri su panca inclinata» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching dorsali in ginocchio · builtin-kneeling-lat-stretch</summary>

**Profilo proposto** · Stretching · Schiena · secondari Spalle · Corpo libero · Durata · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di allungamento per i muscoli del dorso. Inginocchiati davanti a una panca. Appoggia le mani e porta indietro le anche. Abbassa dolcemente il torace.» | «Allungamento bilaterale dei dorsali in ginocchio con mani sulla panca. L'appoggio rialzato consente di regolare la posizione del torace.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Inginocchiati davanti a una panca» · «Appoggia le mani e porta indietro le anche» · «Abbassa dolcemente il torace» | «Inginocchiati davanti a una panca stabile e appoggia entrambe le mani.» · «Porta il bacino indietro lasciando scendere il torace tra le braccia.» · «Mantieni la posizione respirando e ritorna avvicinando il busto alla panca.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Forzare le spalle» | «Inarcare la schiena per scendere più in basso» · «Spingere la testa verso il pavimento per ampliare la tenuta» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Kneeling lat stretch» | «Kneeling lat stretch» · «Stretching dorsali sulla panca» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Lat machine · builtin-lat-pulldown</summary>

**Profilo proposto** · Forza · Schiena · secondari Bicipiti, Spalle · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Blocca le cosce sotto i supporti. Tira la barra verso il petto. Estendi le braccia lentamente.» | «Tirata verticale su macchina con barra pronata. La presa distingue questa versione dalla lat machine con maniglia neutra.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Blocca le cosce sotto i supporti» · «Tira la barra verso il petto» · «Estendi le braccia lentamente» | «Siediti con le cosce bloccate dai supporti e afferra la barra con i palmi in avanti.» · «Porta i gomiti verso il basso e tira la barra davanti alla parte alta del petto.» · «Distendi le braccia con controllo evitando di oscillare.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Tirare dietro la nuca» · «Oscillare il busto» | «Tirare la barra dietro la nuca» · «Inclinarsi molto all'indietro per muovere il carico» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Lat pulldown» | «Lat pulldown» · «Lat machine presa prona» · «Pulldown alla lat machine» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching dorsali con appoggio frontale · builtin-lat-stretch</summary>

**Profilo proposto** · Stretching · Schiena · secondari Spalle · Corpo libero · Durata · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Stretching dorsali» | «Stretching dorsali con appoggio frontale» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di allungamento per i muscoli del dorso. Afferra un supporto stabile davanti a te. Porta indietro le anche. Mantieni il torace rilassato.» | «Allungamento dei dorsali in piedi con presa su un supporto. La presa distingue il gesto dalla variante con i palmi appoggiati al muro.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra un supporto stabile davanti a te» · «Porta indietro le anche» · «Mantieni il torace rilassato» | «Afferra un supporto stabile davanti a te con entrambe le mani.» · «Porta il bacino indietro e inclina il busto mantenendo le braccia distese.» · «Mantieni la posizione lasciando il torace scendere entro una corsa comoda.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare le spalle» · «Trattenere il respiro» | «Usare un appoggio che scivola o non regge la trazione» · «Piegare i gomiti accorciando la posizione di tenuta» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Lat stretch» | «Stretching dorsali» · «Lat stretch» · «Allungamento gran dorsale con appoggio» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Alzate laterali con manubri · builtin-lateral-raise</summary>

**Profilo proposto** · Forza · Spalle · secondari vuoti · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Alzate laterali» | «Alzate laterali con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli delle spalle. Solleva i manubri lateralmente con gomiti morbidi. Arriva circa all’altezza delle spalle. Scendi lentamente.» | «Sollevamento laterale simultaneo delle braccia per il lavoro dei deltoidi. I manubri resistono al movimento verso l'alto.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Solleva i manubri lateralmente con gomiti morbidi» · «Arriva circa all’altezza delle spalle» · «Scendi lentamente» | «Tieni i manubri ai lati con i gomiti leggermente piegati.» · «Solleva entrambe le braccia verso l'esterno fino a circa l'altezza delle spalle.» · «Scendi lentamente mantenendo la stessa posizione del busto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciare il busto» · «Sollevare le spalle» | «Slanciare i manubri facendo rimbalzare le ginocchia» · «Sollevare le spalle verso le orecchie» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell lateral raise» | «Alzate laterali» · «Dumbbell lateral raise» · «Alzate laterali ai manubri» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Leg extension · builtin-leg-extension</summary>

**Profilo proposto** · Forza · Quadricipiti · secondari vuoti · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i quadricipiti. Regola il perno in linea con il ginocchio. Estendi le gambe. Abbassa lentamente.» | «Estensione simultanea delle ginocchia su macchina. Il rullo trasmette il carico alla parte bassa delle gambe e il sedile stabilizza il bacino.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Regola il perno in linea con il ginocchio» · «Estendi le gambe» · «Abbassa lentamente» | «Regola sedile e rullo in modo che le ginocchia siano in linea con il perno della macchina.» · «Distendi entrambe le ginocchia con un movimento regolare.» · «Riabbassa il rullo senza far cadere il pacco pesi.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciare il carico» · «Sollevare il bacino» | «Sollevare il bacino per estendere le ginocchia» · «Lanciare il rullo verso l'alto con uno scatto» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Leg extension» | «Estensione delle ginocchia alla macchina» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Leg press · builtin-leg-press</summary>

**Profilo proposto** · Forza · Quadricipiti · secondari Glutei, Femorali · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i quadricipiti. Appoggia i piedi sulla pedana. Piega le ginocchia mantenendo il bacino sul sedile. Spingi senza rimbalzi.» | «Spinta simultanea delle gambe su pedana guidata. Il sedile sostiene il busto durante la flessione e l'estensione di anche e ginocchia.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia i piedi sulla pedana» · «Piega le ginocchia mantenendo il bacino sul sedile» · «Spingi senza rimbalzi» | «Posiziona entrambi i piedi sulla pedana con il bacino e la schiena sul sedile.» · «Avvicina la pedana piegando le ginocchia finché il bacino resta appoggiato.» · «Spingi con entrambi i piedi fino a estendere le gambe con controllo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Staccare il bacino» · «Bloccare violentemente le ginocchia» | «Scendere fino a far staccare il bacino dallo schienale» · «Far convergere le ginocchia durante la spinta» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Leg press» | «Pressa per le gambe» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Stretching elevatore della scapola · builtin-levator-scapulae-stretch</summary>

**Profilo proposto** · Stretching · Collo · secondari Spalle · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i muscoli del collo. Siediti con una spalla rilassata. Ruota la testa verso il lato opposto e guarda verso l’ascella. Mantieni delicatamente.» | «Allungamento laterale del collo con rotazione e flessione obliqua. La direzione dello sguardo caratterizza questo gesto rispetto all'inclinazione del trapezio superiore.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con una spalla rilassata» · «Ruota la testa verso il lato opposto e guarda verso l’ascella» · «Mantieni delicatamente» | «Siediti con le spalle rilassate e mantieni bassa la spalla del lato da allungare.» · «Ruota la testa verso il lato opposto e avvicina lo sguardo verso l'ascella.» · «Mantieni senza tirare la testa e registra il lato della spalla tenuta bassa.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Tirare la testa con forza» · «Forzare la rotazione» | «Alzare la spalla del lato in allungamento» · «Ruotare tutto il busto al posto del collo» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Levator scapulae stretch» | «Levator scapulae stretch» · «Allungamento dell’elevatore della scapola» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Affondi in avanti con manubri · builtin-lunge</summary>

**Profilo proposto** · Forza · Quadricipiti · secondari Glutei, Core · Manubri · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Affondi» | «Affondi in avanti con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Descrizione | «Esercizio di forza per i quadricipiti. Fai un passo mantenendo il busto stabile. Piega entrambe le ginocchia. Torna alla posizione iniziale.» | «Affondo dinamico con passo in avanti e ritorno alla posizione iniziale. La serie si registra per la gamba che fa il passo.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Fai un passo mantenendo il busto stabile» · «Piega entrambe le ginocchia» · «Torna alla posizione iniziale» | «Parti in piedi con i manubri ai fianchi e fai un passo in avanti.» · «Piega entrambe le ginocchia mantenendo il piede anteriore appoggiato.» · «Spingi sul piede anteriore per tornare in piedi e registra il lato che ha fatto il passo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Perdere stabilità del ginocchio» · «Cadere sul piede anteriore» | «Appoggiare soltanto l'avampiede della gamba anteriore» · «Far cedere verso l'interno il ginocchio anteriore» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell lunge» | «Affondi» · «Dumbbell lunge» · «Affondi avanti» · «Forward dumbbell lunge» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Leg curl sdraiato · builtin-lying-leg-curl</summary>

**Profilo proposto** · Forza · Femorali · secondari vuoti · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i femorali. Allinea le ginocchia al perno. Fletti le gambe verso i glutei. Rilascia lentamente.» | «Flessione simultanea delle ginocchia su macchina con il busto prono. L'anca è meno flessa rispetto alla versione da seduti.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Allinea le ginocchia al perno» · «Fletti le gambe verso i glutei» · «Rilascia lentamente» | «Sdraiati sulla macchina con le ginocchia allineate al perno e il rullo sopra i talloni.» · «Fletti entrambe le ginocchia portando il rullo verso i glutei.» · «Abbassa il rullo mantenendo il bacino sul supporto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare il bacino» · «Slanciare il carico» | «Sollevare il bacino nella parte alta» · «Far scendere il rullo senza controllarlo» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Lying leg curl» | «Lying leg curl» · «Leg curl prono» · «Prone leg curl» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Lat machine presa neutra · builtin-neutral-lat-pulldown</summary>

**Profilo proposto** · Forza · Schiena · secondari Bicipiti, Spalle · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Afferra la maniglia neutra. Porta i gomiti verso i fianchi. Rilascia lentamente.» | «Tirata verticale con maniglia neutra. I palmi rivolti uno verso l'altro distinguono la presa da quella della lat machine con barra pronata.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra la maniglia neutra» · «Porta i gomiti verso i fianchi» · «Rilascia lentamente» | «Regola il supporto delle cosce e afferra la maniglia con i palmi uno di fronte all'altro.» · «Porta la maniglia davanti al petto tirando i gomiti verso il basso.» · «Rilascia con controllo mantenendo il busto stabile.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciarsi all’indietro» · «Accorciare la corsa» | «Oscillare per iniziare la tirata» · «Tirare con i polsi piegati invece di guidare con i gomiti» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Neutral grip pulldown» | «Neutral grip pulldown» · «Pulldown presa neutra» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Military press · builtin-overhead-press</summary>

**Profilo proposto** · Forza · Spalle · secondari Tricipiti, Core · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli delle spalle. Parti con bilanciere davanti alle spalle. Spingi sopra la testa. Abbassa controllando il tronco.» | «Spinta verticale in piedi con bilanciere. Le braccia lavorano insieme e il tronco stabilizza il movimento.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti con bilanciere davanti alle spalle» · «Spingi sopra la testa» · «Abbassa controllando il tronco» | «Parti con il bilanciere davanti alle spalle e i piedi ben appoggiati.» · «Spingi la barra sopra la testa mantenendo il busto stabile.» · «Riabbassala alle spalle seguendo una traiettoria controllata.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Iperestendere la zona lombare» · «Usare le gambe» | «Usare una spinta delle gambe per sollevare la barra» · «Inarcare la schiena mentre la barra passa sopra il viso» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Military press» | «Distensioni sopra la testa con bilanciere» · «Barbell overhead press» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Estensioni tricipiti sopra la testa con manubrio · builtin-overhead-triceps-extension</summary>

**Profilo proposto** · Forza · Tricipiti · secondari vuoti · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Estensioni tricipiti sopra la testa» | «Estensioni tricipiti sopra la testa con manubrio» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i tricipiti. Porta il manubrio sopra la testa. Fletti i gomiti dietro la testa. Estendili con controllo.» | «Estensione dei gomiti con le braccia sollevate. Un solo manubrio è impugnato con entrambe le mani.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Porta il manubrio sopra la testa» · «Fletti i gomiti dietro la testa» · «Estendili con controllo» | «Afferra un manubrio con entrambe le mani e portalo sopra la testa in una posizione stabile.» · «Piega i gomiti accompagnando il manubrio dietro la testa.» · «Distendi insieme i gomiti mantenendo ferme le braccia il più possibile.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Forzare la mobilità delle spalle» | «Spingere il petto in avanti inarcando la schiena» · «Allargare i gomiti per spostare il peso» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Overhead dumbbell extension» | «Estensioni tricipiti sopra la testa» · «Overhead dumbbell extension» · «Estensioni sopra la testa a due mani» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching tricipiti sopra la testa · builtin-overhead-triceps-stretch</summary>

**Profilo proposto** · Stretching · Tricipiti · secondari Spalle · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i tricipiti. Solleva un braccio e piega il gomito. Accompagna il gomito con l’altra mano. Mantieni una tensione moderata.» | «Allungamento del tricipite di un braccio con gomito sopra la testa. La mano libera accompagna il gesto e modula la tenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Solleva un braccio e piega il gomito» · «Accompagna il gomito con l’altra mano» · «Mantieni una tensione moderata» | «Solleva il braccio del lato da allungare e piega il gomito portando la mano dietro la testa.» · «Con la mano libera accompagna leggermente il gomito verso l'alto e indietro.» · «Mantieni il busto stabile e registra il lato del braccio sollevato.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Tirare con forza» · «Inarcare la schiena» | «Spingere con forza il gomito con la mano libera» · «Inarcare la schiena per portare il braccio più indietro» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Overhead triceps stretch» | «Overhead triceps stretch» · «Allungamento tricipite con gomito alto» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Pallof press · builtin-pallof-press</summary>

**Profilo proposto** · Forza · Core · secondari vuoti · Cavi · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | Il lato corrisponde alla direzione del cavo rispetto al corpo. Ogni orientamento è una prestazione separata. |
| Descrizione | «Esercizio di forza per i muscoli del tronco. Posizionati lateralmente al cavo. Spingi le mani davanti al petto resistendo alla rotazione. Riporta le mani al petto.» | «Spinta orizzontale al cavo con trazione laterale. Il lavoro principale del tronco consiste nel resistere alla rotazione sul lato impostato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Posizionati lateralmente al cavo» · «Spingi le mani davanti al petto resistendo alla rotazione» · «Riporta le mani al petto» | «Mettiti di fianco al cavo e porta la maniglia davanti al petto con entrambe le mani.» · «Spingi la maniglia avanti senza ruotare torace o bacino.» · «Riporta le mani al petto. Registra la serie per il lato rivolto verso la carrucola.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare il busto» · «Trattenere il respiro» | «Ruotare verso la carrucola quando le braccia si distendono» · «Spostare il peso sui piedi per compensare la trazione» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Pallof press» | «Spinta antirotazione al cavo» · «Cable anti-rotation press» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>

<details>
<summary>Retroversione e antiversione del bacino · builtin-pelvic-tilt</summary>

**Profilo proposto** · Mobilità · Core · secondari Glutei · Corpo libero · Ripetizioni · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di mobilità per i muscoli del tronco. Sdraiati con ginocchia piegate. Alterna delicatamente retroversione e antiversione. Respira senza forzare.» | «Mobilità del bacino da supino. L'alternanza fra le due inclinazioni aiuta a distinguere il movimento del bacino da una spinta delle gambe.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con ginocchia piegate» · «Alterna delicatamente retroversione e antiversione» · «Respira senza forzare» | «Sdraiati con le ginocchia piegate e i piedi a terra.» · «Ruota il bacino per avvicinare la zona lombare al pavimento.» · «Inverti gradualmente la rotazione e torna al punto di partenza per completare il ciclo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Sollevare il bacino» · «Forzare la zona lombare» | «Sollevare il bacino come in un ponte» · «Spingere con i piedi per amplificare il movimento» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Pelvic tilt» | «Pelvic tilt» · «Inclinazioni del bacino da supino» · «Supine pelvic tilt» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching piriforme · builtin-piriformis-stretch</summary>

**Profilo proposto** · Stretching · Glutei · secondari Anche · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i glutei. Sdraiati con gambe piegate. Incrocia una caviglia sul ginocchio opposto. Avvicina la coscia senza forzare.» | «Allungamento da supino nella regione glutea della gamba incrociata. La posizione a figura quattro consente di modulare la tensione con la gamba di supporto.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con gambe piegate» · «Incrocia una caviglia sul ginocchio opposto» · «Avvicina la coscia senza forzare» | «Sdraiati con le ginocchia piegate e incrocia una caviglia sulla coscia opposta.» · «Avvicina la coscia di supporto al busto entro una corsa comoda.» · «Mantieni la posizione e registra il lato della gamba incrociata.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Torcere il ginocchio» · «Rimbalzare» | «Torcere o premere sul ginocchio della gamba incrociata» · «Avvicinare la coscia al busto con movimenti a scatto» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Piriformis stretch» | «Piriformis stretch» · «Allungamento del piriforme in figura quattro» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Plank · builtin-plank</summary>

**Profilo proposto** · Forza · Core · secondari Spalle, Glutei · Corpo libero · Durata · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di forza per i muscoli del tronco. Appoggia avambracci e punte dei piedi. Mantieni tronco e bacino allineati. Respira durante la tenuta.» | «Tenuta sugli avambracci e sulle punte dei piedi. Il tronco mantiene l'allineamento mentre il carico del corpo è distribuito sugli appoggi.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia avambracci e punte dei piedi» · «Mantieni tronco e bacino allineati» · «Respira durante la tenuta» | «Appoggia gli avambracci a terra con i gomiti sotto le spalle.» · «Solleva le ginocchia e allinea testa, tronco e bacino.» · «Mantieni la posizione respirando e interrompi quando perdi l'allineamento.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Trattenere il respiro» · «Lasciare cadere il bacino» | «Lasciare scendere il bacino durante la tenuta» · «Spingere i glutei molto in alto per alleggerire il tronco» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Front plank» | «Front plank» · «Plank sugli avambracci» · «Forearm plank» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Trazioni alla sbarra · builtin-pull-up</summary>

**Profilo proposto** · Forza · Schiena · secondari Bicipiti, Spalle · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Tracking predefinito | «reps_weight» | «reps» | La variante descrive un gesto dinamico a corpo libero. Il carico esterno resta facoltativo in una configurazione esplicita. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Afferra la sbarra. Tira i gomiti verso il basso sollevando il corpo. Scendi con controllo.» | «Tirata verticale a corpo libero alla sbarra con presa prona. Entrambe le braccia sollevano il corpo nella stessa ripetizione.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra la sbarra» · «Tira i gomiti verso il basso sollevando il corpo» · «Scendi con controllo» | «Afferra una sbarra stabile con i palmi in avanti e lascia le gambe ferme.» · «Tira i gomiti verso il basso per sollevare il corpo con controllo.» · «Scendi lentamente fino a ridistendere le braccia senza perdere la presa.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciarsi» · «Forzare il collo sopra la sbarra» | «Usare uno slancio delle gambe per iniziare la salita» · «Portare soltanto il mento in avanti per raggiungere la sbarra» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Pull-up» | «Pull-up» · «Trazioni presa prona» · «Pullups» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Piegamenti sulle braccia · builtin-push-up</summary>

**Profilo proposto** · Forza · Petto · secondari Tricipiti, Spalle, Core · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di forza per i pettorali. Appoggia mani e punte dei piedi. Abbassa il corpo in blocco. Spingi mantenendo il tronco stabile.» | «Spinta orizzontale a corpo libero. Le braccia lavorano insieme mentre il tronco mantiene il corpo allineato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia mani e punte dei piedi» · «Abbassa il corpo in blocco» · «Spingi mantenendo il tronco stabile» | «Appoggia le mani a terra vicino alla larghezza delle spalle e distendi le gambe.» · «Abbassa il petto piegando i gomiti e mantenendo tronco e bacino allineati.» · «Spingi con entrambe le mani per tornare alla posizione iniziale.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Lasciare cadere il bacino» · «Aprire eccessivamente i gomiti» | «Lasciare che il bacino scenda prima del petto» · «Allargare completamente i gomiti per guadagnare corsa» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Push-up» | «Push-up» · «Flessioni sulle braccia» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching quadricipiti · builtin-quadriceps-stretch</summary>

**Profilo proposto** · Stretching · Quadricipiti · secondari Anche · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i quadricipiti. Afferra una caviglia dietro il corpo. Avvicina il tallone al gluteo. Mantieni il bacino stabile.» | «Allungamento della parte anteriore della coscia in piedi con ginocchio piegato. La gamba di appoggio stabilizza il corpo mentre il lato sollevato viene registrato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra una caviglia dietro il corpo» · «Avvicina il tallone al gluteo» · «Mantieni il bacino stabile» | «Stai in piedi e usa un supporto per l'equilibrio se necessario.» · «Afferra la caviglia del lato da allungare e avvicina il tallone al gluteo.» · «Mantieni il bacino stabile e registra il lato della caviglia che tieni.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Tirare con forza» | «Spingere il bacino in avanti inarcando la schiena» · «Tirare lateralmente la caviglia trascinando il ginocchio» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Quadriceps stretch» | «Quadriceps stretch» · «Allungamento della parte anteriore della coscia» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Croci inverse con manubri · builtin-reverse-fly</summary>

**Profilo proposto** · Forza · Spalle · secondari Schiena · Manubri · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Croci inverse» | «Croci inverse con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli delle spalle. Inclina il busto con schiena stabile. Apri le braccia lateralmente. Ritorna lentamente.» | «Apertura simultanea delle braccia con busto inclinato. Il gesto coinvolge la parte posteriore delle spalle e la parte alta della schiena.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Inclina il busto con schiena stabile» · «Apri le braccia lateralmente» · «Ritorna lentamente» | «Inclina il busto dalle anche con i manubri sotto le spalle.» · «Apri le braccia ai lati mantenendo i gomiti leggermente piegati.» · «Riabbassa i manubri senza modificare l'inclinazione del busto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Usare slancio» · «Trasformare il gesto in rematore» | «Tirare i manubri al petto piegando molto i gomiti» · «Raddrizzare il busto per far salire il carico» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Reverse fly» | «Croci inverse» · «Reverse fly» · «Alzate per deltoidi posteriori» · «Dumbbell reverse fly» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stacco rumeno con bilanciere · builtin-romanian-deadlift</summary>

**Profilo proposto** · Forza · Femorali · secondari Glutei, Schiena, Core · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Stacco rumeno» | «Stacco rumeno con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i femorali. Fletti leggermente le ginocchia. Spingi indietro le anche con bilanciere vicino alle gambe. Ritorna estendendo le anche.» | «Estensione delle anche con bilanciere e ginocchia leggermente flesse. Il gesto carica la parte posteriore delle cosce e i glutei.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Fletti leggermente le ginocchia» · «Spingi indietro le anche con bilanciere vicino alle gambe» · «Ritorna estendendo le anche» | «Parti in piedi con il bilanciere vicino alle cosce e ammorbidisci le ginocchia.» · «Porta il bacino indietro tenendo la barra vicino alle gambe fino alla profondità che controlli.» · «Estendi le anche per tornare in piedi senza sporgerti all'indietro.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Arrotondare la schiena» · «Trasformare il gesto in squat» | «Abbassare la barra flettendo soprattutto le ginocchia» · «Allontanare la barra dalle gambe durante la discesa» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Romanian deadlift» | «Stacco rumeno» · «Romanian deadlift» · «RDL con bilanciere» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Piegamenti scapolari · builtin-scapular-pushup</summary>

**Profilo proposto** · Mobilità · Spalle · secondari Core · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Muscoli secondari | «chest» · «core» | «core» | Il gesto è scapolare a gomiti distesi. Il core mantiene l'allineamento, mentre il petto non è un bersaglio secondario utile al filtro editoriale. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di mobilità per i muscoli delle spalle. Parti in posizione di piegamento con gomiti estesi. Avvicina le scapole. Allontanale spingendo il pavimento.» | «Movimento delle scapole in appoggio sulle mani. Le braccia restano distese e il lavoro è visibile nel movimento delle spalle attorno al torace.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti in posizione di piegamento con gomiti estesi» · «Avvicina le scapole» · «Allontanale spingendo il pavimento» | «Parti in una posizione di piegamento con le braccia distese e il busto in linea.» · «Lascia avvicinare le scapole facendo scendere leggermente il torace.» · «Spingi il pavimento per allontanare le scapole mantenendo fermi i gomiti.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Piegare i gomiti» · «Lasciare cadere il bacino» | «Piegare i gomiti come in un piegamento completo» · «Lasciare scendere il bacino al posto del torace» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Scapular push-up» | «Scapular push-up» · «Flessioni scapolari» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Rematore da seduto al cavo · builtin-seated-cable-row</summary>

**Profilo proposto** · Forza · Schiena · secondari Bicipiti, Spalle · Cavi · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Rematore al cavo» | «Rematore da seduto al cavo» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Siediti con piedi stabili. Tira la maniglia verso l’addome. Ritorna senza oscillare.» | «Tirata orizzontale da seduti con resistenza al cavo. La maniglia si muove verso il tronco mentre entrambe le braccia lavorano insieme.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con piedi stabili» · «Tira la maniglia verso l’addome» · «Ritorna senza oscillare» | «Siediti con i piedi sui supporti e afferra la maniglia con entrambe le mani.» · «Porta i gomiti indietro tirando la maniglia verso l'addome.» · «Distendi le braccia con controllo mantenendo fermo il busto.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Slanciare il busto» · «Alzare le spalle» | «Dondolare avanti e indietro per muovere il carico» · «Arricciare i polsi alla fine della tirata» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Seated cable row» | «Rematore al cavo» · «Seated cable row» · «Pulley basso» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Calf raise da seduto · builtin-seated-calf-raise</summary>

**Profilo proposto** · Forza · Polpacci · secondari vuoti · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i polpacci. Siediti con supporti sulle cosce. Solleva i talloni. Scendi lentamente.» | «Sollevamento dei talloni da seduti alla macchina. La posizione a ginocchia flesse distingue questa variante da quella in piedi.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con supporti sulle cosce» · «Solleva i talloni» · «Scendi lentamente» | «Siediti, appoggia gli avampiedi sulla pedana e posiziona il cuscino sulle cosce.» · «Solleva entrambi i talloni senza muovere le ginocchia.» · «Riabbassali lentamente fino alla corsa che riesci a controllare.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Usare slancio» · «Accorciare inutilmente la corsa» | «Fare rimbalzare i talloni nella parte bassa» · «Spostare gli avampiedi sulla pedana durante la serie» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Seated calf raise» | «Seated calf raise» · «Sollevamento dei talloni da seduto» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching glutei da seduto · builtin-seated-glute-stretch</summary>

**Profilo proposto** · Stretching · Glutei · secondari Anche · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i glutei. Siediti con un piede a terra. Incrocia la caviglia opposta sulla coscia. Inclina il busto dalle anche.» | «Allungamento dei glutei a figura quattro da seduti. L'inclinazione del tronco regola la tenuta mantenendo il piede di appoggio a terra.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con un piede a terra» · «Incrocia la caviglia opposta sulla coscia» · «Inclina il busto dalle anche» | «Siediti su una seduta stabile e appoggia un piede a terra.» · «Porta la caviglia opposta sopra la coscia e inclina il busto dalle anche.» · «Mantieni entrambi i lati del bacino sulla seduta durante la tenuta.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Premere sul ginocchio» · «Curvare eccessivamente la schiena» | «Arrotondare la schiena per inclinarla più avanti» · «Premere il ginocchio della gamba incrociata verso il basso» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Seated figure four stretch» | «Seated figure four stretch» · «Figura quattro da seduto» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching femorali da seduto · builtin-seated-hamstring-stretch</summary>

**Profilo proposto** · Stretching · Femorali · secondari vuoti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i femorali. Siediti con una gamba distesa. Inclina il busto dalle anche. Mantieni una tensione moderata.» | «Allungamento dei femorali da seduti con una gamba distesa. La seduta sostiene il bacino mentre il busto si inclina verso la gamba in lavoro.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con una gamba distesa» · «Inclina il busto dalle anche» · «Mantieni una tensione moderata» | «Siediti con una gamba distesa e trova una posizione stabile per l'altra.» · «Inclina il busto dalle anche verso la gamba distesa, entro una tensione moderata.» · «Mantieni la posizione e registra il lato della gamba distesa.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare il contatto con il piede» · «Rimbalzare» | «Piegare soprattutto la zona lombare per arrivare più avanti» · «Tirare con le mani per raggiungere il piede» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Seated hamstring stretch» | «Seated hamstring stretch» · «Allungamento femorali in posizione seduta» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Leg curl seduto · builtin-seated-leg-curl</summary>

**Profilo proposto** · Forza · Femorali · secondari vuoti · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i femorali. Regola sedile e supporti. Fletti le ginocchia contro il rullo. Ritorna lentamente.» | «Flessione simultanea delle ginocchia da seduti. La posizione delle anche distingue questa variante dal leg curl prono.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Regola sedile e supporti» · «Fletti le ginocchia contro il rullo» · «Ritorna lentamente» | «Regola sedile e supporti con le ginocchia allineate al perno della macchina.» · «Fletti entrambe le ginocchia contro il rullo mantenendo le cosce ferme.» · «Ritorna con controllo fino a riestendere le gambe.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Staccare il bacino» · «Rimbalzare» | «Lasciare che le cosce si alzino dal sedile» · «Far risalire il rullo a scatti» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Seated leg curl» | «Seated leg curl» · «Leg curl da seduto» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Circonduzioni delle spalle · builtin-shoulder-circles</summary>

**Profilo proposto** · Mobilità · Spalle · secondari vuoti · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di mobilità per i muscoli delle spalle. Mantieni le braccia rilassate. Descrivi cerchi con le spalle. Inverti il senso.» | «Circonduzioni simultanee del cingolo scapolare in piedi. Le braccia restano rilassate e un giro completo vale una ripetizione.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Mantieni le braccia rilassate» · «Descrivi cerchi con le spalle» · «Inverti il senso» | «Mettiti in piedi con le braccia rilassate lungo i fianchi.» · «Fai descrivere alle spalle un cerchio ampio quanto riesci a controllare.» · «Torna al punto di partenza e distribuisci i cerchi nei due sensi.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare l’ampiezza» · «Irrigidire il collo» | «Disegnare i cerchi con le braccia invece che con le spalle» · «Spingere avanti la testa a ogni giro» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Shoulder circles» | «Shoulder circles» · «Rotazioni delle spalle» · «Shoulder rolls» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching quadricipiti sul fianco · builtin-side-lying-quadriceps-stretch</summary>

**Profilo proposto** · Stretching · Quadricipiti · secondari Anche · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i quadricipiti. Sdraiati sul fianco. Afferra la caviglia della gamba superiore. Avvicina il tallone al gluteo.» | «Allungamento dei quadricipiti sul fianco. L'appoggio laterale riduce la richiesta di equilibrio e rende distinta la posizione dalla variante in piedi.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati sul fianco» · «Afferra la caviglia della gamba superiore» · «Avvicina il tallone al gluteo» | «Sdraiati su un fianco con bacino e spalle allineati.» · «Piega la gamba superiore e afferra la caviglia avvicinando il tallone al gluteo.» · «Mantieni le ginocchia vicine e registra il lato della gamba superiore.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare il bacino» · «Forzare il ginocchio» | «Rotolare indietro con il bacino per afferrare la caviglia» · «Portare il ginocchio superiore molto avanti invece di allineare le cosce» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Side lying quad stretch» | «Side lying quad stretch» · «Allungamento del quadricipite sul fianco» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Plank laterale · builtin-side-plank</summary>

**Profilo proposto** · Forza · Core · secondari Spalle, Glutei · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Descrizione | «Esercizio di forza per i muscoli del tronco. Appoggia un avambraccio sotto la spalla. Solleva il bacino. Mantieni l’allineamento respirando.» | «Tenuta laterale su un avambraccio. Il lato registrato è quello dell'avambraccio in appoggio.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia un avambraccio sotto la spalla» · «Solleva il bacino» · «Mantieni l’allineamento respirando» | «Sdraiati su un fianco e appoggia il gomito sotto la spalla.» · «Solleva il bacino mantenendo testa, tronco e gambe allineati.» · «Mantieni respirando e registra il lato dell'avambraccio a terra.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare il tronco» · «Affondare nella spalla» | «Lasciare cadere il bacino verso il pavimento» · «Ruotare il torace verso terra per guadagnare stabilità» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Side plank» | «Side plank» · «Plank sul fianco» · «Ponte laterale» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>French press da sdraiato con bilanciere · builtin-skull-crusher</summary>

**Profilo proposto** · Forza · Tricipiti · secondari vuoti · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «French press» | «French press da sdraiato con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i tricipiti. Sdraiati con bilanciere sopra il petto. Fletti i gomiti portandolo verso la testa. Estendi lentamente.» | «Estensione dei gomiti su panca con bilanciere. La posizione da sdraiati distingue questo esercizio dalle estensioni sopra la testa eseguite in posizione verticale.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati con bilanciere sopra il petto» · «Fletti i gomiti portandolo verso la testa» · «Estendi lentamente» | «Sdraiati sulla panca e porta il bilanciere sopra il petto con le braccia estese.» · «Piega i gomiti accompagnando la barra verso la fronte con controllo.» · «Estendi entrambi i gomiti mantenendo stabile la posizione delle braccia.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Aprire eccessivamente i gomiti» · «Perdere controllo del carico» | «Trasformare la risalita in una spinta di spalla» · «Abbassare la barra troppo velocemente verso la fronte» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Lying triceps extension» | «French press» · «Lying triceps extension» · «Skull crusher» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Squat con bilanciere · builtin-squat</summary>

**Profilo proposto** · Forza · Quadricipiti · secondari Glutei, Core, Femorali · Bilanciere · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Squat bilanciere» | «Squat con bilanciere» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i quadricipiti. Posiziona il bilanciere sulle spalle. Fletti anche e ginocchia mantenendo i piedi stabili. Risali spingendo sul pavimento.» | «Squat con bilanciere appoggiato sulla parte alta della schiena. Anche e ginocchia si flettono e si estendono mentre il carico rimane sopra gli appoggi.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Posiziona il bilanciere sulle spalle» · «Fletti anche e ginocchia mantenendo i piedi stabili» · «Risali spingendo sul pavimento» | «Posiziona il bilanciere sulla parte alta della schiena e trova un appoggio stabile.» · «Scendi piegando anche e ginocchia con i piedi completamente a terra.» · «Risali spingendo con entrambi i piedi e tenendo il carico sopra gli appoggi.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Perdere stabilità dei piedi» · «Forzare la profondità» | «Sollevare i talloni in discesa» · «Far convergere le ginocchia mentre risali» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Barbell squat» | «Squat bilanciere» · «Barbell squat» · «Back squat» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Calf raise in piedi · builtin-standing-calf-raise</summary>

**Profilo proposto** · Forza · Polpacci · secondari vuoti · Macchina · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i polpacci. Appoggia gli avampiedi sulla pedana. Solleva i talloni. Abbassali con controllo.» | «Sollevamento dei talloni in piedi alla macchina. Le ginocchia restano quasi distese mentre le caviglie muovono il carico.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia gli avampiedi sulla pedana» · «Solleva i talloni» · «Abbassali con controllo» | «Posiziona le spalle sotto i supporti e gli avampiedi sulla pedana.» · «Solleva insieme i talloni mantenendo morbide le ginocchia.» · «Abbassa lentamente i talloni senza rimbalzare.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Rimbalzare» · «Ruotare le caviglie» | «Piegare e distendere le ginocchia per spingere il carico» · «Ruotare gli appoggi o spostarsi sul bordo dei piedi» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Standing calf raise» | «Standing calf raise» · «Sollevamento dei talloni in piedi» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching polpacci al muro a ginocchio disteso · builtin-standing-calf-wall-stretch</summary>

**Profilo proposto** · Stretching · Polpacci · secondari vuoti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Stretching polpacci al muro» | «Stretching polpacci al muro a ginocchio disteso» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i polpacci. Porta una gamba indietro con ginocchio disteso. Mantieni il tallone a terra. Avanza verso il muro.» | «Tenuta in appoggio al muro per il polpaccio della gamba posteriore. Il ginocchio disteso distingue questa variante dallo stretching del soleo a ginocchio piegato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Porta una gamba indietro con ginocchio disteso» · «Mantieni il tallone a terra» · «Avanza verso il muro» | «Appoggia le mani alla parete e porta dietro un piede rivolto in avanti.» · «Fai avanzare il busto mantenendo disteso il ginocchio posteriore e appoggiato il tallone.» · «Mantieni la tensione moderata e registra il lato posteriore.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare il piede» · «Sollevare il tallone» | «Piegare il ginocchio posteriore per cercare più corsa» · «Lasciare sollevare il tallone mentre avanzi» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Wall calf stretch» | «Stretching polpacci al muro» · «Wall calf stretch» · «Stretching gastrocnemio al muro» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching femorali in piedi · builtin-standing-hamstring-stretch</summary>

**Profilo proposto** · Stretching · Femorali · secondari vuoti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i femorali. Porta un tallone davanti a te. Inclina il busto dalle anche. Mantieni il ginocchio morbido.» | «Allungamento dei femorali in appoggio asimmetrico. Il tallone avanti identifica la gamba che riceve la tenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Porta un tallone davanti a te» · «Inclina il busto dalle anche» · «Mantieni il ginocchio morbido» | «Porta un tallone davanti a te con il piede rivolto in avanti.» · «Porta indietro il bacino e inclina il busto mantenendo morbido il ginocchio anteriore.» · «Sostieni la posizione senza rimbalzare e registra il lato anteriore.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Curvare eccessivamente la schiena» · «Rimbalzare» | «Arrotondare la schiena per avvicinarsi al piede» · «Bloccare il ginocchio in iperestensione» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Standing hamstring stretch» | «Standing hamstring stretch» · «Allungamento femorali con tallone avanti» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching dorsali al muro · builtin-standing-lat-wall-stretch</summary>

**Profilo proposto** · Stretching · Schiena · secondari Spalle · Corpo libero · Durata · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di allungamento per i muscoli del dorso. Appoggia le mani al muro. Porta indietro le anche inclinando il busto. Mantieni respirando.» | «Allungamento simultaneo dei dorsali in piedi con le mani piatte sulla parete. Il contatto al muro permette un appoggio senza afferrare un sostegno.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia le mani al muro» · «Porta indietro le anche inclinando il busto» · «Mantieni respirando» | «Appoggia entrambi i palmi al muro e fai un passo indietro.» · «Porta il bacino indietro inclinandoti dalle anche fino a sentire tensione lungo i fianchi.» · «Mantieni le mani appoggiate e torna in piedi con controllo.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Forzare la flessione delle spalle» · «Inarcare la schiena» | «Cercare più ampiezza inarcando la zona lombare» · «Far cedere un braccio perdendo il contatto con la parete» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Standing wall lat stretch» | «Standing wall lat stretch» · «Allungamento dorsali in appoggio al muro» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching quadricipiti in piedi · builtin-standing-quadriceps-stretch</summary>

**Profilo proposto** · Stretching · Quadricipiti · secondari Anche · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i quadricipiti. Usa un supporto per l’equilibrio. Afferra una caviglia dietro di te. Mantieni le ginocchia vicine.» | «Allungamento dei quadricipiti in piedi con il tallone verso il gluteo. Un supporto stabile può semplificare l'equilibrio durante la tenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Usa un supporto per l’equilibrio» · «Afferra una caviglia dietro di te» · «Mantieni le ginocchia vicine» | «Appoggia una mano a un supporto stabile se serve.» · «Piega il ginocchio del lato da allungare e afferra la caviglia dietro di te.» · «Tieni le cosce vicine, respira e registra il lato della gamba piegata.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Tirare lateralmente il ginocchio» | «Spostare il ginocchio molto all'esterno» · «Portare il bacino avanti perdendo l'allineamento del tronco» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Standing quad stretch» | «Standing quad stretch» · «Allungamento quadricipite in piedi» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Step-up con manubri · builtin-step-up</summary>

**Profilo proposto** · Forza · Quadricipiti · secondari Glutei, Core · Manubri · Ripetizioni e carico · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Step-up» | «Step-up con manubri» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di forza per i quadricipiti. Appoggia tutto il piede sul rialzo. Sali spingendo con la gamba sul rialzo. Scendi lentamente.» | «Salita su rialzo con manubri. La gamba sul rialzo guida la ripetizione e determina il lato registrato.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia tutto il piede sul rialzo» · «Sali spingendo con la gamba sul rialzo» · «Scendi lentamente» | «Tieni i manubri ai fianchi e appoggia un piede interamente sul rialzo stabile.» · «Sali spingendo con quel piede e mantenendo il bacino orientato in avanti.» · «Scendi con controllo e registra il lato della gamba che ha guidato la salita.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Spingersi troppo con il piede a terra» · «Usare un rialzo instabile» | «Spingersi prevalentemente con il piede a terra» · «Appoggiare solo una parte del piede sul rialzo» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Dumbbell step-up» | «Step-up» · «Dumbbell step-up» · «Salita su rialzo con manubri» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Pulldown al cavo a braccia tese · builtin-straight-arm-pulldown</summary>

**Profilo proposto** · Forza · Schiena · secondari Tricipiti, Core · Cavi · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Pulldown braccia tese» | «Pulldown al cavo a braccia tese» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i muscoli del dorso. Afferra la barra alta con gomiti appena flessi. Portala verso le cosce. Ritorna mantenendo il busto stabile.» | «Estensione delle spalle al cavo alto con i gomiti quasi fermi. Il movimento si distingue dalla tirata verticale con flessione dei gomiti.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Afferra la barra alta con gomiti appena flessi» · «Portala verso le cosce» · «Ritorna mantenendo il busto stabile» | «Afferra la barra al cavo alto con entrambe le mani e ammorbidisci i gomiti.» · «Porta la barra verso le cosce mantenendo quasi costante l'angolo dei gomiti.» · «Riporta le braccia in alto con controllo senza inarcare la schiena.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Piegare molto i gomiti» · «Inarcare la schiena» | «Piegare molto i gomiti come in una lat machine» · «Spingere il busto avanti e indietro per muovere il cavo» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Straight arm pulldown» | «Pulldown braccia tese» · «Straight arm pulldown» · «Pullover al cavo in piedi» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching femorali da supino · builtin-supine-hamstring-stretch</summary>

**Profilo proposto** · Stretching · Femorali · secondari vuoti · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i femorali. Sdraiati e solleva una gamba sostenendo la coscia. Estendi gradualmente il ginocchio. Mantieni respirando.» | «Allungamento dei femorali da supino. Il tronco appoggiato permette di regolare l'estensione del ginocchio con la coscia sostenuta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sdraiati e solleva una gamba sostenendo la coscia» · «Estendi gradualmente il ginocchio» · «Mantieni respirando» | «Sdraiati e solleva la coscia del lato da allungare sostenendola con le mani.» · «Estendi gradualmente il ginocchio finché avverti tensione dietro la coscia.» · «Mantieni il bacino appoggiato e registra il lato della gamba sollevata.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Tirare la gamba con forza» · «Sollevare il bacino» | «Tirare direttamente sul ginocchio per distendere la gamba» · «Sollevare il bacino o la testa per guadagnare corsa» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Supine hamstring stretch» | «Supine hamstring stretch» · «Allungamento femorali da sdraiato» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Estensioni toraciche su foam roller · builtin-thoracic-extension</summary>

**Profilo proposto** · Mobilità · Schiena · secondari vuoti · Foam roller · Ripetizioni · Nessuna

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Estensioni toraciche» | «Estensioni toraciche su foam roller» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Descrizione | «Esercizio di mobilità per i muscoli del dorso. Posiziona il rullo sotto il dorso. Sostieni la testa e estendi dolcemente il torace. Ritorna e cambia posizione.» | «Mobilità in estensione del tratto toracico con il foam roller come fulcro. La posizione del rullo determina quale tratto del dorso si muove.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Posiziona il rullo sotto il dorso» · «Sostieni la testa e estendi dolcemente il torace» · «Ritorna e cambia posizione» | «Sdraiati con il rullo trasversale sotto la parte alta del dorso e sostieni la testa con le mani.» · «Apri il torace sopra il rullo mantenendo il bacino stabile.» · «Ritorna con controllo. Sposta il rullo se vuoi lavorare su un altro punto del tratto toracico.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Premere sulla zona lombare» · «Forzare l’estensione» | «Posizionare il rullo sotto la zona lombare» · «Tirare la testa con le mani per guadagnare ampiezza» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Foam roller thoracic extension» | «Estensioni toraciche» · «Foam roller thoracic extension» · «Estensioni toraciche sul rullo» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Rotazioni toraciche in quadrupedia · builtin-thoracic-rotation</summary>

**Profilo proposto** · Mobilità · Schiena · secondari Spalle · Corpo libero · Ripetizioni · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Nome | «Rotazioni toraciche» | «Rotazioni toraciche in quadrupedia» | Il titolo specifica la variante, la posizione o lo strumento documentato. Il titolo precedente rimane tra gli alias. |
| Descrizione | «Esercizio di mobilità per i muscoli del dorso. Parti in quadrupedia con una mano dietro la testa. Ruota il torace verso l’alto. Ritorna lentamente.» | «Rotazione del torace in appoggio su tre punti. La serie si registra per il lato del braccio che apre il movimento.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Parti in quadrupedia con una mano dietro la testa» · «Ruota il torace verso l’alto» · «Ritorna lentamente» | «In quadrupedia, porta una mano dietro la testa e mantieni l'altra a terra.» · «Ruota il torace aprendo il gomito della mano sollevata.» · «Riporta il gomito verso il basso e registra il lato del braccio mobile.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare soprattutto il bacino» · «Forzare il collo» | «Girare il bacino insieme al torace» · «Aprire il gomito tirando la testa con la mano» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Thoracic rotation» | «Rotazioni toraciche» · «Thoracic rotation» · «Rotazioni della colonna toracica» · «Quadruped thoracic rotation» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Dip alle parallele · builtin-triceps-dip</summary>

**Profilo proposto** · Forza · Tricipiti · secondari Petto, Spalle · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Tracking predefinito | «reps_weight» | «reps» | La variante descrive un gesto dinamico a corpo libero. Il carico esterno resta facoltativo in una configurazione esplicita. |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i tricipiti. Sostieniti sulle parallele. Fletti i gomiti entro una corsa confortevole. Spingi verso l’alto.» | «Spinta a corpo libero fra due parallele. Le braccia lavorano insieme e il busto rimane relativamente verticale per questa variante orientata ai tricipiti.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Sostieniti sulle parallele» · «Fletti i gomiti entro una corsa confortevole» · «Spingi verso l’alto» | «Sostieniti sulle parallele con entrambe le mani e le spalle stabili.» · «Piega i gomiti e scendi finché controlli la posizione delle spalle.» · «Spingi sulle parallele per tornare alla posizione iniziale.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Scendere oltre la mobilità disponibile» · «Rimbalzare» | «Scendere oltre la corsa controllabile delle spalle» · «Oscillare con le gambe per superare la risalita» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Parallel bar dip» | «Parallel bar dip» · «Dip per tricipiti» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Pushdown tricipiti · builtin-triceps-pushdown</summary>

**Profilo proposto** · Forza · Tricipiti · secondari vuoti · Cavi · Ripetizioni e carico · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di forza per i tricipiti. Tieni i gomiti vicino ai fianchi. Estendi gli avambracci verso il basso. Ritorna lentamente.» | «Estensione simultanea dei gomiti con cavo alto. Il lavoro si concentra sui tricipiti mentre la parte superiore delle braccia rimane vicina al busto.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Tieni i gomiti vicino ai fianchi» · «Estendi gli avambracci verso il basso» · «Ritorna lentamente» | «Afferra l'impugnatura del cavo alto e porta i gomiti vicino ai fianchi.» · «Distendi insieme i gomiti verso il basso tenendo ferme le braccia.» · «Lascia risalire l'impugnatura con controllo fino alla partenza.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Muovere le spalle» · «Spingere con il peso del corpo» | «Premere con il peso del busto per estendere i gomiti» · «Allontanare i gomiti dai fianchi mentre risale il cavo» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Triceps pushdown» | «Triceps pushdown» · «Estensioni tricipiti al cavo alto» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching tricipiti · builtin-triceps-stretch</summary>

**Profilo proposto** · Stretching · Tricipiti · secondari Spalle · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i tricipiti. Porta un braccio sopra la testa. Piega il gomito e accompagnalo con l’altra mano. Mantieni senza forzare.» | «Allungamento del tricipite con un braccio sopra la testa. La posizione piegata del gomito consente di modulare la tensione con la mano opposta.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Porta un braccio sopra la testa» · «Piega il gomito e accompagnalo con l’altra mano» · «Mantieni senza forzare» | «Alza il braccio da allungare e porta la mano dietro la testa piegando il gomito.» · «Avvicina leggermente il gomito alla testa aiutandoti con la mano libera.» · «Mantieni respirando e registra il lato del braccio piegato.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Tirare il gomito con forza» · «Inarcare la schiena» | «Tirare con forza sul gomito per aumentare la tenuta» · «Spingere le costole in fuori per sollevare il braccio» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Triceps stretch» | «Triceps stretch» · «Allungamento del tricipite da sopra la testa» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Stretching trapezio superiore · builtin-upper-trap-stretch</summary>

**Profilo proposto** · Stretching · Collo · secondari Spalle · Corpo libero · Durata · Unilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «unilateral» | La posizione o il gesto di lavoro si esegue separatamente per lato, come specificato dalle nuove istruzioni. |
| Descrizione | «Esercizio di allungamento per i muscoli del collo. Siediti con spalle rilassate. Inclina la testa lateralmente. Mantieni senza tirare.» | «Allungamento laterale della regione tra collo e spalla. L'inclinazione della testa con lo sguardo avanti distingue il gesto dalla variante con rotazione.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Siediti con spalle rilassate» · «Inclina la testa lateralmente» · «Mantieni senza tirare» | «Siediti con lo sguardo davanti e le spalle rilassate.» · «Inclina la testa allontanando l'orecchio dalla spalla del lato da allungare.» · «Mantieni senza tirare la testa e registra il lato della spalla opposta all'inclinazione.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Ruotare bruscamente il collo» · «Sollevare la spalla» | «Alzare la spalla verso l'orecchio durante la tenuta» · «Girare il viso verso il pavimento spostando il gesto verso una rotazione» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Upper trapezius stretch» | «Upper trapezius stretch» · «Allungamento trapezio superiore» · «Inclinazione laterale del collo» | Mantiene le ricerche precedenti e aggiunge sinonimi o nomi alternativi distinti. |

</details>

<details>
<summary>Wall slides · builtin-wall-slides</summary>

**Profilo proposto** · Mobilità · Spalle · secondari Schiena · Corpo libero · Ripetizioni · Bilaterale

| Campo | Prima | Proposta | Motivazione |
| --- | --- | --- | --- |
| Lateralità predefinita | «none» | «bilateral» | I due arti eseguono il gesto nello stesso momento e la scheda propone una sola esecuzione per serie. |
| Descrizione | «Esercizio di mobilità per i muscoli delle spalle. Appoggia gli avambracci al muro. Falli scorrere verso l’alto. Ritorna mantenendo il tronco stabile.» | «Scorrimento delle braccia al muro per la mobilità delle spalle e il controllo delle scapole. Le braccia si muovono insieme.» | Spiega finalità e caratteristiche della variante. Riduce la ripetizione della sequenza operativa presente nel testo v4. |
| Istruzioni | «Appoggia gli avambracci al muro» · «Falli scorrere verso l’alto» · «Ritorna mantenendo il tronco stabile» | «Appoggia entrambi gli avambracci alla parete con i gomiti sotto le spalle.» · «Fai scorrere le braccia verso l'alto mantenendo il tronco fermo.» · «Riporta gli avambracci alla posizione di partenza.» | Distingue impostazione, gesto e ritorno o tenuta. Specifica appoggi e lato attivo quando rilevanti. |
| Errori comuni | «Inarcare la schiena» · «Forzare il contatto» | «Inarcare la zona lombare per arrivare più in alto» · «Perdere il contatto di un avambraccio durante la salita» | Rende riconoscibili due compensi osservabili nell'impostazione specifica del movimento. |
| Alias | «Wall slides» | «Scivolamenti al muro» · «Scivolamenti delle braccia alla parete» | Sostituisce l’alias che replicava il titolo con termini utili alla ricerca. |

</details>
