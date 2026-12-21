<!-- src/lib/components/failed-reports/FailedReportsHeader.svelte -->
<script lang="ts">
	import {
		CircleAlert,
		CircleCheck,
		CircleDashed,
		List,
		Search,
		Tag,
		TriangleAlert,
		X
	} from '@lucide/svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import { cn } from '#lib/utils.ts';
	import { farmLabel } from './helpers.js';
	import type { FarmById, StatusFilter } from './helpers.js';

	let {
		reports,
		farms,
		statusFilter = $bindable('all'),
		farmFilter = $bindable('all'),
		categoryFilter = $bindable('all'),
		searchQuery = $bindable('')
	}: {
		reports: any[];
		farms: any[];
		statusFilter?: StatusFilter;
		farmFilter?: string;
		categoryFilter?: string;
		searchQuery?: string;
	} = $props();

	const farmById = $derived<FarmById>(Object.fromEntries(farms.map((f: any) => [f.id, f])));

	const uniqueCategories = $derived(
		[
			...new Set(
				reports
					.map((r: any) => r.category)
					.filter((c: any): c is string => typeof c === 'string' && c.trim() !== '')
			)
		].sort()
	);

	const count = (v: string) => reports.filter((r: any) => r.corrected === v).length;

	const tabs = $derived([
		{ key: 'all' as StatusFilter, label: 'All', icon: List, value: reports.length },
		{ key: 'no' as StatusFilter, label: 'Open', icon: CircleAlert, value: count('no') },
		{
			key: 'partial' as StatusFilter,
			label: 'Partial',
			icon: CircleDashed,
			value: count('partial')
		},
		{ key: 'yes' as StatusFilter, label: 'Corrected', icon: CircleCheck, value: count('yes') }
	]);

	const hasFilters = $derived(
		statusFilter !== 'all' ||
			farmFilter !== 'all' ||
			categoryFilter !== 'all' ||
			searchQuery.trim() !== ''
	);

	function clearFilters() {
		statusFilter = 'all';
		farmFilter = 'all';
		categoryFilter = 'all';
		searchQuery = '';
	}
</script>

<header class="border-b border-gray-200 bg-white">
	<div class="flex items-start gap-2.5 px-4 pt-3 pb-1">
		<TriangleAlert size={18} class="mt-0.5 shrink-0 text-red-600" />
		<div class="min-w-0">
			<h1 class="text-base font-semibold text-gray-900">Failed Reports</h1>
			<p class="text-xs text-gray-500">
				Review reported failures and track which ones have been corrected.
			</p>
		</div>
	</div>

	{#if reports.length > 0}
		<div class="flex gap-4 overflow-x-auto border-b border-gray-100 px-4">
			{#each tabs as tab (tab.key)}
				<button
					type="button"
					onclick={() => (statusFilter = tab.key)}
					aria-pressed={statusFilter === tab.key}
					class={cn(
						'flex shrink-0 items-center gap-1.5 border-b-2 py-2 text-sm transition-colors',
						statusFilter === tab.key
							? 'border-red-600 font-medium text-red-600'
							: 'border-transparent text-gray-500 hover:text-gray-900'
					)}
				>
					<tab.icon size={14} />
					{tab.label}
					<span class="text-xs tabular-nums opacity-70">{tab.value}</span>
				</button>
			{/each}
		</div>

		<div class="flex flex-wrap items-center gap-2 px-4 py-2">
			<div class="relative min-w-48 flex-1">
				<Search
					size={14}
					class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-gray-400"
				/>
				<input
					type="search"
					bind:value={searchQuery}
					placeholder="Search reports"
					aria-label="Search reports"
					class="h-8 w-full rounded-md border border-gray-200 pr-2 pl-8 text-sm focus:border-red-500 focus:outline-none"
				/>
			</div>

			<Select.Root type="single" bind:value={farmFilter}>
				<Select.Trigger size="sm" class="w-36 text-xs">
					<span class="truncate">
						{farmFilter === 'all' ? 'All farms' : farmLabel(farmById, farmFilter)}
					</span>
				</Select.Trigger>
				<Select.Content class="max-w-[calc(100vw-2rem)]">
					<Select.Item value="all" label="All farms">All farms</Select.Item>
					{#each farms as f (f.id)}
						<Select.Item value={f.id} label={f.code ? `${f.name} (${f.code})` : f.name}>
							{f.code ? `${f.name} (${f.code})` : f.name}
						</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>

			{#if hasFilters}
				<button
					type="button"
					onclick={clearFilters}
					class="inline-flex h-8 items-center gap-1 px-1 text-xs font-medium text-red-600 hover:underline"
				>
					<X size={12} />
					Clear
				</button>
			{/if}
		</div>

		{#if uniqueCategories.length > 0}
			<div
				class="flex flex-wrap items-center gap-1.5 px-4 pb-2"
				role="group"
				aria-label="Filter by category"
			>
				<span class="mr-1 inline-flex items-center gap-1 text-xs text-gray-500">
					<Tag size={13} />
					Category
				</span>
				{#each ['all', ...uniqueCategories] as c (c)}
					<button
						type="button"
						onclick={() => (categoryFilter = c)}
						aria-pressed={categoryFilter === c}
						class={cn(
							'rounded-full border px-2.5 py-0.5 text-xs',
							categoryFilter === c
								? 'border-red-600 bg-red-600 text-white'
								: 'border-gray-200 text-gray-600 hover:border-red-300 hover:text-red-600'
						)}
					>
						{c === 'all' ? 'All' : c}
						<span class="tabular-nums opacity-70">
							{c === 'all' ? reports.length : reports.filter((r: any) => r.category === c).length}
						</span>
					</button>
				{/each}
			</div>
		{/if}
	{/if}
</header>
