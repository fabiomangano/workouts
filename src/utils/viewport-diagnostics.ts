const units = ["vh", "dvh", "svh", "lvh"] as const;
let stopDiagnostics: (() => void) | undefined;

export function isViewportDiagnosticsEnabled() {
  return document.documentElement.hasAttribute("data-viewport-debug");
}

export function startViewportDiagnostics() {
  if (isViewportDiagnosticsEnabled()) stopDiagnostics ??= mountViewportDiagnostics();
}

export function setViewportDiagnosticsEnabled(enabled: boolean) {
  document.documentElement.toggleAttribute("data-viewport-debug", enabled);
  try {
    if (enabled) localStorage.setItem("workouts.viewportDebug", "1");
    else localStorage.removeItem("workouts.viewportDebug");
  } catch {
    // The toggle still works in this document if local storage is unavailable.
  }
  if (enabled) startViewportDiagnostics();
  else {
    stopDiagnostics?.();
    stopDiagnostics = undefined;
  }
}

function elementGeometry(element: Element | null) {
  if (!element) return null;
  const bounds = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return {
    top: bounds.top,
    right: bounds.right,
    bottom: bounds.bottom,
    left: bounds.left,
    width: bounds.width,
    height: bounds.height,
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
    computedHeight: style.height,
    minHeight: style.minHeight,
    position: style.position,
    overflowY: style.overflowY,
    paddingBottom: style.paddingBottom,
    marginBottom: style.marginBottom,
  };
}

function mountViewportDiagnostics() {
  const html = document.documentElement;
  const root = document.getElementById("root");
  const bootstrapHtml: unknown = JSON.parse(html.dataset.viewportBootstrap ?? "null");

  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:fixed;inset:0;width:0;visibility:hidden;pointer-events:none;overflow:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)";
  const rulers = units.map((unit) => {
    const ruler = document.createElement("div");
    ruler.style.height = "100" + unit;
    probe.append(ruler);
    return ruler;
  });

  const panel = document.createElement("details");
  panel.hidden = true;
  panel.style.cssText = "position:fixed;z-index:2147483647;bottom:calc(env(safe-area-inset-bottom) + .5rem);left:1rem;right:1rem;max-width:36rem;margin:auto;padding:.5rem;background:var(--color-surface,#1b1d1b);color:var(--color-text-primary,#f5f5f5);border:1px solid var(--color-border-subtle,#343834);border-radius:.75rem;font:14px system-ui";
  const summary = document.createElement("summary");
  summary.textContent = "Diagnostica viewport";
  const output = document.createElement("textarea");
  output.setAttribute("aria-label", "Dati del viewport");
  output.readOnly = true;
  output.wrap = "off";
  output.style.cssText = "display:block;width:100%;height:min(35dvh,18rem);margin:.5rem 0;background:transparent;color:inherit;font:12px monospace;resize:none";
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = "Copia dati";
  copy.style.cssText = "min-height:44px;padding:0 .75rem;color:var(--color-primary,#c6ff00);font-weight:bold";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  panel.append(summary, output, copy, status);
  document.body.append(probe, panel);

  const history: { event: string; atMs: number; viewport: ReturnType<typeof snapshot> }[] = [];
  let signature = "";
  let frame = 0;
  let events = new Set<string>();

  function snapshot() {
    const viewport = window.visualViewport;
    const shell = document.querySelector(".app-shell-content");
    const nav = document.querySelector('nav[aria-label="Navigazione principale"]');
    const form = document.querySelector<HTMLElement>("[data-form-keyboard-open]");
    const safeArea = getComputedStyle(probe);
    return {
      route: location.pathname,
      innerHeight: window.innerHeight,
      outerHeight: window.outerHeight,
      clientHeight: html.clientHeight,
      screenHeight: window.screen.height,
      scrollY: window.scrollY,
      visualViewport: viewport ? { height: viewport.height, offsetTop: viewport.offsetTop, scale: viewport.scale } : null,
      appViewportHeight: getComputedStyle(html).getPropertyValue("--app-viewport-height").trim(),
      viewportUnits: Object.fromEntries(units.map((unit, index) => [unit, rulers[index].getBoundingClientRect().height])),
      safeArea: { top: safeArea.paddingTop, bottom: safeArea.paddingBottom },
      html: elementGeometry(html),
      body: elementGeometry(document.body),
      root: elementGeometry(root),
      appShell: elementGeometry(shell),
      main: elementGeometry(shell?.querySelector("main") ?? null),
      homeBackdrop: elementGeometry(shell?.querySelector("[data-home-backdrop]") ?? null),
      homeBackdropImage: elementGeometry(shell?.querySelector("[data-home-backdrop] img") ?? null),
      bottomNav: elementGeometry(nav),
      bottomNavWrapper: elementGeometry(nav?.parentElement ?? null),
      startupFeedback: elementGeometry(document.getElementById("startup-feedback")),
      keyboard: form ? {
        height: form.style.getPropertyValue("--form-visible-height"),
        top: form.style.getPropertyValue("--form-visible-top"),
      } : null,
      standalone: {
        navigator: (navigator as Navigator & { standalone?: boolean }).standalone ?? null,
        displayMode: window.matchMedia("(display-mode: standalone)").matches,
      },
      visibility: document.visibilityState,
    };
  }

  function collect() {
    frame = 0;
    panel.hidden = !root?.querySelector("[data-home-shell]");
    const event = [...events].join(", ");
    events = new Set();
    const viewport = snapshot();
    const next = JSON.stringify(viewport);
    if (next !== signature || event.includes("pageshow") || event.includes("visibilitychange")) {
      signature = next;
      history.push({ event, atMs: Math.round(performance.now()), viewport });
      if (history.length > 12) history.shift();
    }
    if (document.activeElement !== output) output.value = JSON.stringify({ current: viewport, bootstrapHtml }, null, 2);
  }

  function queue(event: string) {
    events.add(event);
    if (!frame) frame = requestAnimationFrame(collect);
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener("resize", () => queue("resize"), { signal });
  window.addEventListener("pageshow", (event) => queue(event.persisted ? "pageshow persisted" : "pageshow"), { signal });
  window.visualViewport?.addEventListener("resize", () => queue("visualViewport.resize"), { signal });
  window.visualViewport?.addEventListener("scroll", () => queue("visualViewport.scroll"), { signal });
  document.addEventListener("visibilitychange", () => queue("visibilitychange"), { signal });
  const observer = new ResizeObserver(() => queue("layout"));
  const mutations = new MutationObserver(() => {
    observeShell();
    queue("DOM");
  });
  let previousShell: Element | null = null;
  function observeShell() {
    const shell = root?.querySelector(".app-shell-content") ?? null;
    if (shell === previousShell) return;
    if (previousShell) observer.unobserve(previousShell);
    if (shell) observer.observe(shell);
    previousShell = shell;
  }
  if (root) {
    observer.observe(root);
    observeShell();
    mutations.observe(root, { childList: true, subtree: true });
  }

  copy.addEventListener("click", async () => {
    const payload = JSON.stringify({ current: snapshot(), bootstrapHtml, history }, null, 2);
    try {
      await navigator.clipboard.writeText(payload);
      status.textContent = " Copiato";
    } catch {
      output.value = payload;
      output.select();
      status.textContent = " Testo selezionato per la copia";
    }
  });

  queue("pannello");
  return () => {
    listeners.abort();
    observer.disconnect();
    mutations.disconnect();
    cancelAnimationFrame(frame);
    panel.remove();
    probe.remove();
  };
}
