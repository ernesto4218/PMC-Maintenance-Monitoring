<!-- src/lib/components/admin/joborder/JobOrderHeader.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		CircleAlert,
		CircleCheck,
		FileSpreadsheet,
		List,
		Plus,
		RefreshCw,
		Search,
		X
	} from '@lucide/svelte';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { cn } from '#lib/utils.ts';
	import { FARM_OPTIONS } from '#lib/constants/farms.ts';

	let {
		filters,
		stats,
		refreshing = false,
		onAdd,
		onRefresh
	}: {
		filters: { search: string; status: string; farm: string; date: string };
		stats: { total: number; pending: number; complete: number };
		refreshing?: boolean;
		onAdd: () => void;
		onRefresh: () => void;
	} = $props();

	let search = $state('');
	let status = $state('All');
	let farm = $state('All');
	let date = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	let lastSynced = '';

	$effect.pre(() => {
		const incoming = JSON.stringify(filters);
		if (incoming === lastSynced) return;
		lastSynced = incoming;
		({ search, status, farm, date } = filters);
	});

	const tabs = $derived([
		{ key: 'All', label: 'All', icon: List, value: stats.total },
		{ key: 'Pending', label: 'Pending', icon: CircleAlert, value: stats.pending },
		{ key: 'Complete', label: 'Complete', icon: CircleCheck, value: stats.complete }
	]);

	const hasFilters = $derived(!!search.trim() || status !== 'All' || farm !== 'All' || !!date);

	function apply(delay = 0) {
		clearTimeout(timer);
		timer = setTimeout(() => {
			const params = new URLSearchParams();
			if (search) params.set('search', search);
			if (status !== 'All') params.set('status', status);
			if (farm !== 'All') params.set('farm', farm);
			if (date) params.set('date', date);
			goto(`?${params}`, { reset: false, replace: true });
		}, delay);
	}

	function setStatus(value: string) {
		status = value;
		apply();
	}

	function clearFilters() {
		search = date = '';
		status = farm = 'All';
		apply();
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
				aria-pressed={status === tab.key}
				class={cn(
					'flex shrink-0 items-center gap-1.5 border-b-2 py-2 text-sm transition-colors',
					status === tab.key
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
				bind:value={search}
				oninput={() => apply(300)}
				placeholder="Search job orders"
				aria-label="Search job orders"
				class="h-8 w-full rounded-md border border-gray-200 pr-2 pl-8 text-sm focus:border-red-500 focus:outline-none"
			/>
		</div>

		<Select.Root type="single" bind:value={farm} onValueChange={() => apply()}>
			<Select.Trigger size="sm" class="w-36 rounded-md text-xs" aria-label="Farm">
				<span class="truncate">{farm === 'All' ? 'All farms' : farm}</span>
			</Select.Trigger>
			<Select.Content class="max-w-[calc(100vw-2rem)]">
				<Select.Item value="All" label="All farms">All farms</Select.Item>
				{#each FARM_OPTIONS as f (f)}
					<Select.Item value={f} label={f}>{f}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>

		<input
			type="date"
			bind:value={date}
			onchange={() => apply()}
			aria-label="Date"
			class="h-8 w-36 rounded-md border border-gray-200 px-2 text-xs focus:border-red-500 focus:outline-none"
		/>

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
</header>
