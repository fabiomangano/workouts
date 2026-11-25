import * as Dialog from "@radix-ui/react-dialog";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { Button } from "../../components/shared/Button";
import { db } from "../../db";
import { applyPwaUpdate, checkPwaUpdate, deferPwaUpdate, isBackupBusy, usePwaUpdate } from "./update-service";

const safePaths = new Set(["/", "/exercises", "/workout-plans", "/sessions", "/settings"]);
const activeSession = () => db.workoutSessions.where("status").equals("in_progress").first();

export function PwaUpdateLayout() {
  const { pathname } = useLocation();
  const update = usePwaUpdate();
  const session = useLiveQuery(async () => Boolean(await activeSession()), []);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const allowed = safePaths.has(pathname) && session === false && !isBackupBusy();
  const open = update.available && allowed && (update.manual || (pathname !== "/settings" && !update.deferred));

  useEffect(() => {
    function foreground() {
      if (document.visibilityState === "visible") void checkPwaUpdate();
    }
    document.addEventListener("visibilitychange", foreground);
    window.addEventListener("online", foreground);
    return () => {
      document.removeEventListener("visibilitychange", foreground);
      window.removeEventListener("online", foreground);
    };
  }, []);

  function defer() {
    if (lock.current) return;
    setError("");
    deferPwaUpdate();
  }

  async function updateNow() {
    if (lock.current) return;
    lock.current = true;
    setApplying(true);
    setError("");
    try {
      await applyPwaUpdate(async () => safePaths.has(window.location.pathname) && !isBackupBusy() && !await activeSession());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile aggiornare Workouts. Riprova.");
      lock.current = false;
      setApplying(false);
    }
  }

  return (
    <>
      <Outlet />
      <Dialog.Root open={open || applying} onOpenChange={(next) => { if (!next) defer(); }}>
        <BottomSheetContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="grid size-12 place-items-center rounded-control bg-primary/10 text-primary"><Download size={22} aria-hidden="true" /></span>
            <Dialog.Close asChild>
              <Button variant="ghost" disabled={applying} className="size-11 text-text-secondary!" aria-label="Chiudi aggiornamento"><X size={18} aria-hidden="true" /></Button>
            </Dialog.Close>
          </div>
          <div className="space-y-2">
            <Dialog.Title className="text-lg font-semibold">Aggiornamento disponibile</Dialog.Title>
            <Dialog.Description className="text-sm text-text-secondary">È disponibile una nuova versione di Workouts. Aggiorna per accedere alle ultime novità.</Dialog.Description>
          </div>
          <p className="flex items-center gap-3 rounded-control bg-surface-elevated p-3 text-sm text-text-secondary">
            <ShieldCheck size={19} className="shrink-0 text-primary" aria-hidden="true" /> I tuoi allenamenti e i tuoi dati verranno conservati.
          </p>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <Button variant="primary" disabled={applying} className="min-h-13 w-full disabled:opacity-50" onClick={() => void updateNow()}>
            {applying ? "Aggiornamento in corso…" : "Aggiorna ora"}
          </Button>
          <Button variant="ghost" disabled={applying} className="w-full text-text-secondary!" onClick={defer}>Più tardi</Button>
        </BottomSheetContent>
      </Dialog.Root>
    </>
  );
}
