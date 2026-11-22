
import { useEffect, useMemo, useState } from "react";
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

import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { workoutApi } from "../../apis/workout";
import {
	db,
	type Exercise,
	type ExerciseSet,
} from "../../db";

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

export function CreateEditWorkoutExercise() {
	const { planId, workoutId, configurationId } = useParams<{
		planId: string;
		workoutId: string;
		configurationId: string;
	}>();

	const navigate = useNavigate();
	const isEditing = Boolean(configurationId);

	const [exercises, setExercises] = useState<Exercise[]>([]);
	const [configuredIds, setConfiguredIds] = useState<Set<string>>(
		new Set(),
	);

	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [query, setQuery] = useState("");

	const [sets, setSets] = useState<ExerciseSet[]>(() =>
		Array.from({ length: DEFAULT_SETS }, createSet),
	);
	const [restSeconds, setRestSeconds] = useState(
		DEFAULT_REST_SECONDS,
	);
	const [notes, setNotes] = useState("");

	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const detailUrl = `/workout-plans/${planId}/workouts/${workoutId}`;

	useEffect(() => {
		let cancelled = false;

		async function load() {
			if (!planId || !workoutId) {
				throw new Error("Allenamento non valido.");
			}

			const workout = await workoutApi.getById(workoutId);

			if (!workout || workout.planId !== planId) {
				throw new Error("Allenamento non trovato.");
			}

			const [catalog, configurations] = await Promise.all([
				db.exercises.orderBy("name").toArray(),
				exerciseConfigurationApi.getByWorkoutId(workoutId),
			]);

			if (configurationId) {
				const configuration =
					await exerciseConfigurationApi.getById(configurationId);

				if (
					!configuration ||
					configuration.workoutId !== workoutId
				) {
					throw new Error("Configurazione non trovata.");
				}

				if (
					!catalog.some(
						(exercise) => exercise.id === configuration.exerciseId,
					)
				) {
					throw new Error("Esercizio non trovato nel catalogo.");
				}

				return {
					catalog,
					configuredIds: new Set(
						configurations.map((config) => config.exerciseId),
					),
					configuration,
				};
			}

			return {
				catalog,
				configuredIds: new Set(
					configurations.map((config) => config.exerciseId),
				),
				configuration: null,
			};
		}

		setIsLoading(true);
		setError(null);

		load()
			.then(({ catalog, configuredIds, configuration }) => {
				if (cancelled) return;

				setExercises(catalog);
				setConfiguredIds(configuredIds);

				if (configuration) {
					setSelectedId(configuration.exerciseId);
					setSets(configuration.sets.map((set) => ({ ...set })));
					setRestSeconds(configuration.restSeconds);
					setNotes(configuration.notes ?? "");
				}
			})
			.catch((error) => {
				if (!cancelled) {
					setError(
						error instanceof Error
							? error.message
							: "Impossibile caricare la configurazione.",
					);
				}
			})
			.finally(() => {
				if (!cancelled) setIsLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [planId, workoutId, configurationId]);

	const selectedExercise = useMemo(
		() => exercises.find((exercise) => exercise.id === selectedId),
		[exercises, selectedId],
	);

	const availableExercises = useMemo(() => {
		const normalizedQuery = query.trim().toLocaleLowerCase("it");

		return exercises.filter((exercise) => {
			if (configuredIds.has(exercise.id)) return false;

			return (
				!normalizedQuery ||
				exercise.name.toLocaleLowerCase("it").includes(normalizedQuery) ||
				exercise.muscleGroup
					.toLocaleLowerCase("it")
					.includes(normalizedQuery)
			);
		});
	}, [exercises, configuredIds, query]);

	const updateSet = (
		id: string,
		field: "reps" | "weightKg",
		value: number | null,
	) => {
		setSets((current) =>
			current.map((set) =>
				set.id === id ? { ...set, [field]: value } : set,
			),
		);
	};

	const handleSave = async () => {
		if (!workoutId || !selectedId || isSaving) return;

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

			navigate(detailUrl, { replace: true });
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Impossibile salvare la configurazione.",
			);
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading) {
		return (
			<p role="status" className="px-4 py-6 text-text-secondary">
				Caricamento...
			</p>
		);
	}

	if (error && exercises.length === 0) {
		return (
			<p role="alert" className="px-4 py-6 text-danger">
				{error}
			</p>
		);
	}

	return (
		<div className="mx-auto w-full min-w-0 space-y-6 px-4 pb-36 text-text-primary">
			<div>
				<h1 className="text-xl font-bold">
					{isEditing ? "Modifica esercizio" : "Aggiungi esercizio"}
				</h1>
				<p className="mt-2 text-sm text-text-secondary">
					{isEditing
						? "Aggiorna la configurazione dell'esercizio."
						: "Seleziona un esercizio e configura le serie."}
				</p>
			</div>

			{/* Exercise selection */}
			<section className="space-y-3">
				<h2 className="text-sm font-semibold">
					Esercizio
				</h2>

				{isEditing ? (
					<div className="rounded-card border border-border-subtle bg-surface p-4">
						<p className="font-semibold">
							{selectedExercise?.name}
						</p>
						<p className="mt-1 text-xs text-text-secondary">
							{selectedExercise?.muscleGroup}
						</p>
					</div>
				) : (
					<>
						<div className="flex items-center gap-3 rounded-control border border-border-subtle bg-surface px-3">
							<Search
								size={20}
								className="shrink-0 text-text-secondary"
								aria-hidden="true"
							/>
							<input
								type="search"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								placeholder="Cerca esercizi"
								aria-label="Cerca esercizi"
								className="h-12 min-w-0 flex-1 bg-transparent text-base text-text-primary outline-none placeholder:text-text-secondary"
							/>
						</div>

						{availableExercises.length === 0 ? (
							<div className="rounded-card border border-border-subtle bg-surface px-5 py-8 text-center">
								<Dumbbell
									size={28}
									className="mx-auto text-text-secondary"
									aria-hidden="true"
								/>
								<p className="mt-4 text-sm text-text-secondary">
									Nessun esercizio disponibile.
								</p>
							</div>
						) : (
							<div className="max-h-72 space-y-2 overflow-y-auto">
								{availableExercises.map((exercise) => {
									const selected = selectedId === exercise.id;

									return (
										<button
											key={exercise.id}
											type="button"
											onClick={() => setSelectedId(exercise.id)}
											aria-pressed={selected}
											className={`flex w-full items-center justify-between gap-3 rounded-card border p-4 text-left ${selected
												? "border-primary bg-primary/10"
												: "border-border-subtle bg-surface"
												}`}
										>
											<div className="min-w-0">
												<p className="break-words font-semibold">
													{exercise.name}
												</p>
												<p className="mt-1 text-xs text-text-secondary">
													{exercise.muscleGroup}
												</p>
											</div>

											{selected && (
												<Check
													size={20}
													className="shrink-0 text-primary"
													aria-hidden="true"
												/>
											)}
										</button>
									);
								})}
							</div>
						)}
					</>
				)}
			</section>

			{/* Configuration */}
			{(selectedId || isEditing) && (
				<>
					<section className="space-y-3">
						<div className="flex items-center justify-between gap-3">
							<h2 className="text-sm font-semibold">
								Serie
							</h2>

							<button
								type="button"
								onClick={() =>
									setSets((current) => [...current, createSet()])
								}
								className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
							>
								<Plus size={17} aria-hidden="true" />
								Aggiungi serie
							</button>
						</div>

						<div className="space-y-2">
							{sets.map((set, index) => (
								<div
									key={set.id}
									className="flex min-w-0 items-end gap-2 rounded-card border border-border-subtle bg-surface p-3"
								>
									<span className="flex h-11 w-6 shrink-0 items-center justify-center text-sm font-semibold text-text-secondary">
										{index + 1}
									</span>

									<label className="min-w-0 flex-1 space-y-1">
										<span className="block text-xs text-text-secondary">
											Ripetizioni
										</span>
										<input
											type="number"
											min={0}
											step={1}
											value={set.reps}
											onChange={(event) =>
												updateSet(
													set.id,
													"reps",
													Number(event.target.value),
												)
											}
											className="h-11 w-full min-w-0 rounded-control border border-border-subtle bg-app-bg px-2 text-center text-base"
										/>
									</label>

									<label className="min-w-0 flex-1 space-y-1">
										<span className="block text-xs text-text-secondary">
											Peso (kg)
										</span>
										<input
											type="number"
											min={0}
											step="any"
											value={set.weightKg ?? ""}
											placeholder="—"
											onChange={(event) =>
												updateSet(
													set.id,
													"weightKg",
													event.target.value === ""
														? null
														: Number(event.target.value),
												)
											}
											className="h-11 w-full min-w-0 rounded-control border border-border-subtle bg-app-bg px-2 text-center text-base"
										/>
									</label>

									<button
										type="button"
										aria-label={`Rimuovi serie ${index + 1}`}
										disabled={sets.length === 1}
										onClick={() =>
											setSets((current) =>
												current.filter((item) => item.id !== set.id),
											)
										}
										className="flex h-11 w-9 shrink-0 items-center justify-center text-text-secondary disabled:opacity-30"
									>
										<Trash2 size={18} aria-hidden="true" />
									</button>
								</div>
							))}
						</div>
					</section>

					{/* Rest */}
					<section className="space-y-2">
						<label
							htmlFor="rest-seconds"
							className="block text-sm font-semibold"
						>
							Recupero tra le serie (secondi)
						</label>

						<div className="flex items-center gap-3">
							<button
								type="button"
								aria-label="Diminuisci recupero"
								onClick={() =>
									setRestSeconds((current) =>
										Math.max(0, current - 15),
									)
								}
								className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border-subtle bg-surface"
							>
								<Minus size={20} aria-hidden="true" />
							</button>

							<input
								id="rest-seconds"
								type="number"
								min={0}
								step={15}
								value={restSeconds}
								onChange={(event) =>
									setRestSeconds(Number(event.target.value))
								}
								className="h-11 min-w-0 flex-1 rounded-control border border-border-subtle bg-surface px-3 text-center text-base"
							/>

							<button
								type="button"
								aria-label="Aumenta recupero"
								onClick={() =>
									setRestSeconds((current) => current + 15)
								}
								className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border-subtle bg-surface"
							>
								<Plus size={20} aria-hidden="true" />
							</button>
						</div>
					</section>

					{/* Notes */}
					<section className="space-y-2">
						<label
							htmlFor="exercise-notes"
							className="block text-sm font-semibold"
						>
							Note
						</label>

						<textarea
							id="exercise-notes"
							rows={3}
							value={notes}
							onChange={(event) => setNotes(event.target.value)}
							placeholder="Indicazioni per questo esercizio..."
							className="w-full min-w-0 resize-y rounded-control border border-border-subtle bg-surface p-3 text-base text-text-primary outline-none"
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

			<button
				type="button"
				disabled={!selectedId || isSaving}
				onClick={handleSave}
				className="flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 text-sm font-semibold text-app-bg disabled:cursor-not-allowed disabled:opacity-50"
			>
				{isSaving
					? "Salvataggio..."
					: isEditing
						? "Salva modifiche"
						: "Aggiungi all'allenamento"}
			</button>
		</div>
	);
}
