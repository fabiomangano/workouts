import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Database, Dumbbell, Images, Info, RefreshCw, RotateCcw, SlidersHorizontal, TriangleAlert } from "lucide-react";
import { DEFAULT_SETTINGS, settingsApi } from "../../apis/settings";
import { AppLogo } from "../../components/layout/AppLogo";
import { Button } from "../../components/shared/Button";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { NumericStepper } from "../../components/shared/NumericStepper";
import { OperationFeedback } from "../../components/shared/OperationFeedback";
import { checkPwaUpdate, setBackupBusy, usePwaUpdate } from "../../features/pwa/update-service";
import type { AppSettings } from "../../db";
import { resetDatabase } from "../../db/initialize";
import { isViewportDiagnosticsEnabled, setViewportDiagnosticsEnabled } from "../../utils/viewport-diagnostics";

import { SettingsAction, SettingsLink, settingsCard, settingsHeading } from "./SettingsRows";
import { SettingsSheet } from "./SettingsSheet";
import { queuePreferenceUpdate, waitForPreferenceWrites } from "./preference-writes";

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

const groups: { id: string; icon: typeof Dumbbell; title: string; description: string; fields: Field[] }[] = [
  {
    id: "increments",
    title: "Incrementi",
    icon: SlidersHorizontal,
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
    icon: Dumbbell,
    description: "Valori iniziali dei nuovi esercizi in scheda.",
    fields: [
      { key: "defaultSets", label: "Serie", unit: "serie", step: 1, min: 1 },
      { key: "defaultReps", label: "Ripetizioni", unit: "rep", step: 1, min: 1 },
      { key: "defaultRestSeconds", label: "Recupero", unit: "sec", step: 1, min: 0 },
    ],
  },
];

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
  const [databaseResetError, setDatabaseResetError] = useState<string | null>(null);
  const [pendingReset, setPendingReset] = useState<Field[] | "database" | null>(null);
  const [openSettingsSheet, setOpenSettingsSheet] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const versionTaps = useRef(0);
  const committed = useRef<AppSettings | null>(null);
  const pendingWrites = useRef(0);

  function sync(next: AppSettings) {
    committed.current = next;
    setSettings(next);
  }

  useEffect(() => {
    let active = true;
    void waitForPreferenceWrites().then(() => settingsApi.getOrCreate()).then((result) => {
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
    void queuePreferenceUpdate({ [key]: value }).then((saved) => {
      committed.current = saved;
    }).catch((reason: unknown) => {
      setError(`Impossibile salvare le preferenze. ${message(reason)}`);
    }).finally(() => {
      pendingWrites.current -= 1;
      if (pendingWrites.current === 0) {
        setSettings(committed.current);
        setSaving(false);
      }
    });
  }

  async function reset(fields: Field[]) {
    if (busy) return;
    setOpenSettingsSheet(null);
    setPendingReset(fields);
  }

  async function confirmResetPreferences() {
    if (!Array.isArray(pendingReset) || busy) return;
    const fields = pendingReset;
    setBusy(true); setError(null); setNotice(null);
    try {
      sync(await queuePreferenceUpdate(Object.fromEntries(fields.map(({ key }) => [key, DEFAULT_SETTINGS[key]]))));
      setNotice("Preferenze ripristinate.");
      setPendingReset(null);
    } catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }

  async function restoreInitialDatabase() {
    if (busy) return;
    setInfoOpen(false);
    setPendingReset("database");
  }

  async function confirmInitialDatabaseRestore() {
    if (pendingReset !== "database" || busy) return;
    setBusy(true);
    setBackupBusy(true);
    setDatabaseResetError(null);
    try {
      await waitForPreferenceWrites();
      await resetDatabase();
      setPendingReset(null);
      window.location.reload();
    } catch (reason) {
      setDatabaseResetError(`Impossibile ripristinare il database. ${message(reason)}`);
    } finally {
      setBackupBusy(false);
      setBusy(false);
    }
  }

  function commitFocusedField(open: boolean) {
    const focused = document.activeElement;
    if (!open && focused instanceof HTMLInputElement && focused.closest('[role="dialog"]')) focused.blur();
  }

  return (
    <div className="flex-1 space-y-5 px-4 pt-3 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
      {error && !openSettingsSheet && <OperationFeedback tone="error" message={error} />}
      {notice && <OperationFeedback tone="success" message={notice} />}

      <section aria-labelledby="training-heading">
        <h2 id="training-heading" className={settingsHeading}>Allenamento</h2>
        <div className={settingsCard}>
          {groups.map(({ id, icon, title, description, fields }) => (
            <Dialog.Root key={id} open={openSettingsSheet === id} onOpenChange={(open) => {
              commitFocusedField(open);
              setOpenSettingsSheet(open ? id : null);
            }}>
              <Dialog.Trigger asChild>
                <SettingsAction icon={icon} title={title} disabled={!settings}
                  subtitle={settings ? fields.map(({ key, unit }) => `${settings[key].toLocaleString("it-IT")} ${unit}`).join(" · ") : undefined} />
              </Dialog.Trigger>
              <SettingsSheet title={title} description={description}>
                {settings && <div className="divide-y divide-border-subtle">
                  {fields.map(({ key, label, unit, step, min, decimal }) => {
                    const value = settings[key];
                    const adjust = (direction: number) => {
                      const next = Math.max(min, Number((value + direction * step).toPrecision(15)));
                      if (Number.isFinite(next) && (decimal || Number.isSafeInteger(next))) save(key, next);
                    };
                    return (
                      <div key={key} className="py-3">
                        <NumericStepper variant="inline" label={label} value={value} unit={key === "defaultSets" ? undefined : unit}
                          minimum={min} decimal={decimal} allowEmpty={false} disabled={busy}
                          onCommit={(next) => save(key, next)} onMinus={() => adjust(-1)} onPlus={() => adjust(1)} />
                      </div>
                    );
                  })}
                </div>}
                <div className="flex justify-center pt-1">
                  <Button variant="ghost" disabled={busy} onClick={() => void reset(fields)} className="font-normal! text-text-secondary! disabled:opacity-50">
                    <RotateCcw size={14} aria-hidden="true" /> Ripristina valori predefiniti
                  </Button>
                </div>
                {error && openSettingsSheet === id && <OperationFeedback tone="error" message={error} />}
              </SettingsSheet>
            </Dialog.Root>
          ))}
        </div>
        {!settings && !error && <p role="status" className="mt-2 text-sm text-text-secondary">Caricamento…</p>}
      </section>

      <section aria-labelledby="storage-heading">
        <h2 id="storage-heading" className={settingsHeading}>Archiviazione</h2>
        <div className={settingsCard}>
          <SettingsLink to="/settings/backup" icon={Database} title="Dati e backup" subtitle="Esporta e ripristina i tuoi dati" />
        </div>
      </section>

      <section aria-labelledby="application-heading">
        <h2 id="application-heading" className={settingsHeading}>Applicazione</h2>
        <div className={settingsCard}>
          <SettingsAction icon={RefreshCw} title="Verifica aggiornamenti"
            disabled={busy || saving || update.status === "checking"} onClick={() => void checkPwaUpdate(true)} />
          <Dialog.Root open={infoOpen} onOpenChange={(open) => { setInfoOpen(open); if (!open) versionTaps.current = 0; }}>
            <Dialog.Trigger asChild>
              <SettingsAction icon={Info} title="Informazioni" subtitle={`Versione ${__APP_VERSION__}`} />
            </Dialog.Trigger>
            <SettingsSheet title="Informazioni">
              <div className="grid justify-items-center gap-2 py-4 text-center">
                <span className="grid size-19 place-items-center rounded-card bg-primary">
                  <img src="/workouts-logo.svg" width={64} height={64} alt="" className="rounded-control" />
                </span>
                <p className="text-xl font-semibold">Workouts</p>
                <p className="text-sm text-text-secondary">Il tuo allenamento, sempre con te.</p>
              </div>
              <dl className="divide-y divide-border-subtle border-y border-border-subtle text-sm">
                <div className="flex min-h-12 items-center justify-between gap-3">
                  <dt>Versione applicazione</dt>
                  <dd><button type="button" className="min-h-11 rounded-control text-text-secondary focus-visible:outline-2 focus-visible:outline-primary"
                    aria-label={`Versione applicazione ${__APP_VERSION__}`}
                    onClick={() => {
                      versionTaps.current += 1;
                      if (versionTaps.current !== 5 || viewportDebug) return;
                      setViewportDiagnosticsEnabled(true);
                      setViewportDebug(true);
                    }}>{__APP_VERSION__}</button></dd>
                </div>
                <div className="flex min-h-12 items-center justify-between gap-3"><dt>Versione catalogo</dt><dd className="text-text-secondary">{settings?.builtinCatalogVersion ?? "—"}</dd></div>
                <div className="flex min-h-12 items-center justify-between gap-3"><dt>Archiviazione</dt><dd className="text-text-secondary">Locale</dd></div>
              </dl>
              {viewportDebug && <>
                <div className="flex justify-between gap-2 py-2">
                  <p className="self-center text-sm text-text-secondary">Diagnostica viewport attiva</p>
                  <Button variant="ghost" disabled={busy} onClick={() => {
                    setViewportDiagnosticsEnabled(false);
                    setViewportDebug(false);
                    versionTaps.current = 0;
                  }}>Disattiva</Button>
                </div>
                <div className="flex justify-between gap-2 border-t border-border-subtle py-2">
                  <p className="self-center text-sm text-text-secondary">Database locale</p>
                  <Button variant="ghost" className="text-danger! disabled:opacity-50" disabled={busy} onClick={() => void restoreInitialDatabase()}>
                    {busy ? "Ripristino…" : "Ripristina database"}
                  </Button>
                </div>
                {databaseResetError && <OperationFeedback tone="error" message={databaseResetError} />}
              </>}
            </SettingsSheet>
          </Dialog.Root>
          <SettingsLink to="/settings/credits" icon={Images} title="Crediti e licenze" subtitle="Fotografie e risorse di terze parti" />
        </div>
        {updateMessages[update.status] && <OperationFeedback className="mt-3" tone={update.status === "current" ? "success" : update.status === "error" ? "error" : "info"} message={updateMessages[update.status]} />}
      </section>

      <footer className="grid justify-items-center gap-1 pt-4 text-center text-sm">
        <AppLogo size={38} />
        <span className="font-semibold">Workouts</span>
        <span className="text-text-secondary">Offline-first</span>
      </footer>

      <ConfirmationSheet open={pendingReset !== null} variant={pendingReset === "database" ? "destructive" : "warning"}
        icon={pendingReset === "database" ? Database : TriangleAlert}
        title={pendingReset === "database" ? "Ripristinare il database iniziale?" : "Ripristinare i valori predefiniti?"}
        description={pendingReset === "database"
          ? "Schede, sessioni anche in corso, esercizi personalizzati, immagini e preferenze verranno eliminati definitivamente. Il catalogo predefinito sarà ricreato."
          : "Le preferenze personalizzate di questa sezione verranno riportate ai valori iniziali."}
        information={pendingReset === "database" ? "Esporta un backup dei dati attuali se vuoi conservarli." : undefined}
        confirmLabel={pendingReset === "database" ? "Ripristina database" : "Ripristina valori"}
        confirmBusyLabel="Ripristino…" cancelLabel="Annulla" busy={busy}
        error={pendingReset === "database" ? databaseResetError : error}
        onCancel={() => { if (!busy) { setPendingReset(null); setError(null); setDatabaseResetError(null); } }}
        onConfirm={pendingReset === "database" ? confirmInitialDatabaseRestore : confirmResetPreferences} />
    </div>
  );
}
