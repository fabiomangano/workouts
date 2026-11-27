import * as Dialog from "@radix-ui/react-dialog";
import { Plus, Trash2, TriangleAlert } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { v4 as uuid } from "uuid";
import { AppHeader } from "../../components/layout/AppHeader";
import { FormViewport } from "../../components/layout/FormViewport";
import { Button } from "../../components/shared/Button";

interface EditorActions {
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

function ExerciseFullscreenEditor({ title, description, onCancel, onApply, children }: {
  title: string;
  description: string;
  onCancel: () => void;
  onApply: () => void;
  children: ReactNode;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <Dialog.Portal>
        <Dialog.Content className="fixed inset-0 z-70 overflow-hidden bg-app-bg text-text-primary outline-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            titleRef.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}>
          <FormViewport className="mx-auto flex h-full w-full max-w-107.5 flex-col data-[form-keyboard-open]:h-(--form-visible-height)">
            <Dialog.Title ref={titleRef} tabIndex={-1} className="sr-only">{title}</Dialog.Title>
            <AppHeader title={title} onBack={onCancel}
              actions={<Button variant="header-action" onClick={onApply}>Fine</Button>} />
            <div data-form-scroll className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Dialog.Description className="shrink-0 text-sm leading-relaxed text-text-secondary">{description}</Dialog.Description>
              {children}
            </div>
          </FormViewport>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ExerciseOverviewEditor({ value, onApply, onCancel, onDirtyChange }: EditorActions & {
  value: string;
  onApply: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  return (
    <ExerciseFullscreenEditor title="Panoramica" description="Descrivi lo scopo e le caratteristiche dell’esercizio."
      onCancel={onCancel} onApply={() => onApply(text)}>
      <textarea aria-label="Testo della panoramica" value={text} onChange={(event) => {
        const next = event.currentTarget.value;
        setText(next);
        onDirtyChange(next !== value);
      }} placeholder="Inizia a scrivere..."
        className="min-h-24 w-full flex-1 resize-none bg-transparent py-3 text-base leading-relaxed outline-none placeholder:text-text-secondary" />
      <p className="shrink-0 border-t border-border-subtle pt-2 text-right text-xs tabular-nums text-text-secondary">
        {text.length} {text.length === 1 ? "carattere" : "caratteri"}
      </p>
    </ExerciseFullscreenEditor>
  );
}

function GrowingTextarea({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const field = ref.current;
    if (!field || CSS.supports("field-sizing", "content")) return;

    function resize() {
      if (!field) return;
      field.style.height = "auto";
      field.style.height = `${field.scrollHeight}px`;
    }

    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [value]);

  return (
    <textarea ref={ref} id={id} value={value} rows={1} onChange={(event) => onChange(event.currentTarget.value)}
      className="min-h-12 w-full resize-none overflow-hidden rounded-control bg-app-bg/50 px-3 py-2 text-base leading-relaxed outline-none focus-visible:outline-2 focus-visible:outline-primary [field-sizing:content]" />
  );
}

function nonEmptyTexts(items: { id: string; text: string }[]) {
  return items.map(({ text }) => text.trim()).filter(Boolean);
}

export function ExerciseTextListEditor({ kind, values, onApply, onCancel, onDirtyChange }: EditorActions & {
  kind: "instructions" | "commonMistakes";
  values: string[];
  onApply: (values: string[]) => void;
}) {
  const instructions = kind === "instructions";
  const title = instructions ? "Istruzioni" : "Errori comuni";
  const label = instructions ? "Passaggio" : "Errore";
  const description = instructions
    ? "Descrivi i passaggi necessari per eseguire correttamente l’esercizio."
    : "Indica gli errori da evitare durante l’esecuzione.";
  const [items, setItems] = useState(() => values.map((text) => ({ id: uuid(), text })));
  const addButton = useRef<HTMLButtonElement>(null);

  function update(next: typeof items) {
    setItems(next);
    onDirtyChange(JSON.stringify(nonEmptyTexts(next)) !== JSON.stringify(values.map((value) => value.trim()).filter(Boolean)));
  }

  function addItem() {
    const id = uuid();
    flushSync(() => update([...items, { id, text: "" }]));
    const field = document.getElementById(id);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "nearest" });
  }

  function removeItem(id: string) {
    update(items.filter((item) => item.id !== id));
    addButton.current?.focus({ preventScroll: true });
  }

  return (
    <ExerciseFullscreenEditor title={title} description={description}
      onCancel={onCancel} onApply={() => onApply(nonEmptyTexts(items))}>
      <ul role="list" className="space-y-3">
        {items.map(({ id, text }, index) => (
          <li key={id} className="rounded-card border border-border-subtle bg-surface px-3 pb-3">
            <div className="flex min-h-11 items-center gap-2">
              {instructions ? (
                <span aria-hidden="true" className="grid min-w-5 place-items-center rounded-full bg-primary/10 px-1 text-xs leading-5 text-primary tabular-nums">{index + 1}</span>
              ) : <TriangleAlert size={15} className="shrink-0 text-text-secondary" aria-hidden="true" />}
              <label htmlFor={id} className="min-w-0 flex-1 text-sm font-medium">{label} {index + 1}</label>
              <Button variant="ghost" className="-mr-2 size-11 text-text-secondary!" aria-label={`Rimuovi ${label.toLowerCase()} ${index + 1}`}
                onClick={() => removeItem(id)}>
                <Trash2 size={16} aria-hidden="true" />
              </Button>
            </div>
            <GrowingTextarea id={id} value={text} onChange={(next) => update(items.map((item) => item.id === id ? { ...item, text: next } : item))} />
          </li>
        ))}
      </ul>
      <Button ref={addButton} variant="outline" className="w-full gap-2" onClick={addItem}
        onPointerDown={(event) => {
          if (document.activeElement instanceof HTMLTextAreaElement) event.preventDefault();
        }}>
        <Plus size={16} aria-hidden="true" /> Aggiungi {label.toLowerCase()}
      </Button>
    </ExerciseFullscreenEditor>
  );
}
