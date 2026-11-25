import * as Dialog from "@radix-ui/react-dialog";
import { Check, Dumbbell, X } from "lucide-react";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { Button } from "../../components/shared/Button";
import { CatalogCard } from "../../components/shared/CatalogCard";
import type { SessionExercise } from "../../db";
import { completedCount, isExerciseComplete } from "./session-progress";

export function SessionOverview({ open, onClose, name, exercises, currentIndex, completed, total, onSelect, onFinish }: {
  open: boolean;
  onClose: () => void;
  name: string;
  exercises: SessionExercise[];
  currentIndex: number;
  completed: number;
  total: number;
  onSelect: (index: number) => void;
  onFinish: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <BottomSheetContent layout="sections">
        <header className="shrink-0 space-y-2 p-4">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold">{name}</Dialog.Title>
            <Dialog.Close asChild><Button variant="ghost" aria-label="Chiudi riepilogo" className="size-11"><X size={18} /></Button></Dialog.Close>
          </div>
          <Dialog.Description className="flex flex-wrap justify-between gap-2 text-sm text-text-secondary">
            <span>{exercises.filter(isExerciseComplete).length}/{exercises.length} esercizi completati</span>
            <span>{completed}/{total} serie</span>
          </Dialog.Description>
          <progress aria-label="Serie completate" className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated [&::-webkit-progress-bar]:bg-surface-elevated [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" value={completed} max={total || 1} />
        </header>
        <ul className="min-h-0 space-y-2 overflow-y-auto overscroll-contain px-4">
          {exercises.map((exercise, index) => {
            const count = completedCount(exercise);
            const done = isExerciseComplete(exercise);
            return (
              <li key={exercise.id}>
                <CatalogCard title={exercise.exerciseName}
                  subtitle={`${count}/${exercise.sets.length} serie · ${done ? "Completato" : count ? "In corso" : "Da iniziare"}`}
                  icon={done ? <Check size={19} className="text-primary" /> : <Dumbbell size={19} />}
                  current={index === currentIndex} onActivate={() => onSelect(index)} />
              </li>
            );
          })}
        </ul>
        <footer className="shrink-0 px-4 pt-3">
          <Button variant="primary" className="w-full" onClick={onFinish}>Termina allenamento</Button>
        </footer>
      </BottomSheetContent>
    </Dialog.Root>
  );
}
