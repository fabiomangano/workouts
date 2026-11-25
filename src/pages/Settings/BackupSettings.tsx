import { useRef, useState } from "react";
import { Download, Info, ShieldCheck, Upload } from "lucide-react";
import { backupApi } from "../../apis/backup";
import { Button } from "../../components/shared/Button";
import { setBackupBusy } from "../../features/pwa/update-service";
import { SettingsAction, settingsCard, settingsHeading } from "./SettingsRows";
import { waitForPreferenceWrites } from "./preference-writes";

export function BackupSettings() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const operationActive = useRef(false);

  async function runBackup(operation: () => Promise<void>) {
    if (operationActive.current) return;
    operationActive.current = true;
    setBackupBusy(true);
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await waitForPreferenceWrites();
      await operation();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Si è verificato un errore.");
    } finally {
      operationActive.current = false;
      setBackupBusy(false);
      setBusy(false);
    }
  }

  async function exportBackup() {
    await runBackup(async () => {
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
    });
  }

  async function restoreBackup() {
    if (!pendingFile) return;
    await runBackup(async () => {
      await backupApi.restoreAll(pendingFile);
      setPendingFile(null);
      setNotice("Backup ripristinato. Ricarica l'app per aggiornare tutte le schermate.");
    });
  }

  return (
    <div className="space-y-5 px-4 pt-3 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
      {error && <p role="alert" className="rounded-control border border-danger p-3 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="text-sm text-text-secondary">{notice}</p>}

      <section className="space-y-3 rounded-card border border-border-subtle bg-surface p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-control bg-primary/10 text-primary">
            <ShieldCheck size={21} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold">I tuoi dati, sul tuo dispositivo</h2>
            <p className="text-sm text-text-secondary">Archiviazione locale</p>
          </div>
        </div>
        <p className="text-sm text-text-secondary">Workouts conserva i tuoi dati localmente. Non è necessario un account o una connessione Internet per allenarti.</p>
      </section>

      <section aria-labelledby="backup-heading" aria-busy={busy}>
        <h2 id="backup-heading" className={settingsHeading}>Gestione backup</h2>
        <div className={settingsCard}>
          <SettingsAction bareIcon disabled={busy} icon={Download} title="Esporta backup" subtitle="Salva una copia dei tuoi dati" onClick={() => void exportBackup()} />
          <SettingsAction bareIcon disabled={busy} icon={Upload} title="Ripristina backup" subtitle="Importa un backup esistente" onClick={() => fileInput.current?.click()} />
        </div>
        <input ref={fileInput} type="file" accept=".zip,application/zip" hidden onChange={(event) => {
          setPendingFile(event.currentTarget.files?.[0] ?? null);
          event.currentTarget.value = "";
        }} />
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

      <aside className="flex items-start gap-2 rounded-control bg-surface px-3 py-3 text-sm">
        <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-text-secondary" />
        <div className="space-y-1">
          <h2 className="font-medium">Ricordati di esportare un backup</h2>
          <p className="text-text-secondary">Disinstallare l’app o cancellare i dati del sito potrebbe comportare la perdita dei tuoi allenamenti.</p>
        </div>
      </aside>
    </div>
  );
}
