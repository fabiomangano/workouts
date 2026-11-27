import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useBeforeUnload, useBlocker, useLocation, useNavigate } from "react-router-dom";
import { v4 as uuid } from "uuid";
import { TriangleAlert } from "lucide-react";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";

export type ExercisePanel = "muscleGroup" | "secondaryMuscles" | "equipment" | "aliases" | "videoUrl" | "image"
  | "description" | "instructions" | "commonMistakes" | "restore";

interface Layer {
  panel: ExercisePanel;
  token: string;
  originKey: string;
  pickedImage?: File;
}

interface ReturnPosition {
  key: string;
  scroller: HTMLElement | null | undefined;
  scrollTop: number;
  trigger: HTMLElement | null;
}

export function useExerciseFormNavigation({ form, dirty, saving, saved }: {
  form: RefObject<HTMLFormElement | null>;
  dirty: boolean;
  saving: RefObject<boolean>;
  saved: RefObject<boolean>;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [layer, setLayer] = useState<Layer>();
  const [locationKey, setLocationKey] = useState(location.key);
  const locationToken = (location.state as { exercisePanel?: string } | null)?.exercisePanel;
  const active = layer && layer.token === locationToken ? layer : undefined;

  if (locationKey !== location.key) {
    setLocationKey(location.key);
    if (layer && !active) setLayer(undefined);
  }

  const openingToken = useRef<string | undefined>(undefined);
  const panelDirty = useRef(false);
  const closingPanel = useRef(false);
  const position = useRef<ReturnPosition | undefined>(undefined);
  const handledBlocker = useRef<ReturnType<typeof useBlocker> | undefined>(undefined);

  const blocker = useBlocker(({ nextLocation }) => {
    if (saved.current) return false;
    if (saving.current) return true;

    const nextToken = (nextLocation.state as { exercisePanel?: string } | null)?.exercisePanel;
    if (openingToken.current && nextToken === openingToken.current) return false;
    if (active && nextLocation.key === active.originKey) return panelDirty.current;
    return dirty || panelDirty.current;
  });

  useEffect(() => {
    if (blocker.state !== "blocked" || handledBlocker.current === blocker) return;
    handledBlocker.current = blocker;
    if (saving.current) {
      closingPanel.current = false;
      blocker.reset();
    }
  }, [active, blocker, saving]);

  useBeforeUnload((event) => {
    if (!saved.current && (dirty || panelDirty.current || saving.current)) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  useLayoutEffect(() => {
    const previous = position.current;
    if (active || !previous || location.key !== previous.key || openingToken.current) return;
    position.current = undefined;
    closingPanel.current = false;
    panelDirty.current = false;
    if (previous.scroller) previous.scroller.scrollTop = previous.scrollTop;
    const frame = requestAnimationFrame(() => {
      previous.trigger?.focus({ preventScroll: true });
      if (previous.scroller) previous.scroller.scrollTop = previous.scrollTop;
    });
    return () => cancelAnimationFrame(frame);
  }, [active, location.key]);

  useLayoutEffect(() => {
    if (active) openingToken.current = undefined;
  }, [active]);

  function openPanel(panel: ExercisePanel, trigger?: HTMLElement | null, pickedImage?: File) {
    if (active || openingToken.current || saving.current) return;
    const scroller = form.current?.closest<HTMLElement>("[data-form-scroll]");
    position.current = {
      key: location.key,
      scroller,
      scrollTop: scroller?.scrollTop ?? 0,
      trigger: trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null),
    };
    panelDirty.current = false;
    closingPanel.current = false;
    const token = uuid();
    openingToken.current = token;
    setLayer({ panel, token, originKey: location.key, pickedImage });
    void navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, {
      state: { ...location.state, exercisePanel: token },
      preventScrollReset: true,
    });
  }

  function closePanel(apply?: () => void) {
    if (!active || closingPanel.current) return;
    closingPanel.current = true;
    if (apply) {
      apply();
      panelDirty.current = false;
    }
    void navigate(-1);
  }

  function cancelExit() {
    closingPanel.current = false;
    handledBlocker.current = undefined;
    blocker.reset?.();
  }

  function confirmExitNavigation() {
    handledBlocker.current = undefined;
    blocker.proceed?.();
  }

  const returning = blocker.state === "blocked" && Boolean(active && blocker.location.key === active.originKey);
  const confirmation = <ConfirmationSheet open={blocker.state === "blocked"} variant="discard" icon={TriangleAlert}
    title={returning ? "Annullare le modifiche dell’editor?" : "Abbandonare l’esercizio?"}
    description={returning ? "Il testo non applicato verrà scartato." : "Le modifiche non salvate del modulo verranno scartate."}
    safeLabel="Continua a modificare" confirmLabel={returning ? "Scarta modifiche" : "Abbandona esercizio"}
    cancelLabel="Annulla" onCancel={cancelExit} onConfirm={confirmExitNavigation} />;

  return { active, openPanel, closePanel, confirmation, setPanelDirty: (value: boolean) => { panelDirty.current = value; } };
}
