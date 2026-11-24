import { useEffect, type RefObject } from "react";

const keyboardInputTypes = new Set(["text", "search", "email", "url", "tel", "password", "number"]);

function getEditor(container: HTMLElement): HTMLElement | null {
  const element = document.activeElement;
  if (!(element instanceof HTMLElement) || !container.contains(element)) return null;
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    if (element.disabled || element.readOnly || element.inputMode === "none") return null;
    if (element instanceof HTMLInputElement && !keyboardInputTypes.has(element.type)) return null;
    return element;
  }
  return element.isContentEditable && element.inputMode !== "none" ? element : null;
}

function revealEditor(editor: HTMLElement, container: HTMLElement) {
  const scroller = container.querySelector<HTMLElement>("[data-form-scroll]");
  if (!scroller?.contains(editor)) return;
  const visible = scroller.getBoundingClientRect();
  const field = editor.getBoundingClientRect();

  if (field.top < visible.top || field.height > visible.height) {
    scroller.scrollTop += field.top - visible.top;
  } else if (field.bottom > visible.bottom) {
    scroller.scrollTop += field.bottom - visible.bottom;
  }
}

export function useFormViewport(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const container = ref.current;
    const viewport = window.visualViewport;
    if (!enabled || !container || !viewport) return;

    const touch = window.matchMedia("(any-pointer: coarse)");
    const baseline = container.querySelector<HTMLElement>("[data-form-viewport-baseline]");
    let width = document.documentElement.clientWidth;
    let idleHeight = Math.min(viewport.height, baseline?.getBoundingClientRect().height || viewport.height);
    let keyboardOpen = false;
    let reveal = false;
    let frame = 0;
    let revealFrame = 0;

    function sync() {
      if (!viewport || !container) return;
      frame = 0;
      const editor = getEditor(container);
      const layout = document.documentElement;
      const widthChanged = width !== layout.clientWidth;
      width = layout.clientWidth;
      const unzoomed = Math.abs(viewport.scale - 1) < 0.01;
      const smallHeight = baseline?.getBoundingClientRect().height || layout.clientHeight;

      if (unzoomed && (widthChanged || (!editor && !keyboardOpen))) {
        idleHeight = editor ? smallHeight : Math.min(viewport.height, smallHeight);
      }

      // The small viewport already excludes browser chrome. The last unfocused
      // measurement also covers installed apps whose window starts smaller.
      const shortened = unzoomed && Math.ceil(viewport.height) < Math.floor(idleHeight);
      const open = touch.matches && shortened && Boolean(editor || keyboardOpen);
      const becameVisible = open && !keyboardOpen;
      keyboardOpen = open;
      container.toggleAttribute("data-form-keyboard-open", open);

      if (open) {
        container.style.setProperty("--form-visible-height", `${viewport.height}px`);
        container.style.setProperty("--form-visible-top", `${viewport.offsetTop}px`);
        if (editor && (becameVisible || reveal)) {
          cancelAnimationFrame(revealFrame);
          revealFrame = requestAnimationFrame(() => {
            if (getEditor(container) === editor && keyboardOpen) revealEditor(editor, container);
          });
        }
      } else {
        container.style.removeProperty("--form-visible-height");
        container.style.removeProperty("--form-visible-top");
      }
      reveal = false;
    }

    function queueSync() {
      if (!frame) frame = requestAnimationFrame(sync);
    }

    function onResizeOrFocus() {
      reveal = true;
      queueSync();
    }

    viewport.addEventListener("resize", onResizeOrFocus);
    viewport.addEventListener("scroll", queueSync);
    window.addEventListener("resize", onResizeOrFocus);
    container.addEventListener("focusin", onResizeOrFocus);
    container.addEventListener("focusout", queueSync);
    queueSync();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(revealFrame);
      viewport.removeEventListener("resize", onResizeOrFocus);
      viewport.removeEventListener("scroll", queueSync);
      window.removeEventListener("resize", onResizeOrFocus);
      container.removeEventListener("focusin", onResizeOrFocus);
      container.removeEventListener("focusout", queueSync);
      container.removeAttribute("data-form-keyboard-open");
      container.style.removeProperty("--form-visible-height");
      container.style.removeProperty("--form-visible-top");
    };
  }, [enabled, ref]);
}
