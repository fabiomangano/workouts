import * as Dialog from "@radix-ui/react-dialog";
import { Check, Dumbbell, X } from "lucide-react";
import type { ReactElement } from "react";
import { BottomSheetContent } from "../../components/shared/BottomSheetContent";
import { Button } from "../../components/shared/Button";
import { CatalogCard } from "../../components/shared/CatalogCard";
import { ProgressBar } from "../../components/shared/ProgressBar";
import { workoutRowClass } from "../../components/shared/workout-plan-styles";
import type { SessionExercise } from "../../db";
import { completedCount, isExerciseComplete, type SessionProgress } from "./session-progress";

export function SessionOverview({ open, onClose, trigger, name, exercises, progress, currentIndex, onSelect, onFinish }: {
  open?: boolean;
  onClose?: () => void;
  trigger?: ReactElement;
  name: string;
  exercises: SessionExercise[];
  progress: SessionProgress;
  currentIndex?: number;
  onSelect?: (index: number) => void;
  onFinish?: () => void;
}) {
  const { completedExercises, completedSets, totalSets } = progress;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <BottomSheetContent layout="sections">
        <header className="shrink-0 space-y-2 p-4">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold">{name}</Dialog.Title>
            <Dialog.Close asChild><Button variant="ghost" aria-label="Chiudi riepilogo" className="size-11"><X size={18} /></Button></Dialog.Close>
          </div>
          <Dialog.Description className="flex flex-wrap justify-between gap-2 text-sm text-text-secondary">
            <span>{completedExercises}/{exercises.length} esercizi completati</span>
            <span>{completedSets}/{totalSets} serie</span>
          </Dialog.Description>
          <ProgressBar label="Serie completate" value={completedSets} total={totalSets} />
        </header>
        <ul className="min-h-0 space-y-2 overflow-y-auto overscroll-contain px-4">
          {exercises.map((exercise, index) => {
            const count = completedCount(exercise);
            const done = isExerciseComplete(exercise);
            const subtitle = `${count}/${exercise.sets.length} serie · ${done ? "Completato" : count ? "In corso" : "Da iniziare"}`;
            const icon = done ? <Check size={19} className="text-primary" aria-hidden="true" /> : <Dumbbell size={19} aria-hidden="true" />;
            return (
              <li key={exercise.id}>
                {onSelect ? (
                  <CatalogCard title={exercise.exerciseName} subtitle={subtitle} icon={icon}
                    current={index === currentIndex} onActivate={() => onSelect(index)} />
                ) : (
                  <div className={`${workoutRowClass} border border-border-subtle`}>
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-surface-elevated">{icon}</span>
                    <div className="min-w-0 wrap-anywhere">
                      <p className="font-semibold">{exercise.exerciseName}</p>
                      <p className="text-sm text-text-secondary">{subtitle}</p>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {onFinish && (
          <footer className="shrink-0 px-4 pt-3">
            <Button variant="primary" className="w-full" onClick={onFinish}>Termina allenamento</Button>
          </footer>
        )}
      </BottomSheetContent>
    </Dialog.Root>
  );
}
