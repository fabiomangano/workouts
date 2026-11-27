import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";

export const numericInputClass = "min-h-11 w-full min-w-0 text-center text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-primary";

interface NumericValueProps {
  label: string;
  value: number | null;
  minimum?: number;
  maximum?: number;
  decimal?: boolean;
  allowEmpty?: boolean;
  disabled?: boolean;
  onCommit: (value: number | null) => void;
}

export function NumericValueInput({ label, value, minimum = 0, maximum, decimal, allowEmpty = decimal, onCommit, disabled, className, id }: NumericValueProps & {
  id?: string;
  className: string;
}) {
  const [editing, setEditing] = useState<string>();
  const [invalid, setInvalid] = useState(false);

  function commit(text: string) {
    setEditing(undefined);
    const cleaned = text.trim().replace(",", ".");
    if (allowEmpty && cleaned === "") {
      onCommit(null);
      setInvalid(false);
      return;
    }
    const result = Number(cleaned);
    const valid = (decimal ? /^(?:\d+\.?\d*|\.\d+)$/.test(cleaned) : /^\d+$/.test(cleaned)) &&
      (decimal ? Number.isFinite(result) : Number.isSafeInteger(result)) &&
      result >= minimum && (maximum === undefined || result <= maximum);
    setInvalid(!valid);
    if (valid && result !== value) onCommit(result);
  }

  return (
    <input id={id} aria-label={label} type="text" inputMode={decimal ? "decimal" : "numeric"} disabled={disabled}
      value={editing ?? (value === null ? "" : String(value).replace(".", ","))}
      placeholder={decimal ? "—" : undefined} aria-invalid={invalid || undefined}
      title={invalid ? "Valore non valido" : undefined}
      onChange={(event) => { setEditing(event.currentTarget.value); setInvalid(false); }}
      onBlur={(event) => { if (editing !== undefined) commit(event.currentTarget.value); }}
      onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
      className={`${className} ${invalid ? "text-danger ring-1 ring-danger" : ""}`} />
  );
}

const stepButton = "min-h-11 min-w-0 items-center justify-center disabled:opacity-40 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary";

export function NumericStepper({ onMinus, onPlus, variant, unit, accentPlus = false, ...field }: NumericValueProps & {
  onMinus: () => void;
  onPlus: () => void;
  variant?: "inline" | "table" | "compact-inline";
  unit?: string;
  accentPlus?: boolean;
}) {
  const id = useId();
  const { value, label, allowEmpty = field.decimal, minimum = 0, maximum, disabled } = field;
  const inline = variant === "inline" || variant === "compact-inline";
  const compactInline = variant === "compact-inline";
  const table = variant === "table";
  const compact = inline || table;

  return (
    <div className={inline ? "flex min-w-0 items-center justify-between gap-2" : table ? "@container min-w-0" : "min-w-0 space-y-1"}>
      <label htmlFor={id} className={table ? "sr-only" : inline ? "text-sm" : "block text-xs font-medium"}>{label}</label>
      <div className={`grid ${table
        ? "grid-cols-1 rounded-lg bg-surface-elevated/50 @min-[8rem]:grid-cols-[--spacing(11)_minmax(0,1fr)_--spacing(11)]"
        : compactInline ? "w-32 shrink-0 grid-cols-[--spacing(9)_minmax(0,1fr)_--spacing(9)] rounded-lg bg-surface-elevated/50"
          : `grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] rounded-control bg-surface-elevated ${inline ? "w-36 shrink-0" : ""}`}`}>
        <button type="button" aria-label={`Diminuisci ${label.toLowerCase()}`} disabled={disabled || value === null || (!allowEmpty && value <= minimum)}
          onClick={onMinus} className={`${stepButton} rounded-l-control ${table ? "hidden @min-[8rem]:flex" : "flex"} ${compact ? "text-text-secondary" : ""}`}><Minus size={16} aria-hidden="true" /></button>
        <div className="flex min-w-0 items-center">
          <NumericValueInput {...field} id={id} className={numericInputClass} />
          {unit && <span className="shrink-0 text-xs text-text-secondary">{unit}</span>}
        </div>
        <button type="button" aria-label={`Aumenta ${label.toLowerCase()}`} disabled={disabled || (maximum !== undefined && value !== null && value >= maximum)}
          onClick={onPlus} className={`${stepButton} rounded-r-control ${table ? "hidden @min-[8rem]:flex" : "flex"} ${compact || accentPlus ? "text-primary" : ""}`}><Plus size={16} aria-hidden="true" /></button>
      </div>
    </div>
  );
}
