
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
	Check,
	Dumbbell,
	Minus,
	Plus,
	Search,
	Trash2,
} from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { EmptyState } from "../../components/shared/EmptyState";

import { exerciseApi, matchesExerciseFilters } from "../../apis/exercise";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { workoutApi } from "../../apis/workout";
import type { Exercise, ExerciseSet } from "../../db";

const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;
const DEFAULT_REST_SECONDS = 90;

function createSet(): ExerciseSet {
	return {
		id: uuidv4(),
		reps: DEFAULT_REPS,
		weightKg: null,
	};
}

function createDefaultSets(): ExerciseSet[] {
	return Array.from(
		{ length: DEFAULT_SETS },
		() => createSet(),
	);
}

export function CreateEditWorkoutExercise() {
	const navigate = useNavigate();

	const { planId, workoutId, configurationId } = useParams<{
		planId: string;
		workoutId: string;
		configurationId: string;
	}>();

	const isEditing = Boolean(configurationId);

	const [exercises, setExercises] = useState<Exercise[]>([]);
	const [configuredIds, setConfiguredIds] = useState<string[]>([]);

	const [selectedId, setSelectedId] = useState("");
	const [search, setSearch] = useState("");

	const [sets, setSets] = useState<ExerciseSet[]>(
		createDefaultSets,
	);
	const [restSeconds, setRestSeconds] = useState(
		DEFAULT_REST_SECONDS,
	);
	const [notes, setNotes] = useState("");

	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);

	const [error, setError] = useState<string | null>(null);

	const workoutUrl =
		`/workout-plans/${planId}/workouts/${workoutId}`;

	useEffect(() => {
		let cancelled = false;

		async function loadData() {
			if (!planId || !workoutId) {
				throw new Error("Allenamento non valido.");
			}

			const workout = await workoutApi.getById(workoutId);

			if (!workout || workout.planId !== planId) {
				throw new Error("Allenamento non trovato.");
			}

			const [catalog, configurations] = await Promise.all([
				exerciseApi.getAll(),
				exerciseConfigurationApi.getByWorkoutId(workoutId),
			]);

			if (cancelled) return;

			setExercises(catalog);
			setConfiguredIds(
				configurations.map((configuration) => configuration.exerciseId),
			);

			if (configurationId) {
				const configuration =
					await exerciseConfigurationApi.getById(configurationId);

				if (!configuration || configuration.workoutId !== workoutId) {
					throw new Error("Configurazione non trovata.");
				}

				const exerciseExists = catalog.some(
					(exercise) => exercise.id === configuration.exerciseId,
				);

				if (!exerciseExists) {
					throw new Error("Esercizio non trovato nel catalogo.");
				}

				if (cancelled) return;

				setSelectedId(configuration.exerciseId);
				setSets(configuration.sets.map((set) => ({ ...set })));
				setRestSeconds(configuration.restSeconds);
				setNotes(configuration.notes ?? "");
			}
		}

		setIsLoading(true);
		setError(null);

		loadData()
			.catch((error) => {
				if (!cancelled) {
					setError(
						error instanceof Error
							? error.message
							: "Impossibile caricare i dati.",
					);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [planId, workoutId, configurationId]);

	const selectedExercise = exercises.find(
		(exercise) => exercise.id === selectedId,
	);

	const matchesSearch = matchesExerciseFilters({ search });
	const availableExercises = exercises.filter((exercise) =>
		!exercise.isArchived && !configuredIds.includes(exercise.id) && matchesSearch(exercise),
	);

	function updateSet(
		setId: string,
		changes: Partial<ExerciseSet>,
	) {
		setSets((current) =>
			current.map((set) =>
				set.id === setId
					? { ...set, ...changes }
					: set,
			),
		);
	}

	function addSet() {
		setSets((current) => [...current, createSet()]);
	}

	function removeSet(setId: string) {
		setSets((current) =>
			current.length > 1
				? current.filter((set) => set.id !== setId)
				: current,
		);
	}

	async function handleSave() {
		if (!workoutId || !planId || !selectedId) {
			setError("Seleziona un esercizio.");
			return;
		}

		if (isSaving || isDeleting) return;

		setIsSaving(true);
		setError(null);

		try {
			if (configurationId) {
				await exerciseConfigurationApi.update(configurationId, {
					sets,
					restSeconds,
					notes: notes.trim(),
				});
			} else {
				await exerciseConfigurationApi.create({
					workoutId,
					exerciseId: selectedId,
					sets,
					restSeconds,
					notes: notes.trim(),
				});
			}

			navigate(workoutUrl, { replace: true });
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Impossibile salvare l'esercizio.",
			);
		} finally {
			setIsSaving(false);
		}
	}

	async function handleDelete() {
		if (!configurationId || !planId || !workoutId) {
			return;
		}

		if (isSaving || isDeleting) return;

		setConfirmDelete(true);
	}

	async function confirmRemove() {
		if (!configurationId || !planId || !workoutId || isSaving || isDeleting) return;
		setIsDeleting(true);
		setError(null);

		try {
			await exerciseConfigurationApi.remove(configurationId);

			navigate(workoutUrl, { replace: true });
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Impossibile rimuovere l'esercizio.",
			);
		} finally {
			setIsDeleting(false);
		}
	}

	if (isLoading) {
		return (
			<p
				role="status"
				className="px-4 py-6 text-text-secondary"
			>
				Caricamento...
			</p>
		);
	}

	if (error && exercises.length === 0) {
		return (
			<p
				role="alert"
				className="px-4 py-6 text-danger"
			>
				{error}
			</p>
		);
	}

	return (
		<div data-form-footer-space className="mx-auto w-full min-w-0 space-y-6 px-4 pb-36 text-text-primary">
			<section className="space-y-3">
				<h1 className="text-xl font-bold">
					{isEditing
						? "Modifica esercizio"
						: "Aggiungi esercizio"}
				</h1>

				<p className="text-sm leading-relaxed text-text-secondary">
					{isEditing
						? "Modifica la configurazione dell'esercizio in questo allenamento."
						: "Seleziona un esercizio dal catalogo e configura le serie."}
				</p>
			</section>

			{!isEditing && (
				<section className="space-y-3">
					<label
						htmlFor="exercise-search"
						className="block text-sm font-medium"
					>
						Cerca esercizio
					</label>

					<div className="flex items-center gap-3 rounded-control border border-border-subtle bg-surface px-3">
						<Search
							size={18}
							aria-hidden="true"
							className="shrink-0 text-text-secondary"
						/>

						<input
							id="exercise-search"
							type="search"
							value={search}
							onChange={(event) => setSearch(event.target.value)}
							placeholder="Nome esercizio..."
							className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
						/>
					</div>

					<div className="max-h-64 space-y-2 overflow-y-auto">
						{availableExercises.length === 0 ? (
							<EmptyState layout="inline" icon={<Search aria-hidden="true" />} title="Nessun risultato"
								description="Modifica la ricerca o aggiungi un esercizio al catalogo." />
						) : (
							availableExercises.map((exercise) => {
								const isSelected = selectedId === exercise.id;

								return (
									<button
										key={exercise.id}
										type="button"
										onClick={() => setSelectedId(exercise.id)}
										className={`flex w-full items-center justify-between gap-3 rounded-control border p-3 text-left ${isSelected
												? "border-primary bg-primary/10"
												: "border-border-subtle bg-surface"
											}`}
									>
										<div className="flex min-w-0 items-center gap-3">
											<Dumbbell
												size={18}
												aria-hidden="true"
												className="shrink-0 text-text-secondary"
											/>

											<div className="min-w-0">
												<p className="break-words text-sm font-semibold">
													{exercise.name}
												</p>

												<p className="mt-1 text-xs text-text-secondary">
													{exercise.muscleGroup}
												</p>
											</div>
										</div>

										{isSelected && (
											<Check
												size={18}
												aria-hidden="true"
												className="shrink-0 text-primary"
											/>
										)}
									</button>
								);
							})
						)}
					</div>
				</section>
			)}

			{selectedExercise && (
				<>
					{isEditing && (
						<section className="rounded-card border border-border-subtle bg-surface p-4">
							<div className="flex items-center gap-3">
								<Dumbbell
									size={20}
									aria-hidden="true"
									className="shrink-0 text-primary"
								/>

								<div className="min-w-0">
									<p className="break-words font-semibold">
										{selectedExercise.name}
									</p>

									<p className="mt-1 text-sm text-text-secondary">
										{selectedExercise.muscleGroup}
									</p>
								</div>
							</div>
						</section>
					)}

					<section className="space-y-4">
						<div className="flex items-center justify-between">
							<h2 className="text-lg font-semibold">
								Serie
							</h2>

							<button
								type="button"
								onClick={addSet}
								disabled={isSaving || isDeleting}
								className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface px-3 py-2 text-sm font-semibold disabled:opacity-50"
							>
								<Plus size={16} aria-hidden="true" />
								Aggiungi serie
							</button>
						</div>

						<div className="space-y-3">
							{sets.map((set, index) => (
								<div
									key={set.id}
									className="rounded-card border border-border-subtle bg-surface p-4"
								>
									<div className="mb-3 flex items-center justify-between">
										<p className="text-sm font-semibold">
											Serie {index + 1}
										</p>

										<button
											type="button"
											onClick={() => removeSet(set.id)}
											disabled={
												sets.length <= 1 ||
												isSaving ||
												isDeleting
											}
											aria-label={`Rimuovi serie ${index + 1}`}
											className="rounded-control p-2 text-danger disabled:opacity-30"
										>
											<Trash2 size={18} aria-hidden="true" />
										</button>
									</div>

									<div className="grid grid-cols-2 gap-3">
										<div className="min-w-0 space-y-2">
											<label
												htmlFor={`reps-${set.id}`}
												className="block text-xs text-text-secondary"
											>
												Ripetizioni
											</label>

											<input
												id={`reps-${set.id}`}
												type="number"
												min={0}
												step={1}
												inputMode="numeric"
												value={set.reps}
												onChange={(event) =>
													updateSet(set.id, {
														reps: Number(event.target.value),
													})
												}
												className="w-full min-w-0 rounded-control border border-border-subtle bg-app-bg px-3 py-3 text-sm outline-none focus:border-primary"
											/>
										</div>

										<div className="min-w-0 space-y-2">
											<label
												htmlFor={`weight-${set.id}`}
												className="block text-xs text-text-secondary"
											>
												Peso (kg)
											</label>

											<input
												id={`weight-${set.id}`}
												type="number"
												min={0}
												step="any"
												inputMode="decimal"
												value={set.weightKg ?? ""}
												onChange={(event) =>
													updateSet(set.id, {
														weightKg:
															event.target.value === ""
																? null
																: Number(event.target.value),
													})
												}
												placeholder="—"
												className="w-full min-w-0 rounded-control border border-border-subtle bg-app-bg px-3 py-3 text-sm outline-none focus:border-primary"
											/>
										</div>
									</div>
								</div>
							))}
						</div>
					</section>

					<section className="space-y-3">
						<div className="flex items-center justify-between">
							<h2 className="text-lg font-semibold">
								Recupero
							</h2>

							<span className="text-sm text-text-secondary">
								Secondi
							</span>
						</div>

						<div className="flex items-center gap-3">
							<button
								type="button"
								onClick={() =>
									setRestSeconds((current) =>
										Math.max(0, current - 15),
									)
								}
								disabled={isSaving || isDeleting}
								aria-label="Diminuisci recupero"
								className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control border border-border-subtle bg-surface disabled:opacity-50"
							>
								<Minus size={20} aria-hidden="true" />
							</button>

							<input
								type="number"
								min={0}
								step={15}
								inputMode="numeric"
								aria-label="Recupero in secondi"
								value={restSeconds}
								onChange={(event) =>
									setRestSeconds(Number(event.target.value))
								}
								className="h-12 min-w-0 flex-1 rounded-control border border-border-subtle bg-surface px-3 text-center text-base font-semibold outline-none focus:border-primary"
							/>

							<button
								type="button"
								onClick={() =>
									setRestSeconds((current) => current + 15)
								}
								disabled={isSaving || isDeleting}
								aria-label="Aumenta recupero"
								className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control border border-border-subtle bg-surface disabled:opacity-50"
							>
								<Plus size={20} aria-hidden="true" />
							</button>
						</div>
					</section>

					<section className="space-y-3">
						<label
							htmlFor="configuration-notes"
							className="block text-lg font-semibold"
						>
							Note
						</label>

						<textarea
							id="configuration-notes"
							value={notes}
							onChange={(event) => setNotes(event.target.value)}
							rows={4}
							placeholder="Indicazioni per questo esercizio..."
							disabled={isSaving || isDeleting}
							className="w-full min-w-0 resize-y rounded-control border border-border-subtle bg-surface px-3 py-3 text-sm outline-none focus:border-primary disabled:opacity-50"
						/>
					</section>
				</>
			)}

			{error && (
				<p
					role="alert"
					className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
				>
					{error}
				</p>
			)}

			{selectedExercise && (
				<section data-form-footer className="space-y-3">
					<button
						type="button"
						onClick={handleSave}
						disabled={isSaving || isDeleting}
						className="w-full rounded-control bg-primary px-4 py-3 font-semibold text-app-bg disabled:opacity-50"
					>
						{isSaving
							? "Salvataggio..."
							: isEditing
								? "Salva modifiche"
								: "Aggiungi all'allenamento"}
					</button>

					{isEditing && (
						<button
							type="button"
							onClick={handleDelete}
							disabled={isSaving || isDeleting}
							className="inline-flex w-full items-center justify-center gap-2 rounded-control border border-danger/30 px-4 py-3 font-semibold text-danger disabled:opacity-50"
						>
							<Trash2 size={18} aria-hidden="true" />

							{isDeleting
								? "Rimozione..."
								: "Rimuovi dall'allenamento"}
						</button>
					)}
				</section>
			)}
			<ConfirmationSheet open={confirmDelete} variant="destructive" icon={Trash2}
				title="Rimuovere l’esercizio dall’allenamento?"
				description="La configurazione di questo esercizio verrà rimossa dall’allenamento."
				confirmLabel="Rimuovi dall’allenamento" confirmBusyLabel="Rimozione…" cancelLabel="Annulla"
				busy={isDeleting} error={error} onCancel={() => { if (!isDeleting) setConfirmDelete(false); }}
				onConfirm={confirmRemove} />
		</div>
	);
}
