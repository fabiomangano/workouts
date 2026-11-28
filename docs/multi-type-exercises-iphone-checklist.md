# Collaudo multitype su iPhone

**Esito da registrare** · modello iPhone, versione iOS, build A e B, ora e fuso del test, origin di staging, esito e allegati per i casi falliti.

Usa Safari e la PWA installata su un origin HTTPS di staging con soli dati sintetici. Prepara la build A precedente al refactoring con Dexie v1, catalogo v3 e ZIP v6 e la build B candidata con Dexie v2, catalogo v4 e ZIP v7. Per la prova di aggiornamento con timer usa la build B e una seconda build multitype, con un numero di versione distinto. Conserva gli ZIP fuori dall'app, con nomi che identifichino build e ora di esportazione. [Procedura di rilascio e rollback](multi-type-exercises-phase-10.md#rilascio-e-rollback)

## Installazione, migrazione e dati

| Fatto | Prova | Risultato atteso |
| --- | --- | --- |
| ☐ | Apri A in Safari, aggiungila alla schermata Home e avviala dall'icona. Controlla Impostazioni → Informazioni. | Apertura standalone. Versione applicativa attesa e catalogo 3. Header e navigazione fuori dalle aree di sistema. |
| ☐ | Prepara una scheda attiva e una inattiva, un esercizio custom con foto locale, un builtin personalizzato, serie uniformi e personalizzate e una sessione storica parziale con note. Registra un carico mancante e un carico `0`. | Le due schede e le prestazioni sono distinguibili. Foto, video associato, note e carichi corrispondono alla fixture. |
| ☐ | Da Dati e backup esporta lo ZIP v6 prima di passare a B. Verifica il ripristino su un'istanza v1 isolata. | Archivio utilizzabile. Valori, media e relazioni originali presenti dopo il restore. |
| ☐ | Aggiorna da A a B sullo stesso origin. Controlla Informazioni, la scheda e il dettaglio della sessione precedente, poi chiudi e riapri. | Catalogo 4. Schede, override, foto, note e set conservati. Storico parziale, peso zero visibile e dato mancante riconoscibile. Le riaperture lasciano i record invariati. |
| ☐ | Esporta ZIP v7 da B con una sessione attiva e un timer in pausa. Importalo in una seconda istanza B isolata. Riapri la sessione. | Serie confermate, target scelti, lato e timer in pausa conservati. La prova usa un'istanza separata dall'archivio di origine. |
| ☐ | Su un'istanza di test, prova un archivio incompatibile e un file interrotto o danneggiato. | Importazione rifiutata. I dati preesistenti restano consultabili. |

## Allenamento e offline

| Fatto | Prova | Risultato atteso |
| --- | --- | --- |
| ☐ | Con la PWA installata e già caricata online, attiva modalità aereo, disattiva Wi‑Fi e riapri l'app. Cerca un esercizio, creane uno e aggiungilo a una scheda. | Home, catalogo, ricerca, scritture e configurazione disponibili. La foto locale si apre. Un video esterno richiede rete. |
| ☐ | Forza · avvia una sessione offline, modifica ripetizioni e carico con tastiera e stepper, conferma una serie, metti in pausa il recupero, usa −15 s e +15 s, riprendi e salta. Termina la sessione. | Prestazione esatta nello storico e recupero solo tra serie. Il valore programmato della scheda resta quello originale. |
| ☐ | Posturale · usa mobilità e respirazione con target di più minuti e recupero zero. Avvia, metti in pausa, riprendi, interrompi e registra anche una durata manuale. | Countdown e valori effettivi leggibili. Pausa esclusa dalla durata. Il riepilogo mostra l'esecuzione a tempo e le metriche universali. |
| ☐ | Unilaterale · esegui uno stretching su entrambi i lati. Inizia da destra, conferma, passa a sinistra e registra una durata differente. Ripeti con una scheda che richiede solo sinistra. | Nessun recupero tra lati della stessa serie. Una serie logica completata dopo l'ultimo lato richiesto. Lo storico mostra i lati e i valori corretti. |
| ☐ | Misto · includi tutti e quattro i tracking mode, cambia ordine di consultazione con la lista, fai swipe e torna indietro durante un recupero. Prova un nuovo timer mentre un altro è attivo. | Posizione e associazione del timer conservate. Il recupero resta consultabile. Il foglio di conferma identifica il timer da sostituire. |
| ☐ | Termina la sessione mista con un solo lato di una serie confermato. Apri il riepilogo dalla Home e dallo Storico. Chiudi, riapri offline e poi torna online. | Percentuale e metriche parziali. Il lato non confermato si distingue da `0`. Risultati e note identici nelle due viste, anche dopo il ritorno online. |
| ☐ | Configura 45 s, interrompi dopo 17 s effettivi e conferma. Apri l'allenamento successivo con la stessa configurazione. | Storico a 17 s. Target proposto di 45 s. Un cambio esplicito del target in scheda ha precedenza. |

## Timer, gesto e aggiornamento

| Fatto | Prova | Risultato atteso |
| --- | --- | --- |
| ☐ | Avvia un timer da 45 s, blocca lo schermo per circa 10 s, quindi riapri. Ripeti mandando Workouts in background. | Residuo ricostruito dall'ora di scadenza. La prestazione rimane in attesa di conferma. |
| ☐ | Avvia un timer breve e resta a schermo bloccato oltre la scadenza. Ripeti in modalità aereo. | Al ritorno il timer mostra la scadenza una sola volta. Nessuna conferma o partenza del recupero senza azione. Il test osserva il ripristino al ritorno. |
| ☐ | Metti in pausa il countdown, chiudi la PWA e riaprila dopo almeno 30 s. Ripeti con un recupero. | Il tempo residuo in pausa e l'associazione a serie o lato restano identici. |
| ☐ | Con timer attivo, prova swipe su area libera, campi e selettori. Apri la tastiera numerica su carico e durata. Verifica titoli lunghi e rotazione di orientamento se il sistema la consente. | Nessuno swipe accidentale sui controlli. Focus visibile, campi utilizzabili, navigazione e timer senza sovrapposizioni o overflow. Gli inset superiore e inferiore restano rispettati. |
| ☐ | Attiva Riduci movimento nelle impostazioni iOS. Con VoiceOver consulta un countdown, seleziona un lato e apri un risultato storico. | Cambi di stato leggibili e controlli descritti. Nessun annuncio del countdown a ogni tick. Stato dei lati distinguibile attraverso testo e simboli. |
| ☐ | Con una sessione multitype in corso e timer in pausa, rendi disponibile una nuova build sullo stesso origin. Usa Verifica aggiornamenti e riapri l'app. | L'aggiornamento assistito aspetta la fine della sessione. La riapertura conserva timer, target e prestazioni indipendentemente dall'eventuale attivazione del worker dopo la chiusura dell'ultimo client. |
| ☐ | Concludi la sessione. Se la build precedente è ancora caricata, prova Più tardi. Con un'altra scheda sullo stesso origin prova Aggiorna ora, poi chiudila e riprova. | Il rinvio lascia l'app usabile. Con un secondo client, l'attivazione assistita chiede di chiuderlo. Dopo l'aggiornamento si vede la versione nuova. Prestazioni e target confermati rimangono consultabili offline. |

Il sistema iOS può sospendere JavaScript. Il timer usa il tempo di sistema al ritorno e conserva il residuo in pausa. Suoni, vibrazione e notifiche durante la sospensione non fanno parte dell'esito atteso.

**Esito finale** · data, dispositivo, build e annotazioni. Il rilascio resta in attesa del collaudo e dell'approvazione del proprietario.
