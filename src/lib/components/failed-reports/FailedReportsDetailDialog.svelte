<!-- src/lib/components/failed-reports/FailedReportsDetailDialog.svelte -->
<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { X } from '@lucide/svelte';
	import {
		correctedClass,
		correctedLabel,
		farmAddress,
		farmLabel,
		formatDate,
		shortRef
	} from './helpers.js';
	import type { FarmById } from './helpers.js';

	let {
		open = $bindable(false),
		report = $bindable(null),
		farmById = {},
		onOpenPhoto
	}: {
		open?: boolean;
		report?: any;
		farmById?: FarmById;
		onOpenPhoto?: (src: string, label: string) => void;
	} = $props();
</script>

<Dialog.Root
	{open}
	onOpenChange={(o) => {
		open = o;
		if (!o) report = null;
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-[70] bg-black/40" />
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-[70] flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg bg-white shadow-2xl outline-none"
		>
			{#if report}
				<div class="relative shrink-0 border-b-2 border-red-600 bg-red-600/5 p-4 pr-12">
					<div class="mb-1 flex flex-wrap items-center gap-2 text-xs">
						<span class="rounded bg-red-600 px-2 py-0.5 font-semibold text-white">
							{farmLabel(farmById, report.farmId)}
						</span>
						<span
							class="rounded-full px-2 py-0.5 font-medium ring-1 ring-inset {correctedClass(
								report.corrected
							)}"
						>
							{correctedLabel(report.corrected)}
						</span>
					</div>
					<Dialog.Title class="text-base leading-snug font-semibold break-words">
						{report.category || 'Uncategorized'}
					</Dialog.Title>
					<Dialog.Description class="sr-only">Report details</Dialog.Description>
					<Dialog.Close
						class="absolute top-3 right-3 rounded p-1 text-muted-foreground hover:text-gray-900"
						aria-label="Close"
					>
						<X class="size-4" />
					</Dialog.Close>
				</div>

				<div class="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
					<dl class="grid grid-cols-2 gap-x-3 gap-y-2">
						{#each [['Report date', formatDate(report.date)], ['Audit date', formatDate(report.auditDate)], ['Personnel', report.personnel], ['Reference', shortRef(report.id)]] as [label, value] (label)}
							<div>
								<dt class="text-xs text-muted-foreground">{label}</dt>
								<dd class="text-sm font-medium break-words">{value || '—'}</dd>
							</div>
						{/each}
					</dl>

					{#if farmAddress(farmById, report.farmId)}
						<p class="text-xs text-muted-foreground">{farmAddress(farmById, report.farmId)}</p>
					{/if}

					{#each [['Description', report.description], ['CAPA', report.capa], ['Remarks', report.remarks]] as [label, value] (label)}
						{#if value}
							<div class="rounded-md bg-muted/60 px-3 py-2">
								<p class="text-xs text-muted-foreground">{label}</p>
								<p class="text-sm break-words whitespace-pre-wrap">{value}</p>
							</div>
						{/if}
					{/each}

					{#if report.beforePhotoUrl || report.afterPhotoUrl}
						<div class="grid grid-cols-2 gap-2">
							{#each [['Before', report.beforePhotoUrl], ['After', report.afterPhotoUrl]] as [label, url] (label)}
								{#if url}
									<button
										type="button"
										onclick={() => onOpenPhoto?.(url, `${label} photo`)}
										class="cursor-zoom-in text-left"
										aria-label="View {label} photo"
									>
										<img src={url} alt={label} class="h-28 w-full rounded-md border object-cover" />
										<span class="text-xs text-muted-foreground">{label}</span>
									</button>
								{/if}
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
