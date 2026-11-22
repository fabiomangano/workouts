
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router";

import { workoutPlanApi } from "../../apis/workout-plan";

export function CreateEditWorkoutPlan() {
	const { id } = useParams<{ id: string }>();
	const isEditing = Boolean(id);
	const navigate = useNavigate();

	const [name, setName] = useState("");
	const [startDate, setStartDate] = useState(() =>
		new Date().toLocaleDateString("en-CA"),
	);
	const [endDate, setEndDate] = useState("");

	const [isLoading, setIsLoading] = useState(isEditing);
	const [isSaving, setIsSaving] = useState(false);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [validationError, setValidationError] = useState<string | null>(
		null,
	);

	useEffect(() => {
		if (!id) return;

		let cancelled = false;

		setIsLoading(true);
		setLoadError(null);

		workoutPlanApi
			.getById(id)
			.then((plan) => {
				if (cancelled) return;

				if (!plan) {
					setLoadError("Scheda non trovata.");
					return;
				}

				setName(plan.name);
				setStartDate(plan.startDate);
				setEndDate(plan.endDate ?? "");
			})
			.catch(() => {
				if (!cancelled) {
					setLoadError("Impossibile caricare la scheda.");
				}
			})
			.finally(() => {
				if (!cancelled) setIsLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [id]);

	const handleSubmit = async (
		event: FormEvent<HTMLFormElement>,
	) => {
		event.preventDefault();

		if (isLoading || isSaving || loadError) return;

		setValidationError(null);

		const trimmedName = name.trim();

		if (!trimmedName) {
			setValidationError("Inserisci il nome della scheda.");
			return;
		}

		if (!startDate) {
			setValidationError("Inserisci la data di inizio.");
			return;
		}

		if (endDate && endDate < startDate) {
			setValidationError(
				"La data di fine non può precedere quella di inizio.",
			);
			return;
		}

		setIsSaving(true);

		try {
			const input = {
				name: trimmedName,
				startDate,
				endDate: endDate || undefined,
			};

			if (id) {
				await workoutPlanApi.update(id, input);
				navigate(`/workout-plans/${id}`);
			} else {
				const plan = await workoutPlanApi.create(input);
				navigate(`/workout-plans/${plan.id}`);
			}
		} catch (error) {
			setValidationError(
				error instanceof Error
					? error.message
					: "Impossibile salvare la scheda.",
			);
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading) {
		return (
			<p
				role="status"
				className="px-4 py-6 text-text-secondary"
			>
				Caricamento scheda...
			</p>
		);
	}

	if (loadError) {
		return (
			<p role="alert" className="px-4 py-6 text-danger">
				{loadError}
			</p>
		);
	}

	return (
		<div className="mx-auto box-border w-full min-w-0 px-4 pb-36 pt-0 text-text-primary">
			<form onSubmit={handleSubmit} noValidate>
				<div className="space-y-6">
					<div className="space-y-2">
						<label
							htmlFor="plan-name"
							className="block text-sm font-medium text-text-primary"
						>
							Nome scheda
							<span className="ml-1 text-primary">*</span>
						</label>

						<input
							id="plan-name"
							type="text"
							value={name}
							onChange={(event) => setName(event.target.value)}
							placeholder="Es. Full Body 3 giorni"
							autoComplete="off"
							required
							className="block w-full rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary"
						/>
					</div>

					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
						<div className="space-y-2">
							<label
								htmlFor="plan-start-date"
								className="block text-sm font-medium text-text-primary"
							>
								Data inizio
								<span className="ml-1 text-primary">*</span>
							</label>

							<input
								id="plan-start-date"
								type="date"
								value={startDate}
								onChange={(event) =>
									setStartDate(event.target.value)
								}
								required
								className="block w-full min-w-0 rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none focus:border-primary"
							/>
						</div>

						<div className="space-y-2">
							<label
								htmlFor="plan-end-date"
								className="block text-sm font-medium text-text-primary"
							>
								Data fine
								<span className="ml-2 text-xs font-normal text-text-secondary">
									Opzionale
								</span>
							</label>

							<input
								id="plan-end-date"
								type="date"
								value={endDate}
								min={startDate || undefined}
								onChange={(event) =>
									setEndDate(event.target.value)
								}
								className="block w-full min-w-0 rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none focus:border-primary"
							/>
						</div>
					</div>
				</div>

				<div className="mt-8 rounded-card border border-border-subtle bg-surface px-4 py-4">
					<p className="text-sm font-semibold text-text-primary">
						Allenamenti
					</p>

					<p className="mt-2 text-sm leading-relaxed text-text-secondary">
						Dopo aver salvato la scheda potrai aggiungere
						gli allenamenti, configurare gli esercizi
						e assegnare i giorni della settimana.
					</p>
				</div>

				{validationError && (
					<p
						role="alert"
						className="mt-6 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
					>
						{validationError}
					</p>
				)}

				<div className="mt-8">
					<button
						type="submit"
						disabled={isSaving}
						className="flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 text-sm font-semibold text-app-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
					>
						{isSaving
							? "Salvataggio..."
							: isEditing
								? "Salva modifiche"
								: "Salva scheda"}
					</button>
				</div>
			</form>
		</div>
	);
}
