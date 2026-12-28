<!-- src/lib/components/failed-reports/FailedReportsTable.svelte -->
<script lang="ts">
	import {
		ArrowDown,
		ArrowUp,
		ArrowUpDown,
		ChevronLeft,
		ChevronRight,
		Eye,
		History,
		Pencil
	} from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import {
		ageInfo,
		correctedClass,
		correctedLabel,
		farmAddress,
		farmLabel,
		formatDate
	} from './helpers.js';
	import type { FarmById, SortDir, SortKey } from './helpers.js';

	let {
		paginated,
		sortedLength,
		reportsLength,
		hasFilters,
		displayPage,
		totalPages,
		farmById,
		sortKey,
		sortDir,
		pageSizeRaw = $bindable('10'),
		onToggleSort,
		onGoToPage,
		onOpenDetail,
		onOpenRemarks,
		onOpenHistory,
		onClearFilters
	}: {
		paginated: any[];
		sortedLength: number;
		reportsLength: number;
		hasFilters: boolean;
		displayPage: number;
		totalPages: number;
		farmById: FarmById;
		sortKey: SortKey;
		sortDir: SortDir;
		pageSizeRaw?: string;
		onToggleSort: (key: SortKey) => void;
		onGoToPage: (p: number) => void;
		onOpenDetail: (r: any) => void;
		onOpenRemarks: (r: any) => void;
		onOpenHistory: (r: any) => void;
		onClearFilters: () => void;
	} = $props();

	const pageSize = $derived(Number(pageSizeRaw) || 10);

	const actions = $derived([
		{ label: 'View remarks history', icon: History, run: onOpenHistory },
		{ label: 'Edit remarks', icon: Pencil, run: onOpenRemarks },
		{ label: 'View report', icon: Eye, run: onOpenDetail }
	]);
</script>

{#snippet head(label: string, key?: SortKey)}
	<Table.Head
		class="h-8"
		aria-sort={key && sortKey === key
			? sortDir === 'asc'
				? 'ascending'
				: 'descending'
			: undefined}
	>
		{#if key}
			<button
				type="button"
				onclick={() => onToggleSort(key)}
				class="inline-flex items-center gap-1 hover:text-red-600"
			>
				{label}
				{#if sortKey !== key}
					<ArrowUpDown size={12} class="opacity-40" />
				{:else if sortDir === 'asc'}
					<ArrowUp size={12} class="text-red-600" />
				{:else}
					<ArrowDown size={12} class="text-red-600" />
				{/if}
			</button>
		{:else}
			{label}
		{/if}
	</Table.Head>
{/snippet}

<div class="space-y-2 p-4">
	{#if paginated.length === 0}
		<div class="rounded-md border bg-card py-10 text-center">
			<p class="text-sm font-medium">No reports found</p>
			{#if hasFilters}
				<button
					type="button"
					onclick={onClearFilters}
					class="text-xs font-medium text-red-600 hover:underline"
				>
					Clear filters
				</button>
			{/if}
		</div>
	{:else}
		<div class="overflow-x-auto rounded-md border bg-card">
			<Table.Root class="min-w-max text-xs">
				<Table.Header>
					<Table.Row class="bg-muted/50">
						{@render head('Date', 'date')}
						{@render head('Category', 'category')}
						{@render head('Farm')}
						{@render head('Description')}
						{@render head('Remarks')}
						{@render head('Audit date', 'auditDate')}
						{@render head('Photos')}
						{@render head('Status')}
						<Table.Head class="h-8 w-24"><span class="sr-only">Actions</span></Table.Head>
					</Table.Row>
				</Table.Header>

				<Table.Body>
					{#each paginated as report (report.id)}
						{@const age = ageInfo(report.date)}
						<Table.Row class="cursor-pointer even:bg-muted/30" onclick={() => onOpenDetail(report)}>
							<Table.Cell class="py-1.5 whitespace-nowrap">
								<p>{formatDate(report.date)}</p>
								<span class="rounded px-1 text-[11px] font-medium ring-1 ring-inset {age.cls}">
									{age.label}
								</span>
							</Table.Cell>
							<Table.Cell class="py-1.5 whitespace-nowrap">
								<!-- A real button, so keyboard users can open the report too -->
								<button
									type="button"
									class="cursor-pointer font-medium hover:underline"
									onclick={(e) => {
										e.stopPropagation();
										onOpenDetail(report);
									}}
								>
									{report.category || 'Uncategorized'}
								</button>
							</Table.Cell>
							<Table.Cell class="py-1.5">
								<div class="w-52 whitespace-normal">
									<p class="font-semibold text-red-600">{farmLabel(farmById, report.farmId)}</p>
									{#if farmAddress(farmById, report.farmId)}
										<p class="text-muted-foreground">{farmAddress(farmById, report.farmId)}</p>
									{/if}
									{#if report.personnel}
										<p class="text-muted-foreground">{report.personnel}</p>
									{/if}
								</div>
							</Table.Cell>
							<Table.Cell class="py-1.5">
								<p class="w-72 break-words whitespace-pre-wrap">{report.description || '—'}</p>
							</Table.Cell>
							<Table.Cell class="py-1.5">
								<p class="w-56 break-words whitespace-pre-wrap">
									{report.remarks?.trim() || '—'}
								</p>
							</Table.Cell>
							<Table.Cell class="py-1.5 whitespace-nowrap">
								{formatDate(report.auditDate)}
							</Table.Cell>
							<Table.Cell class="py-1.5">
								<div class="flex gap-1">
									{#each [['Before', report.beforePhotoUrl], ['After', report.afterPhotoUrl]] as [label, url] (label)}
										{#if url}
											<img
												src={url}
												alt={label}
												title={label}
												loading="lazy"
												class="size-8 rounded object-cover"
											/>
										{/if}
									{/each}
									{#if !report.beforePhotoUrl && !report.afterPhotoUrl}—{/if}
								</div>
							</Table.Cell>
							<Table.Cell class="py-1.5 whitespace-nowrap">
								<span
									class="rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset {correctedClass(
										report.corrected
									)}"
								>
									{correctedLabel(report.corrected)}
								</span>
							</Table.Cell>
							<Table.Cell class="py-1.5">
								<div class="flex justify-end">
									{#each actions as a (a.label)}
										<Button
											type="button"
											variant="ghost"
											size="icon"
											class="size-7 rounded-md"
											aria-label={a.label}
											title={a.label}
											onclick={(e: MouseEvent) => {
												e.stopPropagation();
												a.run(report);
											}}
										>
											<a.icon class="size-3.5" />
										</Button>
									{/each}
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}

	{#if sortedLength > 0}
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
				<span>Rows per page</span>
				<Select.Root type="single" bind:value={pageSizeRaw}>
					<Select.Trigger size="sm" class="w-20 rounded-md text-xs" aria-label="Rows per page">
						{pageSizeRaw}
					</Select.Trigger>
					<Select.Content class="rounded-md">
						<Select.Item value="10">10</Select.Item>
						<Select.Item value="15">15</Select.Item>
						<Select.Item value="20">20</Select.Item>
					</Select.Content>
				</Select.Root>
				<p aria-live="polite">
					Showing {(displayPage - 1) * pageSize + 1}–{Math.min(
						displayPage * pageSize,
						sortedLength
					)}
					of {sortedLength}
					{#if sortedLength !== reportsLength}(filtered from {reportsLength}){/if}
				</p>
			</div>

			<div class="flex items-center gap-2">
				<Button
					type="button"
					variant="outline"
					size="icon"
					class="size-8 rounded-md"
					disabled={displayPage <= 1}
					onclick={() => onGoToPage(displayPage - 1)}
					aria-label="Previous page"
				>
					<ChevronLeft class="size-4" />
				</Button>
				<span class="text-xs font-medium">Page {displayPage} of {totalPages}</span>
				<Button
					type="button"
					variant="outline"
					size="icon"
					class="size-8 rounded-md"
					disabled={displayPage >= totalPages}
					onclick={() => onGoToPage(displayPage + 1)}
					aria-label="Next page"
				>
					<ChevronRight class="size-4" />
				</Button>
			</div>
		</div>
	{/if}
</div>
