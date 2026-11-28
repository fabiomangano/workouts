# Gym Tracker · Fase 7 del motore dei timer

## Architettura e assessment

Dexie v2 aveva già un solo campo `timer` per sessione, con identificativi della riga, della serie e del lato, scadenza assoluta o residuo da pausa, durata iniziale e revisione. La fase 7 mantiene store e indici. Il timer appartiene alla sessione che lo contiene. La navigazione usa `lastSessionExerciseId` e continua a poter cambiare esercizio durante un countdown.

- `session-timer.ts` definisce le transizioni pure e calcola durata, residuo, trascorso e progresso. Usa millisecondi e riceve il timestamp della singola operazione.
- `workout-session.ts` applica le transizioni e risolve target, associazioni e revisione nella transazione IndexedDB. `session-timing.ts` riusa le regole di completamento delle serie logiche e produce la prestazione misurata da proporre.
- `createSessionTimerEngine` lega il motore a una sessione, accetta un clock e un repository sostituibili nei test ed espone comandi, ripristino e conferma.
- `useSessionTimer` usa `useSyncExternalStore` e una sola osservazione Dexie per sessione montata, condivisa tra i consumer. Il controllo periodico a 250 ms aggiorna il valore visibile mentre il timer è in esecuzione e riconcilia la scadenza. Le scritture avvengono sulle transizioni. Gli ultimi consumer in uscita rilasciano osservazione, intervallo e listener. L’hook è pronto per l’integrazione nella fase 8.

Il record aggiunge `adjustedDurationMs` facoltativo per il recupero e `finish` facoltativo per gli esiti che richiedono un motivo distinto. Il formato ZIP resta v7 e legge le forme già esportate. La forma precedente di `finished`, con il solo `endsAt`, rappresenta una scadenza naturale. Un’app precedente con validazione rigorosa può rifiutare gli archivi nuovi che contengono i campi aggiunti.

## State machine

| Comando | Stato di partenza | Stato salvato ed effetto |
| --- | --- | --- |
| `start` | Idle, terminato o running già scaduto | Running con scadenza assoluta. L’API ricava la durata dal target scelto per quella specifica esecuzione oppure dal recupero della riga. |
| `start` sullo stesso timer attivo | Running o Paused | Invariato. Un doppio invio con revisione obsoleta restituisce un conflitto di revisione. |
| `start` su un timer diverso | Running o Paused | Conflitto `replacement`. Con `replace: true` e la revisione del conflitto, il nuovo timer sostituisce quello precedente. |
| `pause` | Running | Paused con il residuo salvato. |
| `resume` | Paused | Running con nuova scadenza calcolata dal residuo. |
| `reset` | Running, Paused o terminato | Paused con durata iniziale e tempo trascorso azzerato. La ripresa richiede un’azione esplicita. |
| `cancel` | Timer presente | Idle. Rimozione del timer, evento `cancelled` e incremento della revisione. |
| `interrupt` | Esecuzione Running o Paused | Terminato con motivo `interrupted` e residuo congelato per ricavare il tempo effettivo. |
| `skip` | Recupero Running o Paused | Terminato con motivo `skipped`. Il residuo al salto permette di conservare il tempo effettivamente trascorso in recupero. |
| `adjust` | Recupero Running o Paused | ±15 s al residuo. Mantiene lo stato di pausa o esecuzione e il tempo già trascorso. A zero termina con motivo `adjusted_to_zero`. |
| `expire` | Running alla scadenza o oltre | Terminato, con la scadenza originale e motivo esposto `expired`. Su un timer assente, in pausa, terminato o ancora entro il termine è invariato. |

Quando una pausa, ripresa, interruzione, regolazione o salto raggiunge un timer running già scaduto, il risultato segnala la scadenza naturale. Le operazioni incompatibili restituiscono `invalid`. Reset e annullamento restano comandi espliciti anche dopo la scadenza.

## Contratti TypeScript e revisioni

- `TimerAddress` identifica `sessionExerciseId` e `setId`. `kind: "exercise"` richiede `side: "single" | "left" | "right"`. Il recupero si associa alla serie logica.
- `SessionTimer` contiene indirizzo, stato, `initialDurationMs`, dati temporali e revisione. `SessionTimerState` contiene `timer: SessionTimer | null` e `revision: number`.
- `createSessionTimerEngine(sessionId, repository?, now?)` espone `restore()`, `dispatch(expectedRevision, command)` e `confirm(expectedRevision, address, options?)`. Il clock di default usa `Date.now()`. I comandi restituiscono `applied`, `unchanged`, `conflict`, `invalid` o `unavailable`. `confirm` restituisce anche l’esercizio aggiornato e `restStarted` in caso di successo. Gli errori IndexedDB rifiutano la Promise.
- `useSessionTimer(sessionId)` espone stato, timer e revisione, durata, residuo, trascorso, progresso come quota residua tra 0 e 1, motivo di fine, controlli, esiti di conflitto o invalidità ed errori. Espone le azioni `dispatch`, `confirm` e `refresh`. Un’azione mantiene la revisione a cui si riferiva l’interazione.
- `workoutSessionApi` conserva `getTimerState` e `setTimer` e usa `applyTimerCommand` e `confirmExecutionWithRest` come ingressi del motore. Scrive la prossima revisione nello stesso aggiornamento del timer. Quando il timer viene eliminato salva il contatore in `timerRevision`, così una callback precedente resta obsoleta anche dopo cancellazione e riavvio.

Le modifiche concorrenti si serializzano nella transazione e ciascun comando confronta la propria revisione con quella riletta da IndexedDB. La futura UI dovrà confermare una sostituzione usando la revisione restituita dallo specifico conflitto. Se nel frattempo è arrivata un’altra modifica, il motore restituisce `conflict: revision`. I comandi conclusivi su una sessione rimossa, annullata o conclusa restituiscono `unavailable`.

## Tempo, prestazioni e recupero

Il motore deriva il residuo da `endsAt - now`, entro zero e il budget corrente. Una pausa salva il residuo e la ripresa ricrea la scadenza dal residuo. Le pause restano escluse dal tempo effettivo. Un target scelto di 45 s, 10 s di esecuzione, 20 s di pausa e 7 s dopo la ripresa producono una proposta da 17 s. L’interruzione conserva questo valore anche dopo il reload. La scadenza naturale conserva l’intera durata scelta. Il target programmato e quello scelto restano indipendenti dalla misura.

`confirm` registra la prestazione solo dopo un’azione dell’utente. Può usare una misura terminata o una prestazione effettiva esplicita. Per la durata con carico, la proposta usa il carico del target della sessione e l’utente può confermare un carico effettivo diverso. Una conferma su un countdown corrispondente ancora in corso richiede prima l’interruzione o la scadenza. L’avvio del recupero, quando dovuto, fa parte della transazione di conferma. È dovuto quando si completa la serie logica, rimane una serie incompleta dello stesso esercizio e il recupero programmato è positivo. Con entrambi i lati, la prima conferma lascia l’altro lato in attesa. Ogni nuovo countdown di esecuzione richiede un avvio esplicito. Un recupero chiuso o saltato lascia in attesa la serie seguente.

Gli aggiustamenti del recupero cambiano il budget del timer corrente e lasciano invariati i dati della scheda e della sessione usati come default. Se una conferma deve avviare un recupero mentre un timer incompatibile è attivo, restituisce un conflitto prima di scrivere la prestazione. Dopo la conferma di sostituzione, le due scritture avvengono insieme.

## Ripristino e invalidazione

Dopo il reload, il motore rilegge IndexedDB. `visibilitychange` al ritorno visibile e `pageshow` fanno la stessa riconciliazione. Se il termine è già trascorso, la revisione garantisce che la scadenza venga registrata una sola volta. Le sessioni legacy senza timer restano inattive. Il ciclo di vita delle sessioni terminate prevale sempre sulle callback temporali.

| Operazione | Comportamento |
| --- | --- |
| Cambia esercizio nella navigazione | Il timer mantiene l’associazione originale. |
| Elimina serie o esercizio associato | Rimozione atomica del timer e avanzamento della revisione. |
| Modifica il target dell’esecuzione associata | Il timer di esecuzione viene cancellato insieme alla modifica. Un nuovo avvio usa il nuovo target. |
| Riapre una serie o un lato da cui dipende il recupero | Se la serie torna incompleta, il recupero viene cancellato. |
| Conferma l’esecuzione associata | La misura viene consumata; l’eventuale recupero prende il suo posto. |
| Annulla, conclude o elimina la sessione | Il timer scompare e i comandi tardivi ricevono `unavailable`. |
| Ripristina un timer orfano o incompatibile con la riga corrente | La riconciliazione lo rimuove e incrementa la revisione. |

Nella futura UI la sostituzione di un timer incompatibile richiede conferma specifica. Una cancellazione o un cambio di target che scarta un tentativo ancora aperto può riusare il foglio della relativa azione. Le azioni distruttive esistenti mantengono i propri fogli di conferma.

### Limiti su iOS e orologio

Una PWA sospesa può riprendere lo stato dal deadline quando torna in foreground. Durante la sospensione iOS può fermare JavaScript e rinviare la scrittura di fine. La fase usa il runtime della pagina e la persistenza locale. La notifica e il feedback a schermo bloccato restano fuori dal contratto. Uno spostamento manuale dell’orologio può anticipare o ritardare la scadenza e modificare la stima di un timer running. I valori restano entro il budget. Un timer in pausa conserva il proprio residuo, indipendentemente dall’orologio. La verifica su iPhone fisico resta aperta.

## Esempi di integrazione

Timer di esecuzione per il lato sinistro, con la revisione mostrata al momento di ciascuna azione. Il target scelto si imposta tramite `updateExecution` prima dell’avvio.

```ts
const engine = createSessionTimerEngine(sessionId);
const left = { kind: "exercise", sessionExerciseId, setId, side: "left" } as const;

const running = await engine.dispatch(revisionAtStart, { kind: "start", address: left });
if (running.type === "applied" && running.event === "started") {
  // Al tocco di «Interrompi», usa la revisione osservata allora.
  const stopped = await engine.dispatch(revisionAtStop, { kind: "interrupt" });
  if (stopped.type === "applied" && stopped.event === "interrupted") {
    // Al successivo tocco di «Conferma lato», usa la revisione della misura.
    await engine.confirm(stopped.state.revision, left);
  }
}
```

Recupero dopo una serie bilaterale di esercizio a ripetizioni. `confirm` avvia il recupero se resta una serie da eseguire. I comandi seguenti rappresentano due azioni distinte della futura UI.

```ts
const address = { kind: "exercise", sessionExerciseId, setId, side: "single" } as const;
const saved = await engine.confirm(revisionAtConfirmation, address, {
  actual: { mode: "reps_weight", reps: 10, weightKg: 30 },
});
if (saved.type === "confirmed" && saved.restStarted) {
  const extended = await engine.dispatch(saved.state.revision, { kind: "adjust", direction: 1 });
  if (extended.type === "applied") {
    // Al tocco di «Salta recupero».
    await engine.dispatch(extended.state.revision, { kind: "skip" });
  }
}
```

## File

| Area | File |
| --- | --- |
| Dominio e contratto persistito | [session-timer.ts](../src/domain/session-timer.ts), [entities.ts](../src/db/entities.ts), [session.ts](../src/schemas/session.ts) |
| Transazioni e associazioni | [workout-session.ts](../src/apis/workout-session.ts), [session-timing.ts](../src/apis/session-timing.ts) |
| Motore e collegamento React | [engine.ts](../src/features/session-timer/engine.ts), [store.ts](../src/features/session-timer/store.ts), [useSessionTimer.ts](../src/hooks/useSessionTimer.ts) |
| Test di dominio, persistenza e React | [session-timer.test.ts](../src/domain/session-timer.test.ts), [engine.test.ts](../src/features/session-timer/engine.test.ts), [useSessionTimer.test.ts](../src/hooks/useSessionTimer.test.ts), [exercise-profiles.test.ts](../src/apis/__tests__/exercise-profiles.test.ts), [persistence-v2.test.ts](../src/db/__tests__/persistence-v2.test.ts), [vite.config.ts](../vite.config.ts) |
| Test browser | [session-timer.browser.mjs](../tests/session-timer.browser.mjs), [workout-session.browser.mjs](../tests/workout-session.browser.mjs) |

## Verifiche

| Controllo | Esito |
| --- | --- |
| Build, type checking, lint e `git diff --check` | Passati. |
| Vitest su Chromium e WebKit | 298 passati, da 262 nella fase 6. |
| Reload del timer su Chromium e WebKit | 2 passati. Verificano timer in corso, pausa, scadenza durante la sospensione simulata e prestazione ancora in attesa. |
| Suite originale sessioni | 22 passati, da 18 nella fase 6. |
| Suite wizard | 8 passati. |
| Suite catalogo e configurazione | 12 passati, incluse le prove di configurazione offline. |
| Suite aggiornamento PWA | Due timeout già presenti e fallimento del test padre. Entrambi i browser si fermano prima dell’aggiornamento sul messaggio «Preferenze ripristinate.» |
| Suite E2E originali della baseline | 30 passati e 3 fallimenti, da 26 passati e 7 fallimenti. |

I quattro scenari delle sessioni sono stati riallineati ai fogli di conferma effettivi. Il ripristino verifica ancora che annullare lasci intatti i dati e che confermare ripristini il database anche offline. La ripresa verifica ancora che annullare l’eliminazione conservi la serie completata e che rimuovere la serie successiva aggiorni il conteggio. WebKit continua a riportare a intermittenza i messaggi di importazione già osservati sul server Vite di sviluppo. Le prove browser si sono concluse con gli esiti riportati in tabella.

La fase 8 resta in attesa di approvazione. L’integrazione collegherà la conferma delle prestazioni e la gestione dei conflitti ai controlli disegnati per la schermata di sessione. La prova su iPhone fisico e il flusso di aggiornamento PWA restano aperti.

La fase 7 è stata approvata. [Sessione di allenamento nella fase 8](multi-type-exercises-phase-8.md)
