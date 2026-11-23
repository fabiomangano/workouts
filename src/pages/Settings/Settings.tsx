import { useEffect, useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { backupApi } from "../../apis/backup";
import { settingsApi } from "../../apis/settings";
import type { AppSettings } from "../../db";

type EditableKey =
  | "weightIncrementKg"
  | "repsIncrement"
  | "restIncrementSeconds"
  | "defaultSets"
  | "defaultReps"
  | "defaultRestSeconds";

const FIELDS: { key: EditableKey; label: string; unit: string; step: string; min: number; integer?: boolean }[] = [
  { key: "weightIncrementKg", label: "Incremento peso", unit: "kg", step: "0.5", min: 0.1 },
  { key: "repsIncrement", label: "Incremento ripetizioni", unit: "rep", step: "1", min: 1, integer: true },
  { key: "restIncrementSeconds", label: "Incremento recupero", unit: "sec", step: "1", min: 1, integer: true },
  { key: "defaultSets", label: "Serie predefinite", unit: "serie", step: "1", min: 1, integer: true },
  { key: "defaultReps", label: "Ripetizioni predefinite", unit: "rep", step: "1", min: 1, integer: true },
  { key: "defaultRestSeconds", label: "Recupero predefinito", unit: "sec", step: "1", min: 0, integer: true },
];

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Si è verificato un errore.";
}

export function Settings() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [values, setValues] = useState<Record<EditableKey, string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function sync(next: AppSettings) {
    setSettings(next);
    setValues(Object.fromEntries(FIELDS.map(({ key }) => [key, String(next[key])])) as Record<EditableKey, string>);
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

  async function save() {
    if (!values || busy) return;
    const changes = {} as Pick<AppSettings, EditableKey>;
    for (const field of FIELDS) {
      const raw = values[field.key].trim();
      const value = Number(raw);
      if (!raw || !Number.isFinite(value) || value < field.min || (field.integer && !Number.isInteger(value))) {
        setError(`Valore non valido: ${field.label}`);
        return;
      }
      changes[field.key] = value;
    }
    setBusy(true); setError(null); setNotice(null);
    try {
      sync(await settingsApi.update(changes));
      setNotice("Preferenze salvate.");
    } catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }

  async function reset() {
    if (busy || !window.confirm("Ripristinare le preferenze predefinite?")) return;
    setBusy(true); setError(null); setNotice(null);
    try { sync(await settingsApi.reset()); setNotice("Preferenze ripristinate."); }
    catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }

  async function exportBackup() {
    if (busy) return;
    setBusy(true); setError(null); setNotice(null);
    try {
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
    finally { setBusy(false); }
  }

  async function restoreBackup() {
    if (!pendingFile || busy) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      await backupApi.restoreAll(pendingFile);
      sync(await settingsApi.getOrCreate());
      setPendingFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Backup ripristinato. Ricarica l'app per aggiornare tutte le schermate.");
    } catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-app-bg px-5 pb-28 pt-8 text-text-primary">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Impostazioni</h1>

      {error && <p role="alert" className="mb-4 rounded-xl border border-danger p-3 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl border border-primary p-3 text-sm">{notice}</p>}

      <section aria-labelledby="preferences-heading" className="mb-8">
        <h2 id="preferences-heading" className="mb-4 text-lg font-semibold">Preferenze allenamento</h2>
        {!values ? <p className="text-sm text-text-secondary">Caricamento...</p> : (
          <div className="space-y-4">
            {FIELDS.map((field) => (
              <label key={field.key} className="flex items-center justify-between gap-4">
                <span className="text-sm">{field.label}</span>
                <span className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={field.min}
                    step={field.step}
                    disabled={busy}
                    value={values[field.key]}
                    onChange={(event) => setValues((current) => current ? { ...current, [field.key]: event.target.value } : current)}
                    className="w-24 rounded-lg border border-text-secondary/30 bg-transparent px-3 py-2 text-right text-sm"
                  />
                  <span className="w-10 text-xs text-text-secondary">{field.unit}</span>
                </span>
              </label>
            ))}
            <div className="flex gap-3 pt-2">
              <button type="button" disabled={busy || !settings} onClick={() => void save()} className="flex-1 rounded-xl bg-primary px-4 py-3 font-semibold text-app-bg disabled:opacity-50">Salva</button>
              <button type="button" disabled={busy} onClick={() => void reset()} className="flex items-center gap-2 rounded-xl border border-text-secondary/30 px-4 py-3 text-sm disabled:opacity-50"><RotateCcw size={16} /> Reset</button>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="backup-heading" className="mb-8 border-t border-text-secondary/20 pt-6">
        <h2 id="backup-heading" className="mb-2 text-lg font-semibold">Backup e ripristino</h2>
        <p className="mb-4 text-sm text-text-secondary">I dati sono salvati sul dispositivo. Esporta periodicamente un backup per non perderli.</p>
        <button type="button" disabled={busy} onClick={() => void exportBackup()} className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-app-bg disabled:opacity-50"><Download size={18} /> Esporta backup ZIP</button>
        <label htmlFor="backup-file" className="mb-2 block text-sm font-medium">Seleziona un backup da ripristinare</label>
        <input ref={fileInput} id="backup-file" type="file" accept=".zip,application/zip" disabled={busy} onChange={(event) => setPendingFile(event.target.files?.[0] ?? null)} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:font-semibold file:text-app-bg" />
        {pendingFile && (
          <div className="mt-4 rounded-xl border border-danger p-4">
            <p className="mb-3 text-sm">Il ripristino di <strong>{pendingFile.name}</strong> sostituirà definitivamente tutti i dati attuali. Assicurati di avere un backup recente.</p>
            <div className="flex gap-3">
              <button type="button" disabled={busy} onClick={() => { setPendingFile(null); if (fileInput.current) fileInput.current.value = ""; }} className="flex-1 rounded-lg border border-text-secondary/30 px-3 py-2 text-sm">Annulla</button>
              <button type="button" disabled={busy} onClick={() => void restoreBackup()} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-danger px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"><Upload size={16} /> Sostituisci dati</button>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="about-heading" className="border-t border-text-secondary/20 pt-6">
        <h2 id="about-heading" className="mb-2 text-lg font-semibold">Informazioni</h2>
        <p className="text-sm text-text-secondary">Gym Tracker · App offline-first</p>
      </section>
    </main>
  );
}
