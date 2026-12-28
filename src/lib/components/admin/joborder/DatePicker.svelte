<!-- src/lib/components/admin/joborder/DatePicker.svelte -->
<script lang="ts">
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import { Calendar } from '#lib/components/ui/calendar/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		CalendarDate,
		getLocalTimeZone,
		parseDate,
		today,
		type DateValue
	} from '@internationalized/date';
	import { CalendarIcon } from '@lucide/svelte';

	let {
		value = $bindable(''),
		name,
		id,
		clearable = false,
		placeholderText = 'Pick a date'
	}: {
		value?: string;
		name: string;
		id: string;
		clearable?: boolean;
		placeholderText?: string;
	} = $props();

	let open = $state(false);

	// The form and database use "YYYY-MM-DD"; the calendar uses CalendarDate
	const selected = $derived(/^\d{4}-\d{2}-\d{2}$/.test(value) ? parseDate(value) : undefined);

	// picked is the highlighted day; placeholder is only the month on screen
	let picked = $state<DateValue | undefined>(undefined);
	let placeholder = $state<DateValue>(today(getLocalTimeZone()));

	function syncCalendar(isOpen: boolean) {
		if (!isOpen) return;
		picked = selected;
		placeholder = selected ?? today(getLocalTimeZone());
	}
	const label = $derived(
		selected
			? new Date(value + 'T00:00:00').toLocaleDateString('en-US', {
					month: 'short',
					day: 'numeric',
					year: 'numeric'
				})
			: placeholderText
	);
</script>

<input type="hidden" {name} {value} />

<Popover.Root bind:open onOpenChange={syncCalendar}>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				{id}
				type="button"
				variant="outline"
				class="h-8 w-full justify-start gap-2 rounded-md font-normal {selected
					? ''
					: 'text-muted-foreground'}"
			>
				<CalendarIcon class="size-3.5" />
				{label}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-auto rounded-md p-0" align="start">
		<Calendar
			type="single"
			captionLayout="dropdown"
			minValue={new CalendarDate(2020, 1, 1)}
			maxValue={new CalendarDate(new Date().getFullYear() + 5, 12, 31)}
			bind:value={picked}
			bind:placeholder
			onValueChange={(v: DateValue | undefined) => {
				value = v?.toString() ?? '';
				open = false;
			}}
		/>
		{#if clearable && value}
			<div class="border-t p-1">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					class="w-full rounded-md"
					onclick={() => ((value = ''), (open = false))}
				>
					Clear date
				</Button>
			</div>
		{/if}
	</Popover.Content>
</Popover.Root>
