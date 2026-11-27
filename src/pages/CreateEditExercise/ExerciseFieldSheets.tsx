import { ImagePlus, Plus, Trash2, Video, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../../components/shared/Button";
import { planFieldClass } from "../../components/shared/workout-plan-styles";
import { useExerciseImage } from "../../hooks/useExerciseImage";
import { isShortTikTokUrl } from "../../utils/video";
import { ExerciseChoices, ExerciseFormSheet } from "./ExerciseFormSheet";

interface SheetActions<Value> {
  onCancel: () => void;
  onApply: (value: Value) => void;
}

interface Choice {
  value: string;
  label: string;
}

export type DraftImage = { id: string } | { file: Blob } | null;
const fieldClass = `${planFieldClass} placeholder:text-text-secondary`;

export function ExerciseSelectionSheet({ title, description, options, value, onCancel, onApply }: SheetActions<string> & {
  title: string;
  description: string;
  options: Choice[];
  value: string;
}) {
  const [selected, setSelected] = useState(value);
  return (
    <ExerciseFormSheet title={title} description={description} onCancel={onCancel} onApply={() => onApply(selected)}
      canApply={options.some((option) => option.value === selected)}>
      <ExerciseChoices label={title} options={options} isSelected={(option) => option === selected} onSelect={setSelected} />
    </ExerciseFormSheet>
  );
}

export function SecondaryMusclesSheet({ options, value, primary, onCancel, onApply }: SheetActions<string[]> & {
  options: Choice[];
  value: string[];
  primary: string;
}) {
  const [selected, setSelected] = useState(value);
  const choices = options.filter(({ value }) => value !== primary || selected.includes(value));
  return (
    <ExerciseFormSheet title="Muscoli secondari" description="Seleziona i gruppi muscolari coinvolti secondariamente."
      onCancel={onCancel} onApply={() => onApply(selected)}>
      <ExerciseChoices label="Muscoli secondari" options={choices} multiple isSelected={(value) => selected.includes(value)}
        onSelect={(value) => setSelected((current) => current.includes(value)
          ? current.filter((item) => item !== value)
          : [...current, value])} />
      <p aria-live="polite" className="text-xs text-text-secondary">
        {selected.length} {selected.length === 1 ? "gruppo selezionato" : "gruppi selezionati"}
      </p>
    </ExerciseFormSheet>
  );
}

function normalizeAlias(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function ExerciseAliasesSheet({ value, onCancel, onApply }: SheetActions<string[]> & { value: string[] }) {
  const [aliases, setAliases] = useState(value);
  const [input, setInput] = useState("");
  const candidate = normalizeAlias(input);
  const canAdd = Boolean(candidate && !aliases.some((alias) =>
    normalizeAlias(alias).toLocaleLowerCase("it") === candidate.toLocaleLowerCase("it")));
  const inputRef = useRef<HTMLInputElement>(null);

  function add() {
    if (!canAdd) return;
    setAliases([...aliases, candidate]);
    setInput("");
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <ExerciseFormSheet title="Nomi alternativi" description="Aggiungi altri nomi con cui è conosciuto l’esercizio per trovarlo più facilmente nel catalogo."
      onCancel={onCancel} onApply={() => onApply(canAdd ? [...aliases, candidate] : aliases)} editable>
      {aliases.length > 0 && (
        <ul role="list" className="flex flex-wrap gap-2">
          {aliases.map((alias, index) => (
            <li key={`${index}-${alias}`} className="max-w-full">
              <Button variant="outline" className="max-w-full gap-2 rounded-full text-left font-normal wrap-anywhere"
                aria-label={`Rimuovi ${alias}`} onClick={() => setAliases(aliases.filter((_, position) => position !== index))}>
                {alias}<X size={13} className="shrink-0" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <input ref={inputRef} type="text" className={`${fieldClass} flex-1`} value={input} placeholder="Nuovo nome..."
          aria-label="Nuovo nome alternativo" onChange={(event) => setInput(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            add();
          }} />
        <Button variant="ghost" disabled={!canAdd} className="size-11 bg-primary/10 disabled:opacity-40"
          aria-label="Aggiungi nome alternativo" onClick={add}>
          <Plus size={18} aria-hidden="true" />
        </Button>
      </div>
    </ExerciseFormSheet>
  );
}

function videoError(input: string) {
  if (!input) return;
  if (isShortTikTokUrl(input)) return "Il link TikTok è abbreviato. Inserisci l’URL completo del video.";
  try {
    const { protocol } = new URL(input);
    if (protocol === "https:" || protocol === "http:") return;
  } catch {
    // Usa lo stesso messaggio per i link incompleti e per i protocolli non supportati.
  }
  return "Inserisci un link video valido.";
}

export function ExerciseVideoSheet({ value, onCancel, onApply, quick = false, busy = false, saveError, builtin = false }: SheetActions<string> & {
  value: string;
  quick?: boolean;
  busy?: boolean;
  saveError?: string;
  builtin?: boolean;
}) {
  const [input, setInput] = useState(value);
  const [online, setOnline] = useState(() => navigator.onLine);
  const error = videoError(input.trim());

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <ExerciseFormSheet title="Video dimostrativo" description="Aggiungi un video che mostri la corretta esecuzione dell’esercizio."
      onCancel={onCancel} onApply={() => onApply(input.trim())} editable canApply={!error && (!quick || Boolean(input.trim()))}
      applyLabel={quick ? "Salva video" : undefined} busy={busy}>
      <p className="flex items-center gap-2 text-xs text-text-secondary">
        <Video size={15} aria-hidden="true" /> YouTube, YouTube Shorts e TikTok
      </p>
      <div className="space-y-2">
        <label htmlFor="exercise-video" className="text-sm font-medium">Link del video</label>
        <input id="exercise-video" type="url" inputMode="url" className={fieldClass} value={input} disabled={busy}
          onChange={(event) => setInput(event.currentTarget.value)} placeholder="https://..."
          aria-invalid={Boolean(error)} aria-describedby={error ? "exercise-video-error" : undefined} />
        {error && <p id="exercise-video-error" role="alert" className="text-xs text-danger">{error}</p>}
        {!online && <p className="text-xs text-text-secondary">Puoi salvare il link offline. La riproduzione richiede una connessione.</p>}
      </div>
      {quick && builtin && <p className="text-xs text-text-secondary">Il video verrà associato a questo esercizio senza creare una copia nel catalogo.</p>}
      {saveError && <p role="alert" className="text-sm text-danger">{saveError}</p>}
      {!quick && (input || value) && <Button variant="ghost" className="w-full gap-2 text-danger!" onClick={() => setInput("")}>
        <Trash2 size={16} aria-hidden="true" /> Rimuovi video
      </Button>}
    </ExerciseFormSheet>
  );
}

function DraftImagePreview({ image }: { image: NonNullable<DraftImage> }) {
  const stored = useExerciseImage("id" in image ? image.id : undefined);
  const file = "file" in image ? image.file : undefined;
  const imageRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const element = imageRef.current;
    if (!element || !file) return;
    const url = URL.createObjectURL(file);
    element.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="relative grid aspect-video place-items-center overflow-hidden rounded-card bg-surface-elevated">
      <p className="text-sm text-text-secondary">Anteprima immagine</p>
      {(stored || file) && <img ref={imageRef} src={stored} alt="Anteprima dell’immagine dell’esercizio"
        onLoad={(event) => { event.currentTarget.hidden = false; }}
        onError={(event) => { event.currentTarget.hidden = true; }}
        className="absolute inset-0 size-full bg-surface-elevated object-contain" />}
    </div>
  );
}

export function ExerciseImageSheet({ value, onCancel, onApply }: SheetActions<DraftImage> & { value: DraftImage }) {
  const [image, setImage] = useState(value);
  const [error, setError] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <ExerciseFormSheet title="Immagine esercizio" onCancel={onCancel} onApply={() => onApply(image)}>
      {image ? <DraftImagePreview image={image} /> : <p className="text-sm text-text-secondary">Nessuna immagine selezionata.</p>}
      <input ref={fileInput} type="file" accept="image/*" hidden aria-label="Scegli un’altra immagine" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        const valid = file.type.startsWith("image/");
        setError(!valid);
        if (valid) setImage({ file });
      }} />
      {error && <p role="alert" className="text-xs text-danger">Seleziona un file immagine valido.</p>}
      <Button variant="outline" className="w-full gap-2" onClick={() => fileInput.current?.click()}>
        <ImagePlus size={17} aria-hidden="true" /> {image ? "Sostituisci immagine" : "Carica immagine"}
      </Button>
      {image && <Button variant="ghost" className="w-full gap-2 text-danger!" onClick={() => { setImage(null); setError(false); }}>
        <Trash2 size={16} aria-hidden="true" /> Rimuovi immagine
      </Button>}
    </ExerciseFormSheet>
  );
}
