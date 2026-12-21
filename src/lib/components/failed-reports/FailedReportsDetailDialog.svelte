<!-- src/lib/components/failed-reports/FailedReportsDetailDialog.svelte -->
<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { Button } from '#lib/components/ui/button/index.js';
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
		<Dialog.Overlay
			class="fixed inset-0 z-[70] bg-black/40 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-[70] flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-2xl outline-none data-[state=closed]:animate-out data-[state=closed]:zoom-out-95 data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:zoom-in-95 data-[state=open]:fade-in"
		>
			{#if report}
				<div class="shrink-0 border-b px-5 py-3">
					<div class="flex items-center justify-between gap-2">
						<Dialog.Title class="text-base font-semibold">
							{report.category || 'Uncategorized'}
						</Dialog.Title>
						<span
							class="rounded-full px-2 py-0.5 text-[0.6rem] font-bold tracking-wide uppercase ring-1 ring-inset {correctedClass(
								report.corrected
							)}"
						>
							{correctedLabel(report.corrected)}
						</span>
					</div>
					<Dialog.Description class="mt-0.5 text-xs text-muted-foreground">
						Report details · {shortRef(report.id)}
					</Dialog.Description>
				</div>

				<div class="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
					<div>
						<p class="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
							Farm
						</p>
						<p class="mt-0.5 text-sm">{farmLabel(farmById, report.farmId)}</p>
						{#if farmAddress(farmById, report.farmId)}
							<p class="text-xs text-gray-500">{farmAddress(farmById, report.farmId)}</p>
						{/if}
					</div>

					<div class="grid grid-cols-2 gap-3 text-sm">
						<div>
							<p class="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
								Report date
							</p>
							<p class="mt-0.5">{formatDate(report.date)}</p>
						</div>
						<div>
							<p class="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
								Audit date
							</p>
							<p class="mt-0.5">{formatDate(report.auditDate)}</p>
						</div>
					</div>

					{#if report.personnel}
						<div>
							<p class="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
								Personnel
							</p>
							<p class="mt-0.5 text-sm">{report.personnel}</p>
						</div>
					{/if}

					{#if report.description}
						<div>
							<p class="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
								Description
							</p>
							<p class="mt-0.5 text-sm leading-snug break-words">{report.description}</p>
						</div>
					{/if}

					{#if report.capa}
						<div class="rounded-md bg-muted/60 px-3 py-2">
							<p class="text-[0.65rem] font-bold tracking-wide text-muted-foreground uppercase">
								CAPA
							</p>
							<p class="mt-1 text-sm leading-snug break-words">{report.capa}</p>
						</div>
					{/if}

					{#if report.beforePhotoUrl || report.afterPhotoUrl}
						<div>
							<p class="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
								Photos
							</p>
							<div class="mt-1.5 flex gap-2">
								{#if report.beforePhotoUrl}
									<button
										type="button"
										onclick={() => onOpenPhoto?.(report.beforePhotoUrl, 'Before photo')}
										class="relative block cursor-zoom-in"
										aria-label="View before photo"
									>
										<img
											src={report.beforePhotoUrl}
											alt="Before"
											class="h-24 w-24 rounded-lg object-cover ring-1 ring-gray-200"
										/>
										<span
											class="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[0.6rem] font-bold text-white uppercase"
										>
											Before
										</span>
									</button>
								{/if}
								{#if report.afterPhotoUrl}
									<button
										type="button"
										onclick={() => onOpenPhoto?.(report.afterPhotoUrl, 'After photo')}
										class="relative block cursor-zoom-in"
										aria-label="View after photo"
									>
										<img
											src={report.afterPhotoUrl}
											alt="After"
											class="h-24 w-24 rounded-lg object-cover ring-1 ring-gray-200"
										/>
										<span
											class="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[0.6rem] font-bold text-white uppercase"
										>
											After
										</span>
									</button>
								{/if}
							</div>
						</div>
					{/if}
				</div>

				<div class="flex shrink-0 gap-2 border-t px-5 py-3">
					<Button type="button" onclick={() => (open = false)} class="flex-1 rounded-full">
						Close
					</Button>
				</div>
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
