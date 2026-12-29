<!-- src/lib/components/admin/joborder/JobOrderHeader.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		CircleAlert,
		CircleCheck,
		FileSpreadsheet,
		List,
		LoaderCircle,
		Plus,
		RefreshCw
	} from '@lucide/svelte';
	import { cn } from '#lib/utils.ts';
	import {
		writeFilters,
		type JobOrderFilters as Filters
	} from '#lib/constants/joborder-filters.ts';
	import JobOrderFilters from './JobOrderFilters.svelte';

	let {
		filters,
		requesters = [],
		stats,
		refreshing = false,
		onAdd,
		onRefresh
	}: {
		filters: Filters;
		requesters?: string[];
		stats: { total: number; pending: number; complete: number; inProgress: number };
		refreshing?: boolean;
		onAdd: () => void;
		onRefresh: () => void;
	} = $props();

	const tabs = $derived([
		{ key: 'All', label: 'All', icon: List, value: stats.total },
		{ key: 'Pending', label: 'Pending', icon: CircleAlert, value: stats.pending },
		{ key: 'In Progress', label: 'In Progress', icon: LoaderCircle, value: stats.inProgress },
		{ key: 'Complete', label: 'Complete', icon: CircleCheck, value: stats.complete }
	]);

	// Change only the status and keep the other filters
	function setStatus(status: string) {
		goto(`?${writeFilters({ ...filters, status })}`, { reset: false, replace: true });
	}
</script>

<header class="border-b border-gray-200 bg-white">
	<div class="flex items-start gap-2.5 px-4 pt-3 pb-1">
		<FileSpreadsheet size={18} class="mt-0.5 shrink-0 text-red-600" />
		<div class="min-w-0 flex-1">
			<h1 class="text-base font-semibold text-gray-900">Farm Job Orders</h1>
			<p class="text-xs text-gray-500">Track and manage maintenance tasks across all farms.</p>
		</div>
		<button
			type="button"
			onclick={onRefresh}
			disabled={refreshing}
			aria-label="Refresh"
			title="Refresh"
			class="inline-flex size-8 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:text-gray-900"
		>
			<RefreshCw size={14} class={refreshing ? 'animate-spin' : ''} />
		</button>
		<button
			type="button"
			onclick={onAdd}
			class="inline-flex h-8 items-center gap-1 rounded-md bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700"
		>
			<Plus size={14} />
			New job order
		</button>
	</div>

	<div class="flex gap-4 overflow-x-auto border-b border-gray-100 px-4">
		{#each tabs as tab (tab.key)}
			<button
				type="button"
				onclick={() => setStatus(tab.key)}
				aria-pressed={filters.status === tab.key}
				class={cn(
					'flex shrink-0 items-center gap-1.5 border-b-2 py-2 text-sm transition-colors',
					filters.status === tab.key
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

	<div class="px-4 py-2">
		<JobOrderFilters {filters} {requesters} />
	</div>
</header>
