# Workouts

Diario di allenamento mobile-first. L'app usa IndexedDB per dati, impostazioni e immagini locali. Dopo il primo caricamento la PWA funziona offline per le operazioni locali. I video esterni richiedono una connessione.

## Sviluppo

La build di produzione è stata verificata con Node.js `22.22.2` e npm `10.9.7`. Usa queste versioni per riprodurre la build con il lockfile del progetto.

- `npm ci` installa le dipendenze dal lockfile.
- `npm run dev` avvia Vite.
- `npm run lint` controlla il codice.
- `npm run build` esegue il type checking e produce l'app in `dist/`.
- `npm test` avvia Vitest su Chromium e WebKit. Se necessario, installare i browser con `npm run test:install-browsers`.
- `node --test --test-concurrency=1 tests/*.browser.mjs` esegue le suite browser Chromium e WebKit dopo la build di produzione.
- `node --test tests/pwa-update.browser.mjs` verifica il passaggio fra due build di produzione sullo stesso origin, il rinvio, il blocco con più finestre e la riapertura offline.

## Versioni indipendenti

| Versione | Fonte | Attuale |
| --- | --- | --- |
| Applicazione | `package.json`, letta in build | 1.0.0 |
| Schema IndexedDB | `src/db/database.ts` | 2 |
| Catalogo predefinito | Ultima migrazione in `src/data/exercises/index.ts` | 5 |
| Formato di backup | `src/apis/backup.ts` | ZIP v7 in scrittura, v5–v7 in lettura |

IndexedDB conserva l'ultima migrazione di catalogo applicata in `appSettings.builtinCatalogVersion`. Un database nuovo parte da zero. La v1 del catalogo contiene i 99 esercizi originali. La v2 li arricchisce con dati tecnici e alias. La v4 aggiunge i default multitype. La v5 aggiorna le schede esistenti per ID e porta il catalogo a 220 esercizi. [Integrazione, rollback e collaudo della v5](docs/builtin-exercise-catalog-phase-3.md)

### Aggiungere una migrazione al catalogo

1. Crea il file successivo in `src/data/exercises/versions/` e aggiungilo in coda a `catalogMigrations`. Usa il numero immediatamente successivo. Dopo una release i file pubblicati restano immutabili.
2. Usa `add` per creare esercizi con nuovi ID espliciti e stabili. Un ID già usato causa il rollback.
3. Usa `update` per elencare gli ID builtin e soltanto i campi da correggere. Usa `archive` per ritirare un esercizio dal catalogo selezionabile. Le schede che lo usano e lo storico mantengono i riferimenti. Gli esercizi custom sono esclusi dalle migrazioni.
4. Verifica prima installazione, aggiornamento e ripristino da un backup supportato. Ogni step applica dati e versione in una transazione. Durante il ripristino gli step fanno parte della stessa transazione esterna.

### Ripristinare un backup

Apri Impostazioni → Dati e backup → Ripristina backup, scegli lo ZIP e conferma la sostituzione. Il ripristino verifica compatibilità, riferimenti e immagini prima di scrivere. Se la scrittura o la migrazione del catalogo fallisce, restano i dati precedenti. Un archivio richiede una build che supporti sia il formato ZIP sia la versione di catalogo registrata nell'archivio.

## Pubblicazione e verifica dell'aggiornamento PWA

1. Aggiorna la versione applicativa in `package.json` e nel lockfile tramite npm. Esegui build e controlli. Pubblica `dist/` mantenendo origin, scope e URL di `sw.js`. Configura HTML e script del service worker per la rivalidazione. Conserva gli asset con hash della release precedente durante la transizione.
2. Sullo stesso origin di staging, pubblica la build A e aprila su iPhone via HTTPS. Aggiungila alla schermata Home da Safari, aprila in modalità standalone e crea una scheda o un esercizio custom. Prendi nota della versione nelle Impostazioni.
3. Pubblica la build B sullo stesso origin. Avvia una sessione o apri un wizard con una bozza, manda l'app in background e riaprila. Verifica che l'attività non venga interrotta. Concludi l'attività, poi torna alla Home o usa **Verifica aggiornamenti** nelle Impostazioni. I controlli automatici sono limitati a uno al minuto.
4. Tocca **Più tardi** e verifica che la scheda non si ripresenti automaticamente nello stesso utilizzo. Riaprila dalle Impostazioni. Con un'altra finestra del medesimo origin aperta, verifica che l'aggiornamento attenda la sua chiusura. Chiudila e riprova.
5. Tocca **Aggiorna ora**. Verifica una sola ricarica, la nuova versione applicativa, la versione catalogo attesa e la presenza dei dati creati. Attiva la modalità aereo, riapri la PWA e verifica schermate e dati locali.
6. Per il passaggio dalla vecchia registrazione automatica al prompt, prova anche una build sperimentale su un origin di test separato. La vecchia pagina mantiene il proprio comportamento finché non viene caricata la release con il prompt. Usa solo dati di test per la transizione di baseline.

Vedi `AGENTS.md` per architettura e convenzioni del progetto.

Prima di promuovere la versione multitype, consulta i risultati delle verifiche, la procedura di rilascio e il rollback e completa la checklist su dispositivo. [Report conclusivo](docs/multi-type-exercises-phase-10.md) · [Checklist iPhone](docs/multi-type-exercises-iphone-checklist.md)
