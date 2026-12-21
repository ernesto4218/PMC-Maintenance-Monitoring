<!-- src/lib/components/failed-reports/FailedReportsTable.svelte -->
<script lang="ts">
	import {
		ArrowDown,
		ArrowUp,
		ArrowUpDown,
		Calendar,
		Camera,
		ChevronLeft,
		ChevronRight,
		ClipboardCheck,
		Eye,
		FileText,
		History,
		Inbox,
		MapPin,
		MessageSquareText,
		Pencil,
		Tag,
		User,
		Warehouse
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
	const th = 'h-9 text-xs font-medium text-gray-500';
	const td = 'px-3 py-1.5 align-top whitespace-normal';

	const actions = $derived([
		{ label: 'View remarks history', icon: History, run: onOpenHistory },
		{ label: 'Edit remarks', icon: Pencil, run: onOpenRemarks },
		{ label: 'View report', icon: Eye, run: onOpenDetail }
	]);
</script>

{#snippet head(label: string, Icon: typeof Tag, key?: SortKey)}
	<Table.Head
		class={th}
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
				<Icon size={13} />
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
			<span class="inline-flex items-center gap-1"><Icon size={13} />{label}</span>
		{/if}
	</Table.Head>
{/snippet}

<div class="border-y border-gray-200 bg-white">
	<Table.Root class="min-w-[1600px]">
		<Table.Header>
			<Table.Row class="hover:bg-transparent">
				{@render head('Category', Tag, 'category')}
				{@render head('Description', FileText)}
				{@render head('Farm', Warehouse)}
				{@render head('Date', Calendar, 'date')}
				{@render head('Audit', ClipboardCheck, 'auditDate')}
				{@render head('Remarks', MessageSquareText)}
				{@render head('Photos', Camera)}
				<Table.Head class="w-24"><span class="sr-only">Actions</span></Table.Head>
			</Table.Row>
		</Table.Header>

		<Table.Body>
			{#each paginated as report (report.id)}
				{@const age = ageInfo(report.date)}
				<Table.Row class="cursor-pointer hover:bg-red-50/40" onclick={() => onOpenDetail(report)}>
					<Table.Cell class="{td} min-w-64">
						<span class="mr-1.5 font-medium text-gray-900">
							{report.category || 'Uncategorized'}
						</span>
						<span
							class="inline-block rounded px-1.5 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset {correctedClass(
								report.corrected
							)}"
						>
							{correctedLabel(report.corrected)}
						</span>
					</Table.Cell>
					<Table.Cell class="{td} min-w-96 text-xs break-words text-gray-700">
						{report.description || '—'}
					</Table.Cell>
					<Table.Cell class="{td} min-w-80">
						<div class="text-gray-900">{farmLabel(farmById, report.farmId)}</div>
						<div class="flex items-start gap-1 text-xs text-gray-500">
							<MapPin size={12} class="mt-0.5 shrink-0" />
							{farmAddress(farmById, report.farmId) || '—'}
						</div>
						{#if report.personnel}
							<div class="flex items-start gap-1 text-xs text-gray-500">
								<User size={12} class="mt-0.5 shrink-0" />
								{report.personnel}
							</div>
						{/if}
					</Table.Cell>
					<Table.Cell class="{td} flex flex-row items-center gap-2">
						<span class="mr-1.5 whitespace-nowrap text-gray-700">{formatDate(report.date)}</span>
						<span
							class="inline-block rounded px-1.5 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset {age.cls}"
						>
							{age.label}
						</span>
					</Table.Cell>
					<Table.Cell class="{td} whitespace-nowrap text-gray-700">
						{formatDate(report.auditDate)}
					</Table.Cell>
					<Table.Cell class="{td} min-w-80 text-xs break-words text-gray-700">
						{report.remarks?.trim() || '—'}
					</Table.Cell>
					<Table.Cell class={td}>
						<div class="flex gap-1">
							{#each [['Before', report.beforePhotoUrl], ['After', report.afterPhotoUrl]] as [label, url] (label)}
								{#if url}
									<figure>
										<img
											src={url}
											alt={label}
											loading="lazy"
											class="size-8 rounded object-cover"
											title={label}
										/>
									</figure>
								{/if}
							{/each}
							{#if !report.beforePhotoUrl && !report.afterPhotoUrl}
								<span class="text-gray-400">—</span>
							{/if}
						</div>
					</Table.Cell>
					<Table.Cell class={td}>
						<div class="flex justify-end">
							{#each actions as a (a.label)}
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="size-7 text-gray-500 hover:bg-red-50 hover:text-red-600"
									aria-label={a.label}
									title={a.label}
									onclick={(e: MouseEvent) => {
										e.stopPropagation();
										a.run(report);
									}}
								>
									<a.icon class="size-4" />
								</Button>
							{/each}
						</div>
					</Table.Cell>
				</Table.Row>
			{:else}
				<Table.Row class="hover:bg-transparent">
					<Table.Cell colspan={8} class="py-10 text-center text-sm text-gray-500">
						<Inbox size={24} class="mx-auto mb-2 text-red-600" />
						No matching reports.
						{#if hasFilters}
							<button
								type="button"
								onclick={onClearFilters}
								class="font-medium text-red-600 hover:underline"
							>
								Clear filters
							</button>
						{/if}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>

	{#if sortedLength > 0}
		<div
			class="flex flex-col gap-3 border-t border-gray-100 bg-stone-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
		>
			<div class="flex flex-wrap items-center gap-4 text-xs text-gray-500">
				<span>
					Showing
					<span class="font-semibold text-gray-700">
						{sortedLength === 0 ? 0 : (displayPage - 1) * pageSize + 1}
					</span>
					–
					<span class="font-semibold text-gray-700">
						{Math.min(displayPage * pageSize, sortedLength)}
					</span>
					of
					<span class="font-semibold text-gray-700">{sortedLength}</span>
					{sortedLength === 1 ? 'report' : 'reports'}
					{#if sortedLength !== reportsLength}
						<span class="text-gray-400">(filtered from {reportsLength})</span>
					{/if}
				</span>

				<div class="flex items-center gap-2">
					<span class="text-gray-400">Rows per page</span>
					<Select.Root type="single" bind:value={pageSizeRaw}>
						<Select.Trigger
							class="h-8 w-[72px] rounded-md border-gray-300 text-xs"
							aria-label="Rows per page"
						>
							{pageSizeRaw}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="10">10</Select.Item>
							<Select.Item value="15">15</Select.Item>
							<Select.Item value="20">20</Select.Item>
						</Select.Content>
					</Select.Root>
				</div>
			</div>

			<div class="flex items-center gap-2">
				<Button
					type="button"
					variant="outline"
					size="icon"
					class="h-8 w-8 rounded-md border-gray-300"
					disabled={displayPage <= 1}
					onclick={() => onGoToPage(displayPage - 1)}
					aria-label="Previous page"
				>
					<ChevronLeft class="h-4 w-4" />
				</Button>
				<span class="min-w-[80px] text-center text-xs font-medium text-gray-700">
					Page {displayPage} of {totalPages}
				</span>
				<Button
					type="button"
					variant="outline"
					size="icon"
					class="h-8 w-8 rounded-md border-gray-300"
					disabled={displayPage >= totalPages}
					onclick={() => onGoToPage(displayPage + 1)}
					aria-label="Next page"
				>
					<ChevronRight class="h-4 w-4" />
				</Button>
			</div>
		</div>
	{/if}
</div>
