import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

interface Drag {
  id: string;
  pointer: number;
  startY: number;
  active: boolean;
  y: number;
  from: number;
  target: number;
  scrollStart: number;
  centers: number[];
  slotSize: number;
  edge: number;
  scroller: HTMLElement;
}

export function useExerciseReorder(enabled: boolean, ids: string[], onMove: (id: string, target: number) => void) {
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const frame = useRef(0);
  const [preview, setPreview] = useState<{ from: number; target: number; offset: number; slotSize: number }>();
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => () => {
    drag.current = null;
    cancelAnimationFrame(frame.current);
  }, [enabled]);

  if (!enabled && preview) setPreview(undefined);

  function updateTarget(current: Drag) {
    const bounds = current.scroller.getBoundingClientRect();
    const y = Math.max(bounds.top, Math.min(current.y, bounds.bottom));
    const offset = y - current.startY + current.scroller.scrollTop - current.scrollStart;
    const center = current.centers[current.from] + offset;
    let target = current.from;
    while (target > 0 && center <= current.centers[target - 1]) target--;
    while (target < current.centers.length - 1 && center >= current.centers[target + 1]) target++;
    current.target = target;
    setPreview((previous) =>
      previous?.offset === offset && previous.target === target
        ? previous
        : { from: current.from, target, offset, slotSize: current.slotSize },
    );
  }

  function autoScroll() {
    const current = drag.current;
    if (!current) return;
    const { top, bottom, height } = current.scroller.getBoundingClientRect();
    const edge = Math.min(current.edge, height / 2);
    const above = Math.min(0, current.y - top - edge);
    const below = Math.max(0, current.y - bottom + edge);
    current.scroller.scrollTop += Math.max(-edge, Math.min(edge, above + below)) / 3;
    updateTarget(current);
    frame.current = requestAnimationFrame(autoScroll);
  }

  function finish(event: PointerEvent<HTMLButtonElement>, commit: boolean) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    setPreview(undefined);
    if (commit && current.active && current.from !== current.target) {
      onMove(current.id, current.target);
      setAnnouncement(`Posizione ${current.target + 1} di ${ids.length}.`);
    }
  }

  function keyboardMove(event: KeyboardEvent<HTMLButtonElement>, id: string, name: string) {
    const index = ids.indexOf(id);
    const target = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: ids.length - 1 }[event.key];
    if (target === undefined || drag.current) return;
    event.preventDefault();
    if (target < 0 || target >= ids.length || target === index) return;
    onMove(id, target);
    setAnnouncement(`${name}, posizione ${target + 1} di ${ids.length}.`);
    const handle = event.currentTarget;
    requestAnimationFrame(() => {
      handle.focus({ preventScroll: true });
      handle.scrollIntoView({ block: "nearest" });
    });
  }

  function handle(id: string, name: string) {
    return {
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => keyboardMove(event, id, name),
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        if (!event.isPrimary || event.button !== 0 || drag.current) return;
        const container = list.current;
        const scroller = container?.closest<HTMLElement>("[data-form-scroll]");
        if (!container || !scroller) return;
        const target = ids.indexOf(id);
        const rows = Array.from(container.children, (row) => row.getBoundingClientRect());
        const row = rows[target];
        if (!row) return;
        const next = rows[target + 1];
        const previous = rows[target - 1];
        const gap = next ? next.top - row.bottom : previous ? row.top - previous.bottom : 0;
        if (event.pointerType === "touch") event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          id, pointer: event.pointerId, y: event.clientY, startY: event.clientY,
          from: target, target, edge: event.currentTarget.offsetHeight, scroller,
          scrollStart: scroller.scrollTop, centers: rows.map((bounds) => bounds.top + bounds.height / 2),
          slotSize: row.height + gap, active: false,
        };
      },
      onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
        const current = drag.current;
        if (!current || current.pointer !== event.pointerId) return;
        current.y = event.clientY;
        if (!current.active) {
          if (Math.abs(current.y - current.startY) < current.edge / 6) return;
          current.active = true;
          frame.current = requestAnimationFrame(autoScroll);
        }
        updateTarget(current);
      },
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) => finish(event, true),
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => finish(event, false),
      onLostPointerCapture: (event: PointerEvent<HTMLButtonElement>) => finish(event, false),
    };
  }

  return { list, preview, handle, announcement };
}
