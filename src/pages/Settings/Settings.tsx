import { useEffect, useRef, useState } from "react";
import { ChevronRight, Download, RefreshCw, RotateCcw, Upload } from "lucide-react";
import { backupApi } from "../../apis/backup";
import { settingsApi } from "../../apis/settings";
import { AppLogo } from "../../components/layout/AppLogo";
import { Button } from "../../components/shared/Button";
import { NumericStepper } from "../../components/shared/NumericStepper";
import { checkPwaUpdate, setBackupBusy, usePwaUpdate } from "../../features/pwa/update-service";
import type { AppSettings } from "../../db";
import { isViewportDiagnosticsEnabled, setViewportDiagnosticsEnabled } from "../../utils/viewport-diagnostics";

declare const __APP_VERSION__: string;

const updateMessages = {
  idle: "",
  checking: "Verifica in corso…",
  current: "Workouts è aggiornata.",
  available: "Aggiornamento disponibile.",
  offline: "Connessione non disponibile.",
  error: "Impossibile verificare gli aggiornamenti. Riprova.",
  unsupported: "Verifica non disponibile in questo ambiente.",
};

type EditableKey =
  | "weightIncrementKg"
  | "repsIncrement"
  | "restIncrementSeconds"
  | "defaultSets"
  | "defaultReps"
  | "defaultRestSeconds";

interface Field {
  key: EditableKey;
  label: string;
  unit?: string;
  step: number;
  min: number;
  decimal?: boolean;
}

const groups: { id: string; title: string; description: string; fields: Field[] }[] = [
  {
    id: "increments",
    title: "Incrementi rapidi",
    description: "Incrementi utilizzati durante gli allenamenti.",
    fields: [
      { key: "weightIncrementKg", label: "Peso", unit: "kg", step: 0.5, min: 0.1, decimal: true },
      { key: "repsIncrement", label: "Ripetizioni", unit: "rep", step: 1, min: 1 },
      { key: "restIncrementSeconds", label: "Recupero", unit: "sec", step: 1, min: 1 },
    ],
  },
  {
    id: "defaults",
    title: "Valori predefiniti",
    description: "Valori iniziali dei nuovi esercizi in scheda.",
    fields: [
      { key: "defaultSets", label: "Serie", step: 1, min: 1 },
      { key: "defaultReps", label: "Ripetizioni", unit: "rep", step: 1, min: 1 },
      { key: "defaultRestSeconds", label: "Recupero", unit: "sec", step: 1, min: 0 },
    ],
  },
];

const card = "divide-y divide-border-subtle rounded-card border border-border-subtle bg-surface px-3";
const heading = "mb-2 text-sm font-medium text-text-secondary";
const backupAction = "flex min-h-12 w-full items-center gap-3 rounded-control text-left text-sm hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Si è verificato un errore.";
}

export function Settings() {
  const update = usePwaUpdate();
  const [viewportDebug, setViewportDebug] = useState(isViewportDiagnosticsEnabled);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const committed = useRef<AppSettings | null>(null);
  const saveQueue = useRef(Promise.resolve());
  const pendingWrites = useRef(0);

  function sync(next: AppSettings) {
    committed.current = next;
    setSettings(next);
  }

  useEffect(() => {
    let active = true;
    void settingsApi.getOrCreate().then((result) => {
      if (active) sync(result);
    }).catch((reason: unknown) => {
      if (active) setError(message(reason));
    });
    return () => { active = false; };
  }, []);

  function save(key: EditableKey, value: number | null) {
    if (value === null || busy) return;
    if (pendingWrites.current === 0) setError(null);
    setNotice(null);
    setSaving(true);
    setSettings((current) => current && { ...current, [key]: value });
    pendingWrites.current += 1;
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        committed.current = await settingsApi.update({ [key]: value });
      } catch (reason) {
        setError(`Impossibile salvare le preferenze. ${message(reason)}`);
      } finally {
        pendingWrites.current -= 1;
        if (pendingWrites.current === 0) {
          setSettings(committed.current);
          setSaving(false);
        }
      }
    });
  }

  async function reset() {
    if (busy || !window.confirm("Ripristinare incrementi e valori predefiniti?")) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      await saveQueue.current;
      sync(await settingsApi.reset());
      setNotice("Preferenze ripristinate.");
    } catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }

  async function exportBackup() {
    if (busy) return;
    setBackupBusy(true);
    setBusy(true); setError(null); setNotice(null);
    try {
      await saveQueue.current;
      const blob = await backupApi.exportAll();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `gym-tracker-backup-${new Date().toLocaleDateString("en-CA")}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setNotice("Backup generato. Conservalo in un luogo sicuro.");
    } catch (reason) { setError(message(reason)); }
    finally { setBackupBusy(false); setBusy(false); }
  }

  async function restoreBackup() {
    if (!pendingFile || busy) return;
    setBackupBusy(true);
    setBusy(true); setError(null); setNotice(null);
    try {
      await saveQueue.current;
      await backupApi.restoreAll(pendingFile);
      sync(await settingsApi.getOrCreate());
      setPendingFile(null);
      setNotice("Backup ripristinato. Ricarica l'app per aggiornare tutte le schermate.");
    } catch (reason) { setError(message(reason)); }
    finally { setBackupBusy(false); setBusy(false); }
  }

  return (
    <div className="flex-1 space-y-4 px-4 pt-3 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
      {error && <p role="alert" className="rounded-control border border-danger p-3 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="text-sm text-text-secondary">{notice}</p>}
      {!settings && !error && <p role="status" className="text-sm text-text-secondary">Caricamento…</p>}

      {settings && groups.map(({ id, title, description, fields }) => (
        <section key={id} aria-labelledby={id} aria-busy={saving}>
          <h2 id={id} className={heading}>{title}</h2>
          <div className={card}>
            {fields.map(({ key, label, unit, step, min, decimal }) => {
              const value = settings[key];
              const adjust = (direction: number) => {
                const next = Math.max(min, Number((value + direction * step).toPrecision(15)));
                if (Number.isFinite(next) && (decimal || Number.isSafeInteger(next))) save(key, next);
              };
              return (
                <div key={key} className="py-2">
                  <NumericStepper variant="inline" label={label} value={value} unit={unit}
                    minimum={min} decimal={decimal} allowEmpty={false} disabled={busy}
                    onCommit={(next) => save(key, next)} onMinus={() => adjust(-1)} onPlus={() => adjust(1)} />
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-text-secondary">{description}</p>
          {id === "defaults" && (
            <div className="flex justify-end">
              <Button variant="ghost" disabled={busy} onClick={() => void reset()}
                className="font-normal! text-text-secondary! disabled:opacity-50">
                <RotateCcw size={14} aria-hidden="true" /> Ripristina preferenze
              </Button>
            </div>
          )}
        </section>
      ))}

      <section aria-labelledby="backup-heading">
        <h2 id="backup-heading" className={heading}>Dati e backup</h2>
        <div className={card}>
          <button type="button" disabled={busy} onClick={() => void exportBackup()} className={backupAction}>
            <Download size={18} aria-hidden="true" />
            <span className="flex-1">Esporta backup</span>
            <ChevronRight size={16} className="text-text-secondary" aria-hidden="true" />
          </button>
          <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className={backupAction}>
            <Upload size={18} aria-hidden="true" />
            <span className="flex-1">Ripristina backup</span>
            <ChevronRight size={16} className="text-text-secondary" aria-hidden="true" />
          </button>
        </div>
        <input ref={fileInput} type="file" accept=".zip,application/zip" hidden onChange={(event) => {
          setPendingFile(event.currentTarget.files?.[0] ?? null);
          event.currentTarget.value = "";
        }} />
        <p className="mt-2 text-sm text-text-secondary">I tuoi dati sono salvati localmente sul dispositivo. Potresti perderli se disinstalli l’app o cancelli i dati del sito.</p>
        {pendingFile && (
          <div className="mt-3 rounded-control border border-danger p-3">
            <p className="break-words text-sm">Il ripristino di <strong>{pendingFile.name}</strong> sostituirà definitivamente tutti i dati attuali. Assicurati di avere un backup recente.</p>
            <div className="mt-2 flex flex-wrap justify-end gap-2">
              <Button variant="ghost" disabled={busy} onClick={() => setPendingFile(null)}>Annulla</Button>
              <Button variant="ghost" className="text-danger!" disabled={busy} onClick={() => void restoreBackup()}>Sostituisci dati</Button>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="application-heading">
        <h2 id="application-heading" className={heading}>Informazioni applicazione</h2>
        <div className={card}>
          <dl className="divide-y divide-border-subtle text-sm">
            <div className="flex min-h-12 items-center justify-between gap-2"><dt>Versione app</dt><dd className="text-text-secondary">{__APP_VERSION__}</dd></div>
            <div className="flex min-h-12 items-center justify-between gap-2"><dt>Versione catalogo</dt><dd className="text-text-secondary">{settings?.builtinCatalogVersion ?? "—"}</dd></div>
          </dl>
          <button type="button" disabled={busy || saving || Boolean(pendingFile) || update.status === "checking"}
            onClick={() => void checkPwaUpdate(true)} className={`${backupAction} text-primary`}>
            <RefreshCw size={17} aria-hidden="true" />
            <span className="flex-1">Verifica aggiornamenti</span>
            <ChevronRight size={16} className="text-text-secondary" aria-hidden="true" />
          </button>
        </div>
        {updateMessages[update.status] && <p role="status" className="mt-2 text-sm text-text-secondary">{updateMessages[update.status]}</p>}
      </section>

      <section aria-labelledby="developer-diagnostics-heading">
        <h2 id="developer-diagnostics-heading" className={heading}>Diagnostica sviluppatore</h2>
        <div className={card}>
          <label className="flex min-h-12 items-center justify-between gap-3 text-sm">
            <span>Diagnostica viewport</span>
            <span className="relative shrink-0">
              <input type="checkbox" role="switch" checked={viewportDebug} className="peer sr-only"
                onChange={(event) => {
                  const enabled = event.currentTarget.checked;
                  setViewportDiagnosticsEnabled(enabled);
                  setViewportDebug(enabled);
                }} />
              <span aria-hidden="true" className="block h-7 w-12 rounded-full bg-surface-elevated peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
              <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1 size-5 rounded-full bg-text-secondary transition-transform peer-checked:translate-x-5 peer-checked:bg-app-bg motion-reduce:transition-none" />
            </span>
          </label>
        </div>
        <p className="mt-2 text-sm text-text-secondary">Mostra il pannello di misurazione nella Home.</p>
      </section>

      <footer className="flex items-center justify-center gap-1 pt-2 text-xs text-text-secondary">
        <AppLogo size={20} /> Workouts · Offline-first
      </footer>
    </div>
  );
}
