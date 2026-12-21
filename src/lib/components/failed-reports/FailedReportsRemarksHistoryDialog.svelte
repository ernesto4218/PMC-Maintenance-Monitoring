<!-- src/lib/components/failed-reports/FailedReportsRemarksHistoryDialog.svelte -->
<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { History as HistoryIcon, MessageSquareText } from '@lucide/svelte';
	import { shortRef } from './helpers.js';

	type HistoryChange = {
		field: 'remarks' | 'corrected';
		label: string;
		from: string;
		to: string;
	};
	type HistoryEntry = {
		id: string;
		remarks: string | null;
		corrected: 'yes' | 'no' | 'partial' | null;
		changes: HistoryChange[];
		changedByName: string;
		changedAt: string | Date;
	};

	let {
		open = $bindable(false),
		report = $bindable(null)
	}: {
		open?: boolean;
		report?: any;
	} = $props();

	let history = $state<HistoryEntry[]>([]);
	let loading = $state(false);
	let error = $state<string | null>(null);
	let endpointMissing = $state(false);

	function formatTime(d: string | Date) {
		const date = typeof d === 'string' ? new Date(d) : d;
		return date.toLocaleTimeString(undefined, {
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function formatDay(d: string | Date) {
		const date = typeof d === 'string' ? new Date(d) : d;
		return date.toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	/** Up to two initials for the avatar circle */
	function initials(name: string | null | undefined) {
		const n = (name ?? '').trim();
		if (!n) return '?';
		const parts = n.split(/\s+/).filter(Boolean);
		const first = parts[0]?.[0] ?? '';
		const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
		return (first + second).toUpperCase() || '?';
	}

	/** Deterministic avatar color per user, so the same person keeps the same color */
	function avatarColor(seed: string | null | undefined) {
		const s = (seed ?? '').trim().toLowerCase();
		if (!s) return 'bg-gray-100 text-gray-700 ring-gray-200';
		let hash = 0;
		for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
		const palette = [
			'bg-blue-50 text-blue-700 ring-blue-200',
			'bg-emerald-50 text-emerald-700 ring-emerald-200',
			'bg-purple-50 text-purple-700 ring-purple-200',
			'bg-amber-50 text-amber-700 ring-amber-200',
			'bg-pink-50 text-pink-700 ring-pink-200',
			'bg-teal-50 text-teal-700 ring-teal-200',
			'bg-indigo-50 text-indigo-700 ring-indigo-200'
		];
		return palette[hash % palette.length];
	}

	$effect(() => {
		if (!open || !report) return;
		const id = report.id;
		loading = true;
		error = null;
		endpointMissing = false;
		history = [];

		// Maintenance proxy route → poultry
		fetch(`/api/failed-reports/${encodeURIComponent(id)}/remarks-history`, {
			headers: { accept: 'application/json' }
		})
			.then(async (res) => {
				const body = await res.json().catch(() => ({}));
				if (!res.ok) throw new Error(body?.message ?? 'Failed to load history.');
				history = body.history ?? [];
				endpointMissing = Boolean(body.endpointMissing);
			})
			.catch((e) => {
				error = e?.message ?? 'Failed to load history.';
			})
			.finally(() => {
				loading = false;
			});
	});
</script>

<Dialog.Root
	{open}
	onOpenChange={(o) => {
		open = o;
		if (!o) report = null;
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-[80] bg-black/40 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-[80] flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none data-[state=closed]:animate-out data-[state=closed]:zoom-out-95 data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:zoom-in-95 data-[state=open]:fade-in"
		>
			{#if report}
				<!-- Header -->
				<div class="shrink-0 border-b bg-gradient-to-r from-stone-50 to-white px-5 py-3">
					<Dialog.Title class="flex items-center gap-2 text-base font-semibold">
						<span
							class="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-600"
						>
							<HistoryIcon class="h-4 w-4" />
						</span>
						<span>
							Remarks history
							<span class="ml-1 text-xs font-normal text-gray-500">
								({history.length}
								{history.length === 1 ? 'change' : 'changes'})
							</span>
						</span>
					</Dialog.Title>
					<Dialog.Description class="mt-0.5 text-xs text-muted-foreground">
						{report.category || 'Uncategorized'} · {shortRef(report.id)}
					</Dialog.Description>
				</div>

				<!-- Chat body -->
				<div class="min-h-0 flex-1 overflow-y-auto bg-stone-50 px-4 py-4">
					{#if loading}
						<div class="space-y-4">
							{#each Array(3) as _}
								<div class="flex items-start gap-2">
									<div class="h-8 w-8 shrink-0 animate-pulse rounded-full bg-gray-200"></div>
									<div class="flex-1 space-y-2">
										<div class="h-3 w-24 animate-pulse rounded bg-gray-200"></div>
										<div
											class="h-14 w-full max-w-[80%] animate-pulse rounded-2xl bg-gray-200"
										></div>
									</div>
								</div>
							{/each}
						</div>
					{:else if error}
						<div class="py-8 text-center">
							<div
								class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-400"
							>
								<MessageSquareText class="h-6 w-6" />
							</div>
							<p class="text-sm font-medium text-gray-900">Couldn't load history</p>
							<p class="mt-1 text-xs text-gray-500">{error}</p>
						</div>
					{:else if endpointMissing}
						<div class="py-10 text-center">
							<div
								class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-400"
							>
								<MessageSquareText class="h-6 w-6" />
							</div>
							<p class="text-sm font-medium text-gray-700">History not available</p>
							<p class="mt-1 text-xs text-gray-500">
								The poultry API doesn't expose remarks history yet.
							</p>
						</div>
					{:else if history.length === 0}
						<div class="py-10 text-center">
							<div
								class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-400"
							>
								<MessageSquareText class="h-6 w-6" />
							</div>
							<p class="text-sm font-medium text-gray-700">No history yet</p>
							<p class="mt-1 text-xs text-gray-500">Changes to remarks will appear here.</p>
						</div>
					{:else}
						<!-- Chat messages -->
						<div class="space-y-4">
							{#each history as entry (entry.id)}
								{@const who = entry.changedByName || 'Unknown user'}
								<div class="flex items-start gap-2.5">
									<!-- Avatar -->
									<div
										class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-1 ring-inset {avatarColor(
											who
										)}"
										aria-hidden="true"
									>
										{initials(who)}
									</div>

									<!-- Bubble column -->
									<div class="min-w-0 flex-1">
										<div class="mb-1 flex items-baseline gap-2">
											<span class="truncate text-xs font-semibold text-gray-900">
												{who}
											</span>
											<span class="shrink-0 text-[10px] text-gray-400">
												{formatDay(entry.changedAt)} · {formatTime(entry.changedAt)}
											</span>
										</div>

										<!-- Bubble -->
										<div
											class="relative max-w-[92%] rounded-2xl rounded-tl-sm border border-gray-200 bg-white px-3.5 py-2.5 text-sm shadow-sm"
										>
											{#if entry.changes.length === 0}
												<p class="text-xs text-gray-400 italic">No recorded changes</p>
											{:else}
												<div class="space-y-2">
													{#each entry.changes as c}
														<div>
															<div
																class="mb-1 inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-stone-600 uppercase"
															>
																{c.label}
															</div>
															{#if c.to}
																<p class="text-sm break-words text-gray-800">
																	{c.to}
																</p>
															{:else}
																<p class="text-sm text-gray-400 italic">(cleared)</p>
															{/if}
														</div>
													{/each}
												</div>
											{/if}
										</div>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>

				<!-- Footer -->
				<div class="flex shrink-0 items-center justify-between border-t bg-white px-5 py-3">
					<p class="text-[11px] text-gray-400">Most recent first</p>
					<button
						type="button"
						onclick={() => (open = false)}
						class="h-10 rounded-full border border-gray-200 px-5 text-sm font-medium text-gray-700 hover:bg-gray-50"
					>
						Close
					</button>
				</div>
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
