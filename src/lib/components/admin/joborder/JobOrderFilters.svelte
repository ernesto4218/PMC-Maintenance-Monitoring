<!-- src/lib/components/admin/joborder/JobOrderFilters.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { RangeCalendar } from '#lib/components/ui/range-calendar/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { endOfMonth, parseDate, startOfMonth, startOfWeek, today } from '@internationalized/date';
	import type { DateRange } from 'bits-ui';
	import { CalendarDays, ListFilter, Search, X } from '@lucide/svelte';
	import { FARM_OPTIONS } from '#lib/constants/farms.ts';
	import {
		DATE_FILTERS,
		defaultFilters,
		writeFilters,
		type JobOrderFilters
	} from '#lib/constants/joborder-filters.ts';

	let { filters, requesters = [] }: { filters: JobOrderFilters; requesters?: string[] } = $props();

	let f = $state(defaultFilters());
	let dateOpen = $state(false);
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
			goto(`?${writeFilters(f)}`, { reset: false, replace: true });
		}, delay);
	}

	// Date
	let dateKey = $state<string>('from');
	const field = $derived(DATE_FILTERS.find((d) => d.from === dateKey) ?? DATE_FILTERS[0]);
	const activeDates = $derived(DATE_FILTERS.filter((d) => f[d.from] || f[d.to]));
	let range = $derived<DateRange>({
		start: f[field.from] ? parseDate(f[field.from]) : undefined,
		end: f[field.to] ? parseDate(f[field.to]) : undefined
	});

	const fmt = (d: string) =>
		d
			? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
			: '…';

	const dateText = $derived.by(() => {
		if (!activeDates.length) return 'Date';
		if (activeDates.length > 1) return `${activeDates.length} date filters`;
		const d = activeDates[0];
		return `${d.label}: ${fmt(f[d.from])} – ${fmt(f[d.to])}`;
	});

	function setRange(from: string, to: string) {
		f[field.from] = from;
		f[field.to] = to;
		apply();
	}

	function preset(name: 'today' | 'week' | 'month') {
		const now = today('Asia/Manila');
		let start = now;
		let end = now;
		if (name === 'week') {
			start = startOfWeek(now, 'en-US');
			end = start.add({ days: 6 });
		} else if (name === 'month') {
			start = startOfMonth(now);
			end = endOfMonth(now);
		}
		setRange(start.toString(), end.toString());
		dateOpen = false;
	}

	// Extra filters: one tap turns a choice on, tapping it again turns it off
	const groups = [
		{
			key: 'progress' as const,
			label: 'Progress',
			options: [
				['notStarted', 'Not started'],
				['ongoing', 'Ongoing'],
				['finished', 'Finished'],
				['overdue', 'Overdue'],
				['startedLate', 'Started late'],
				['finishedLate', 'Finished late'],
				['onTime', 'On time']
			]
		},
		{
			key: 'source' as const,
			label: 'Source',
			options: [
				['requested', 'Requested'],
				['manual', 'Added by admin']
			]
		},
		{
			key: 'joType' as const,
			label: 'JO number',
			options: [
				['jo', 'With JO#'],
				['mnl', 'With MNL JO#'],
				['noMnl', 'No MNL JO#']
			]
		},
		{
			key: 'remarks' as const,
			label: 'Remarks',
			options: [
				['with', 'With'],
				['without', 'Without']
			]
		}
	];

	const moreCount = $derived(
		groups.filter((g) => f[g.key] !== 'All').length + (f.requester.length ? 1 : 0)
	);

	const sorts = [
		['newest', 'Newest first'],
		['oldest', 'Oldest first'],
		['joDesc', 'JO# high to low'],
		['joAsc', 'JO# low to high'],
		['farm', 'Farm A–Z'],
		['start', 'Latest start date']
	];

	const hasFilters = $derived(!!f.farm.length || !!activeDates.length || !!moreCount || !!f.search);

	// Keeps the status tab and sort order
	function clearAll() {
		f = { ...defaultFilters(), status: f.status, sort: f.sort };
		apply();
	}

	const pill = (active: boolean) =>
		active
			? 'rounded-full border border-red-600 bg-red-50 px-2.5 py-1 text-xs text-red-700'
			: 'rounded-full border border-gray-200 px-2.5 py-1 text-xs text-gray-600 hover:bg-gray-50';
</script>

<div class="flex flex-wrap items-center gap-2">
	<div class="relative min-w-48 flex-1">
		<Search
			class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
		/>
		<Input
			aria-label="Search"
			placeholder="Search job orders"
			bind:value={f.search}
			oninput={() => apply(300)}
			class="h-8 rounded-md pl-8 text-sm"
		/>
	</div>

	<Select.Root type="multiple" bind:value={f.farm} onValueChange={() => apply()}>
		<Select.Trigger size="sm" class="w-32 rounded-md text-xs" aria-label="Farm">
			{f.farm.length === 0
				? 'All farms'
				: f.farm.length === 1
					? f.farm[0]
					: `${f.farm.length} farms`}
		</Select.Trigger>
		<Select.Content class="rounded-md">
			{#each FARM_OPTIONS as farm (farm)}
				<Select.Item value={farm}>{farm}</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>

	<Popover.Root bind:open={dateOpen}>
		<Popover.Trigger>
			{#snippet child({ props })}
				<Button {...props} variant="outline" size="sm" class="rounded-md text-xs font-normal">
					<CalendarDays class="size-3.5" />{dateText}
				</Button>
			{/snippet}
		</Popover.Trigger>
		<Popover.Content class="w-72 space-y-2 p-3" align="end">
			<div class="flex flex-wrap gap-1">
				{#each DATE_FILTERS as d (d.from)}
					<button type="button" class={pill(dateKey === d.from)} onclick={() => (dateKey = d.from)}>
						{d.label}
					</button>
				{/each}
			</div>
			<div class="grid grid-cols-3 gap-1">
				<Button variant="secondary" size="sm" onclick={() => preset('today')}>Today</Button>
				<Button variant="secondary" size="sm" onclick={() => preset('week')}>This week</Button>
				<Button variant="secondary" size="sm" onclick={() => preset('month')}>This month</Button>
			</div>
			<RangeCalendar
				class="mx-auto p-0"
				bind:value={range}
				onValueChange={(v) => {
					if (v.start && v.end) setRange(v.start.toString(), v.end.toString());
				}}
			/>
			{#if range.start && !range.end}
				<Button
					variant="outline"
					size="sm"
					class="w-full"
					onclick={() => setRange(range.start!.toString(), range.start!.toString())}
				>
					This day only
				</Button>
			{:else if range.start || range.end}
				<Button variant="ghost" size="sm" class="w-full" onclick={() => setRange('', '')}>
					Clear {field.label.toLowerCase()}
				</Button>
			{/if}
		</Popover.Content>
	</Popover.Root>

	<Popover.Root>
		<Popover.Trigger>
			{#snippet child({ props })}
				<Button {...props} variant="outline" size="sm" class="rounded-md text-xs font-normal">
					<ListFilter class="size-3.5" />More{moreCount ? ` (${moreCount})` : ''}
				</Button>
			{/snippet}
		</Popover.Trigger>
		<Popover.Content class="max-h-[70dvh] w-72 space-y-3 overflow-y-auto p-3" align="end">
			{#each groups as g (g.key)}
				<div class="space-y-1">
					<p class="text-xs font-medium">{g.label}</p>
					<div class="flex flex-wrap gap-1">
						{#each g.options as [value, text] (value)}
							<button
								type="button"
								aria-pressed={f[g.key] === value}
								class={pill(f[g.key] === value)}
								onclick={() => {
									f[g.key] = f[g.key] === value ? 'All' : value;
									apply();
								}}
							>
								{text}
							</button>
						{/each}
					</div>
				</div>
			{/each}

			{#if requesters.length}
				<div class="space-y-1">
					<p class="text-xs font-medium">Requested by</p>
					<Select.Root type="multiple" bind:value={f.requester} onValueChange={() => apply()}>
						<Select.Trigger size="sm" class="w-full rounded-md text-xs" aria-label="Requested by">
							{f.requester.length ? `${f.requester.length} selected` : 'Anyone'}
						</Select.Trigger>
						<Select.Content class="rounded-md">
							{#each requesters as name (name)}
								<Select.Item value={name}>{name}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
			{/if}
		</Popover.Content>
	</Popover.Root>

	<Select.Root type="single" bind:value={f.sort} onValueChange={() => apply()}>
		<Select.Trigger size="sm" class="w-32 rounded-md text-xs" aria-label="Sort">
			{sorts.find(([v]) => v === f.sort)?.[1]}
		</Select.Trigger>
		<Select.Content class="rounded-md">
			{#each sorts as [value, text] (value)}
				<Select.Item {value}>{text}</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>

	{#if hasFilters}
		<Button variant="ghost" size="sm" class="rounded-md text-xs text-red-600" onclick={clearAll}>
			<X class="size-3.5" />Clear
		</Button>
	{/if}
</div>
