<!-- src/lib/components/admin/joborder/JobOrderFilters.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Search, X } from '@lucide/svelte';
	import { FARM_OPTIONS } from '#lib/constants/farms.ts';
	import DatePicker from './DatePicker.svelte';

	type Filters = {
		search: string;
		status: string;
		farm: string;
		from: string;
		to: string;
		joType: string;
		sort: string;
	};

	let { filters }: { filters: Filters } = $props();

	const defaults: Filters = {
		search: '',
		status: 'All',
		farm: 'All',
		from: '',
		to: '',
		joType: 'All',
		sort: 'newest'
	};

	let f = $state<Filters>({ ...defaults });
	let timer: ReturnType<typeof setTimeout> | undefined;
	let lastSynced = '';

	$effect.pre(() => {
		const incoming = JSON.stringify(filters);
		if (incoming === lastSynced) return;
		lastSynced = incoming;
		f = { ...filters };
	});

	function apply(delay = 0) {
		clearTimeout(timer);
		timer = setTimeout(() => {
			const params = new URLSearchParams();
			for (const key of Object.keys(defaults) as (keyof Filters)[]) {
				if (f[key] && f[key] !== defaults[key]) params.set(key, f[key]);
			}
			goto(`?${params}`, { reset: false, replace: true });
		}, delay);
	}

	function clearAll() {
		f = { ...defaults };
		apply();
	}

	const hasFilters = $derived(
		(Object.keys(defaults) as (keyof Filters)[]).some((k) => f[k] !== defaults[k])
	);

	const selects = $derived([
		{
			key: 'status' as const,
			label: 'Status',
			options: [
				['All', 'All statuses'],
				['Pending', 'Pending'],
				['Complete', 'Complete']
			]
		},
		{
			key: 'farm' as const,
			label: 'Farm',
			options: [['All', 'All farms'], ...FARM_OPTIONS.map((v) => [v, v])]
		},
		{
			key: 'joType' as const,
			label: 'JO type',
			options: [
				['All', 'All JO types'],
				['jo', 'With JO#'],
				['mnl', 'With MNL JO#']
			]
		},
		{
			key: 'sort' as const,
			label: 'Sort',
			options: [
				['newest', 'Newest first'],
				['oldest', 'Oldest first']
			]
		}
	]);
</script>

<div class="flex flex-wrap items-center gap-2">
	<div class="relative min-w-48 flex-1">
		<Search
			class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
		/>
		<Input
			aria-label="Search"
			placeholder="Search task, farm, JO#, notes"
			bind:value={f.search}
			oninput={() => apply(300)}
			class="h-8 rounded-md pl-8 text-sm"
		/>
	</div>

	{#each selects as s (s.key)}
		<Select.Root type="single" bind:value={f[s.key]} onValueChange={() => apply()}>
			<Select.Trigger size="sm" class="w-36 rounded-md" aria-label={s.label}>
				{s.options.find(([value]) => value === f[s.key])?.[1]}
			</Select.Trigger>
			<Select.Content class="rounded-md">
				{#each s.options as [value, text] (value)}
					<Select.Item {value}>{text}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
	{/each}

	<div class="w-36">
		<DatePicker
			id="filter-from"
			name="from"
			placeholderText="From date"
			clearable
			bind:value={
				() => f.from,
				(v) => {
					f.from = v ?? '';
					apply();
				}
			}
		/>
	</div>
	<div class="w-36">
		<DatePicker
			id="filter-to"
			name="to"
			placeholderText="To date"
			clearable
			bind:value={
				() => f.to,
				(v) => {
					f.to = v ?? '';
					apply();
				}
			}
		/>
	</div>

	{#if hasFilters}
		<Button variant="ghost" size="sm" class="rounded-md" onclick={clearAll}>
			<X class="size-3.5" />Clear
		</Button>
	{/if}
</div>
