/// <reference types="vite-plugin-pwa/client" />
import { useSyncExternalStore } from "react";
import { registerSW } from "virtual:pwa-register";
import { startupMark, startupMeasure } from "../../utils/startup-performance";

type Status = "idle" | "checking" | "current" | "available" | "offline" | "error" | "unsupported";
type UpdateState = { status: Status; available: boolean; deferred: boolean; manual: boolean };

let state: UpdateState = { status: "idle", available: false, deferred: false, manual: false };
const listeners = new Set<() => void>();
let registration: ServiceWorkerRegistration | undefined;
let check: Promise<void> | undefined;
let lastCheck = 0;
let registrationFailed = false;
let backupBusy = false;

function publish(changes: Partial<UpdateState>) {
  state = { ...state, ...changes };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function usePwaUpdate() {
  return useSyncExternalStore(subscribe, () => state);
}

function showAvailable() {
  publish({ status: "available", available: true });
}

const swStarted = startupMark("sw-registration-start");
const activateWaitingWorker = registerSW({
  immediate: true,
  onNeedRefresh: showAvailable,
  // A controller change elsewhere must never reload this document.
  onNeedReload: () => {},
  onRegisteredSW: (_url, result) => {
    startupMeasure("sw-registration", swStarted);
    registration = result;
    if (result?.waiting && navigator.serviceWorker.controller) showAvailable();
  },
  onRegisterError: () => {
    startupMeasure("sw-registration-error", swStarted);
    registrationFailed = true;
    publish({ status: "error" });
  },
});

export function deferPwaUpdate() {
  publish({ deferred: true, manual: false });
}

export function setBackupBusy(busy: boolean) {
  backupBusy = busy;
  publish({});
}

export function isBackupBusy() {
  return backupBusy;
}

async function awaitInstallation(worker: ServiceWorker) {
  if (worker.state !== "installing") return;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => done(new Error("Verifica scaduta.")), 30_000);
    function done(error?: Error) {
      window.clearTimeout(timer);
      worker.removeEventListener("statechange", changed);
      if (error) reject(error);
      else resolve();
    }
    function changed() {
      if (worker.state === "redundant") done(new Error("Installazione non riuscita."));
      else if (worker.state !== "installing") done();
    }
    worker.addEventListener("statechange", changed);
    changed();
  });
}

export async function checkPwaUpdate(manual = false) {
  if (manual && state.available) {
    publish({ manual: true });
    return;
  }
  if (check) {
    if (manual) {
      await check;
      if (state.available) publish({ manual: true });
    }
    return;
  }
  if (!manual && (!registration || Date.now() - lastCheck < 60_000)) return;
  if (!navigator.onLine) {
    if (manual) publish({ status: "offline" });
    return;
  }
  if (!registration) {
    if (manual) publish({ status: registrationFailed ? "error" : "unsupported" });
    return;
  }

  const current = registration;
  lastCheck = Date.now();
  if (manual) publish({ status: "checking" });
  check = (async () => {
    try {
      await current.update();
      if (current.installing) await awaitInstallation(current.installing);
      if (current.waiting || state.available) {
        showAvailable();
        if (manual) publish({ manual: true });
      } else if (manual) {
        publish({ status: "current" });
      }
    } catch {
      if (manual) publish({ status: navigator.onLine ? "error" : "offline" });
    }
  })().finally(() => { check = undefined; });

  await check;
}

function verifySingleClient(worker: ServiceWorker) {
  return new Promise<void>((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => done(new Error("Impossibile verificare le altre finestre. Riprova.")), 3_000);
    function done(error?: Error) {
      window.clearTimeout(timer);
      channel.port1.close();
      if (error) reject(error);
      else resolve();
    }
    channel.port1.onmessage = ({ data }) => {
      if (data.otherClients === false) done();
      else if (data.otherClients) done(new Error("Chiudi le altre finestre di Workouts e riprova."));
      else done(new Error("Impossibile verificare le altre finestre. Riprova."));
    };
    worker.postMessage({ type: "WORKOUTS_CHECK_UPDATE_CLIENTS" }, [channel.port2]);
  });
}

export async function applyPwaUpdate(canReload: () => Promise<boolean>) {
  const current = registration;
  if (!current?.waiting && !current?.active) throw new Error("Aggiornamento non più disponibile.");

  // The waiting worker runs the coordination code even if the active build predates it.
  await verifySingleClient(current.waiting ?? current.active!);
  if (!await canReload()) throw new Error("Concludi l’attività in corso prima di aggiornare.");

  const target = current.waiting;
  if (!target) {
    window.location.reload();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => done(new Error("Aggiornamento non completato. Riprova.")), 20_000);
    function done(error?: Error) {
      window.clearTimeout(timer);
      navigator.serviceWorker.removeEventListener("controllerchange", changed);
      target!.removeEventListener("statechange", changed);
      if (error) reject(error);
      else resolve();
    }
    function changed() {
      if (target!.state === "redundant") done(new Error("Aggiornamento non riuscito. Riprova."));
      else if (target!.state === "activated" && navigator.serviceWorker.controller === target) done();
    }
    navigator.serviceWorker.addEventListener("controllerchange", changed);
    target.addEventListener("statechange", changed);
    void activateWaitingWorker().then(changed, (reason: unknown) => done(
      reason instanceof Error ? reason : new Error("Impossibile attivare l’aggiornamento."),
    ));
  });

  if (!await canReload()) throw new Error("L’aggiornamento è pronto. Concludi l’attività in corso prima di ricaricare.");
  window.location.reload();
}
