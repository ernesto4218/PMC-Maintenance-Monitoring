<!-- src/lib/components/admin/joborder/JobOrderFormModal.svelte -->
<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Textarea } from '#lib/components/ui/textarea/index.ts';
	import DatePicker from './DatePicker.svelte';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import { Loader2 } from '@lucide/svelte';
	import { FARM_OPTIONS } from '#lib/constants/farms.ts';
	import type { FarmTask } from '#lib/server/db/joborder.schema.ts';

	let { open = $bindable(false), jobOrder = null }: { open?: boolean; jobOrder?: FarmTask | null } =
		$props();

	let submitting = $state(false);
	let errors = $state<Record<string, string[] | undefined>>({});
	let date = $state('');
	let farm = $state('');
	let task = $state('');
	let mnlJoNo = $state('');
	let joNo = $state('');
	let startTime = $state('');
	let endTime = $state('');
	let status = $state('Pending');
	let notes = $state('');
	let actlstartTime = $state('');
	let actlendTime = $state('');

	// Reset the fields every time the dialog opens
	$effect(() => {
		if (!open) return;
		untrack(() => {
			errors = {};
			date = jobOrder?.date ?? '';
			farm = jobOrder?.farm ?? '';
			task = jobOrder?.task ?? '';
			mnlJoNo = jobOrder?.mnlJoNo ?? '';
			joNo = jobOrder?.joNo ?? '';
			startTime = jobOrder?.startTime ?? '';
			endTime = jobOrder?.endTime ?? '';
			status = jobOrder?.status ?? 'Pending';
			notes = jobOrder?.notes ?? '';
			actlstartTime = jobOrder?.actlstartTime ?? '';
			actlendTime = jobOrder?.actlendTime ?? '';
		});
	});

	const FIELD_LABELS: Record<string, string> = {
		date: 'Date',
		farm: 'Farm',
		task: 'Task',
		mnlJoNo: 'MNL JO#',
		startTime: 'Start date',
		endTime: 'End date',
		actlstartTime: 'Actual start date',
		actlendTime: 'Actual end date',
		status: 'Status',
		notes: 'Notes'
	};

	function handleSubmit({ cancel }: { cancel: () => void }) {
		errors = {};

		const missing: Record<string, string[]> = {};
		if (!date) missing.date = ['Date is required'];
		if (!farm) missing.farm = ['Farm is required'];
		if (!task.trim()) missing.task = ['Task is required'];

		const missingKeys = Object.keys(missing);
		if (missingKeys.length) {
			errors = missing;
			toast.error(`Please fill in: ${missingKeys.map((k) => FIELD_LABELS[k]).join(', ')}`);
			cancel();
			return;
		}

		submitting = true;
		return async ({ result }: { result: any }) => {
			submitting = false;
			if (result.type === 'success') {
				toast.success(result.data?.message ?? 'Saved');
				open = false;
				await invalidateAll();
			} else if (result.type === 'failure') {
				errors = result.data?.errors ?? {};
				const details = Object.entries(errors)
					.map(([key, msgs]) => `${FIELD_LABELS[key] ?? key}: ${msgs?.[0]}`)
					.join(', ');
				toast.error(details || (result.data?.message ?? 'Not saved. Please try again.'));
			} else {
				toast.error('Something went wrong');
			}
		};
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90vh] overflow-y-auto rounded-lg p-4 sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title class="text-base">{jobOrder ? 'Edit job order' : 'New job order'}</Dialog.Title>
			<Dialog.Description class="text-xs">Fields marked * are required.</Dialog.Description>
		</Dialog.Header>

		<form
			method="POST"
			action={jobOrder ? '?/update' : '?/create'}
			use:enhance={handleSubmit}
			class="space-y-3"
		>
			{#if jobOrder}<input type="hidden" name="id" value={jobOrder.id} />{/if}

			<div class="grid grid-cols-2 gap-3">
				<div class="grid gap-1">
					<Label for="jo-date">Date *</Label>
					<DatePicker id="jo-date" name="date" bind:value={date} />
					{#if errors.date}<p class="text-xs text-red-600">{errors.date[0]}</p>{/if}
				</div>
				<div class="grid gap-1">
					<Label for="jo-farm">Farm *</Label>
					<Select.Root type="single" bind:value={farm} name="farm">
						<Select.Trigger id="jo-farm" size="sm" class="w-full rounded-md">
							{farm || 'Select farm'}
						</Select.Trigger>
						<Select.Content class="rounded-md">
							{#each FARM_OPTIONS as f}<Select.Item value={f}>{f}</Select.Item>{/each}
						</Select.Content>
					</Select.Root>
					{#if errors.farm}<p class="text-xs text-red-600">{errors.farm[0]}</p>{/if}
				</div>
			</div>

			<div class="grid gap-1">
				<Label for="jo-task">Task *</Label>
				<Textarea
					id="jo-task"
					name="task"
					bind:value={task}
					rows={3}
					placeholder="What needs to be done?"
					class="rounded-md"
				/>
				{#if errors.task}<p class="text-xs text-red-600">{errors.task[0]}</p>{/if}
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div class="grid gap-1">
					<Label for="jo-no">JO#</Label>
					<Input
						id="jo-no"
						value={jobOrder ? joNo || '—' : 'Auto-generated'}
						disabled
						class="h-8 rounded-md"
					/>
				</div>
				<div class="grid gap-1">
					<Label for="jo-mnl">MNL JO#</Label>
					<Input
						id="jo-mnl"
						name="mnlJoNo"
						inputmode="numeric"
						bind:value={mnlJoNo}
						oninput={(e) => (mnlJoNo = e.currentTarget.value.replace(/\D/g, ''))}
						class="h-8 rounded-md"
					/>
					{#if errors.mnlJoNo}<p class="text-xs text-red-600">{errors.mnlJoNo[0]}</p>{/if}
				</div>
				<div class="grid gap-1">
					<Label for="jo-start">Start date</Label>
					<DatePicker id="jo-start" name="startTime" bind:value={startTime} clearable />
					{#if errors.startTime}<p class="text-xs text-red-600">{errors.startTime[0]}</p>{/if}
				</div>
				<div class="grid gap-1">
					<Label for="jo-end">End date</Label>
					<DatePicker id="jo-end" name="endTime" bind:value={endTime} clearable />
					{#if errors.endTime}<p class="text-xs text-red-600">{errors.endTime[0]}</p>{/if}
				</div>

				<div class="grid gap-1">
					<Label for="jo-actual-start">Actual start date</Label>
					<DatePicker
						id="jo-actual-start"
						name="actlstartTime"
						bind:value={actlstartTime}
						clearable
					/>
					{#if errors.actlstartTime}<p class="text-xs text-red-600">
							{errors.actlstartTime[0]}
						</p>{/if}
				</div>
				<div class="grid gap-1">
					<Label for="jo-actual-end">Actual end date</Label>
					<DatePicker id="jo-actual-end" name="actlendTime" bind:value={actlendTime} clearable />
					{#if errors.actlendTime}<p class="text-xs text-red-600">{errors.actlendTime[0]}</p>{/if}
				</div>
			</div>

			<div class="grid gap-1">
				<Label for="jo-status">Status</Label>
				<Select.Root type="single" bind:value={status} name="status">
					<Select.Trigger id="jo-status" size="sm" class="w-full rounded-md">
						{status}
					</Select.Trigger>
					<Select.Content class="rounded-md">
						<Select.Item value="In Progress">In Progress</Select.Item>
						<Select.Item value="Pending">Pending</Select.Item>
						<Select.Item value="Complete">Complete</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>

			<div class="grid gap-1">
				<Label for="jo-notes">Notes</Label>
				<Textarea id="jo-notes" name="notes" bind:value={notes} rows={2} class="rounded-md" />
			</div>

			<Dialog.Footer class="gap-2">
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="rounded-md"
					onclick={() => (open = false)}
				>
					Cancel
				</Button>
				<Button
					type="submit"
					size="sm"
					disabled={submitting}
					class="rounded-md bg-red-600 text-white hover:bg-red-700"
				>
					{#if submitting}<Loader2 class="size-3.5 animate-spin" />{/if}
					{jobOrder ? 'Save changes' : 'Create job order'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
