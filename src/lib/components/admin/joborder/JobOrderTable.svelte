<!-- src/lib/components/admin/joborder/JobOrderTable.svelte -->
<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';
	import { page as appPage } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { enhance } from '$app/forms';
	import { toast } from 'svelte-sonner';
	import { Pencil, Trash2 } from '@lucide/svelte';
	import DatePicker from './DatePicker.svelte';
	import StatusBadge from './StatusBadge.svelte';
	import type { FarmTask, FarmTaskRemark } from '#lib/server/db/joborder.schema.ts';

	let {
		tasks = [],
		onEdit,
		onDelete
	}: {
		tasks: (FarmTask & { history: FarmTaskRemark[] })[];
		onEdit: (task: FarmTask) => void;
		onDelete: (task: FarmTask) => void;
	} = $props();

	const pageSizes = [25, 50, 100, 200, 500, 1000];
	let pageSize = $state('25');
	const perPage = $derived(Number(pageSize));
	let currentPage = $state(1);

	// Back to page 1 when the filters in the URL change
	const query = $derived(appPage.url.search);
	$effect.pre(() => {
		query;
		currentPage = 1;
	});

	// Stay in range, e.g. after deleting the only row on the last page
	const lastPage = $derived(Math.max(1, Math.ceil(tasks.length / perPage)));
	$effect.pre(() => {
		if (currentPage > lastPage) currentPage = lastPage;
	});

	const start = $derived((currentPage - 1) * perPage);
	const rows = $derived(tasks.slice(start, start + perPage));

	const fmtDate = (d: string | null) =>
		d
			? new Date(d + 'T00:00:00').toLocaleDateString('en-US', {
					month: 'short',
					day: 'numeric',
					year: 'numeric'
				})
			: '';

	function formatDay(d: string | Date) {
		const date = typeof d === 'string' ? new Date(d) : d;
		return date.toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	function formatTime(d: string | Date) {
		const date = typeof d === 'string' ? new Date(d) : d;
		return date.toLocaleTimeString(undefined, {
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	/** Up to two initials for the avatar circle */
	function initials(name: string | null | undefined) {
		const n = (name ?? '').trim();
		if (!n) return '?';
		const parts = n.split(/\s+/).filter(Boolean);
		const first = parts[0]?.[0] ?? '';
		const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
		return (first + second).toUpperCase() || '?';
	}

	/** Deterministic avatar color per user, so the same person keeps the same color */
	function avatarColor(seed: string | null | undefined) {
		const s = (seed ?? '').trim().toLowerCase();
		if (!s) return 'bg-gray-100 text-gray-700 ring-gray-200';
		let hash = 0;
		for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
		const palette = [
			'bg-blue-50 text-blue-700 ring-blue-200',
			'bg-emerald-50 text-emerald-700 ring-emerald-200',
			'bg-purple-50 text-purple-700 ring-purple-200',
			'bg-amber-50 text-amber-700 ring-amber-200',
			'bg-pink-50 text-pink-700 ring-pink-200',
			'bg-teal-50 text-teal-700 ring-teal-200',
			'bg-indigo-50 text-indigo-700 ring-indigo-200'
		];
		return palette[hash % palette.length];
	}

	// Keep only the id, so the dialog shows fresh data after a reload
	let viewingId = $state<string | null>(null);
	const viewing = $derived(tasks.find((t) => t.id === viewingId));
	let draft = $state('');
	let newStatus = $state('Pending');
	let sending = $state(false);
	let newStart = $state('');
	let newEnd = $state('');
	let newMnl = $state('');
	let newActualStart = $state('');
	let newActualEnd = $state('');

	const changed = $derived(
		!!viewing &&
			(!!draft.trim() ||
				newStatus !== viewing.status ||
				newStart !== (viewing.startTime ?? '') ||
				newEnd !== (viewing.endTime ?? '') ||
				newActualStart !== (viewing.actlstartTime ?? '') ||
				newActualEnd !== (viewing.actlendTime ?? '') ||
				newMnl !== (viewing.mnlJoNo ?? ''))
	);

	function openView(id: string) {
		viewingId = id;
		draft = '';
		const task = tasks.find((t) => t.id === id);
		newStatus = task?.status ?? 'Pending';
		newStart = task?.startTime ?? '';
		newEnd = task?.endTime ?? '';
		newActualStart = task?.actlstartTime ?? '';
		newActualEnd = task?.actlendTime ?? '';
		newMnl = task?.mnlJoNo ?? '';
	}

	// The remarks sent with the proposal, followed by every admin remark
	const chat = $derived.by(() => {
		if (!viewing) return [];
		const original = (viewing.payload as { remarks?: string } | null)?.remarks;
		const first = original
			? [
					{
						id: 'original',
						authorName: viewing.senderName || 'Requester',
						message: original,
						createdAt: viewing.createdAt,
						mine: false
					}
				]
			: [];
		return [...first, ...viewing.history.map((h) => ({ ...h, mine: true }))];
	});

	// Keep the newest message in view
	function scrollDown(node: HTMLElement) {
		node.scrollTop = node.scrollHeight;
	}

	// Clicks on the status and action controls should not open the dialog
	function viewRow(e: MouseEvent, id: string) {
		if ((e.target as HTMLElement).closest('button, form, a')) return;
		openView(id);
	}
</script>

{#if tasks.length === 0}
	<div class="rounded-md border bg-card py-10 text-center">
		<p class="text-sm font-medium">No job orders found</p>
		<p class="text-xs text-muted-foreground">Clear the filters or add a new job order.</p>
	</div>
{:else}
	<div class="overflow-x-auto rounded-md border bg-card">
		<Table.Root class="min-w-max text-xs">
			<Table.Header>
				<Table.Row class="bg-muted/50">
					<Table.Head class="h-8">Date</Table.Head>
					<Table.Head class="h-8">JO#</Table.Head>
					<Table.Head class="h-8">MNL JO#</Table.Head>
					<Table.Head class="h-8">Farm</Table.Head>
					<Table.Head class="h-8">Task</Table.Head>
					<Table.Head class="h-8">Description</Table.Head>
					<Table.Head class="h-8">Remarks</Table.Head>
					<Table.Head class="h-8">Requested by</Table.Head>
					<Table.Head class="h-8">Proposed date</Table.Head>
					<Table.Head class="h-8">Start</Table.Head>
					<Table.Head class="h-8">End</Table.Head>
					<Table.Head class="h-8">Status</Table.Head>
					<Table.Head class="h-8 w-20"><span class="sr-only">Actions</span></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each rows as task (task.id)}
					<Table.Row class="cursor-pointer even:bg-muted/30" onclick={(e) => viewRow(e, task.id)}>
						<Table.Cell class="py-1.5 whitespace-nowrap">{fmtDate(task.date)}</Table.Cell>
						<Table.Cell class="py-1.5 font-semibold whitespace-nowrap tabular-nums">
							{task.joNo || '—'}
						</Table.Cell>
						<Table.Cell class="py-1.5 whitespace-nowrap tabular-nums">
							{task.mnlJoNo || '—'}
						</Table.Cell>
						<Table.Cell class="py-1.5 whitespace-nowrap">
							<p class="font-semibold text-red-600">{task.farm}</p>
							{#if task.farmCode}
								<p class="text-muted-foreground">{task.farmCode}</p>
							{/if}
						</Table.Cell>
						<Table.Cell class="py-1.5">
							<button
								type="button"
								class="block w-56 cursor-pointer text-left font-medium break-words whitespace-normal hover:underline"
								onclick={() => openView(task.id)}
							>
								{task.task}
							</button>
						</Table.Cell>
						<Table.Cell class="py-1.5">
							<p class="w-72 break-words whitespace-pre-wrap">{task.description || '—'}</p>
						</Table.Cell>
						<Table.Cell class="py-1.5">
							<p class="w-40 truncate" title={task.remarks || task.notes}>
								{task.remarks || task.notes || '—'}
							</p>
						</Table.Cell>
						<Table.Cell class="py-1.5 whitespace-nowrap capitalize">
							{task.senderName || '—'}
						</Table.Cell>
						<Table.Cell class="py-1.5 whitespace-nowrap">
							{task.senderId || task.senderName ? fmtDate(task.date) : '—'}
						</Table.Cell>
						<Table.Cell class="py-1.5 whitespace-nowrap">
							{fmtDate(task.startTime) || '—'}
						</Table.Cell>
						<Table.Cell class="py-1.5 whitespace-nowrap">{fmtDate(task.endTime) || '—'}</Table.Cell>
						<Table.Cell class="py-1.5">
							<form
								method="POST"
								action="?/toggleStatus"
								use:enhance={() =>
									async ({ result, update }) => {
										if (result.type === 'success') {
											toast.success(String(result.data?.message ?? 'Status updated'));
											await update();
										} else if (result.type === 'failure') {
											toast.error(String(result.data?.message ?? 'Failed to update'));
										} else {
											toast.error('Unexpected error');
										}
									}}
							>
								<input type="hidden" name="id" value={task.id} />
								<input type="hidden" name="currentStatus" value={task.status} />
								<button
									type="submit"
									class="cursor-pointer rounded hover:opacity-75 focus-visible:ring-2 focus-visible:ring-red-500"
									title={task.status === 'Complete'
										? 'Click to mark as pending'
										: 'Click to mark as complete'}
								>
									<StatusBadge status={task.status} />
								</button>
							</form>
						</Table.Cell>
						<Table.Cell class="py-1.5">
							<div class="flex justify-end">
								{#if task.senderId || task.senderName}
									<Button
										variant="ghost"
										size="icon"
										class="size-7 rounded-md"
										aria-label="Edit status, MNL JO#, dates and remarks"
										title="Edit status, MNL JO#, dates and remarks"
										onclick={() => openView(task.id)}
									>
										<Pencil class="size-3.5" />
									</Button>
								{:else}
									<Button
										variant="ghost"
										size="icon"
										class="size-7 rounded-md"
										aria-label="Edit"
										title="Edit"
										onclick={() => onEdit(task)}
									>
										<Pencil class="size-3.5" />
									</Button>
									<Button
										variant="ghost"
										size="icon"
										class="size-7 rounded-md text-red-600"
										aria-label="Delete"
										title="Delete"
										onclick={() => onDelete(task)}
									>
										<Trash2 class="size-3.5" />
									</Button>
								{/if}
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>

	<div class="mt-2 flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2 text-xs text-muted-foreground">
			<span>Rows per page</span>
			<Select.Root type="single" bind:value={pageSize} onValueChange={() => (currentPage = 1)}>
				<Select.Trigger size="sm" class="w-20 rounded-md text-xs" aria-label="Rows per page">
					{pageSize}
				</Select.Trigger>
				<Select.Content class="rounded-md">
					{#each pageSizes as size (size)}
						<Select.Item value={String(size)}>{size}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
			<p aria-live="polite">Showing {start + 1}–{start + rows.length} of {tasks.length}</p>
		</div>

		{#if lastPage > 1}
			<Pagination.Root count={tasks.length} {perPage} bind:page={currentPage} class="mx-0 w-auto">
				{#snippet children({ pages, currentPage: active })}
					<Pagination.Content>
						<Pagination.Item>
							<Pagination.Previous class="h-8 rounded-md" />
						</Pagination.Item>
						{#each pages as p (p.key)}
							<Pagination.Item>
								{#if p.type === 'ellipsis'}
									<Pagination.Ellipsis class="size-8" />
								{:else}
									<Pagination.Link page={p} isActive={active === p.value} class="size-8 rounded-md">
										{p.value}
									</Pagination.Link>
								{/if}
							</Pagination.Item>
						{/each}
						<Pagination.Item>
							<Pagination.Next class="h-8 rounded-md" />
						</Pagination.Item>
					</Pagination.Content>
				{/snippet}
			</Pagination.Root>
		{/if}
	</div>
{/if}

<Dialog.Root bind:open={() => !!viewing, (open) => !open && (viewingId = null)}>
	<Dialog.Content
		class="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-md"
	>
		{#if viewing}
			{@const requested = !!(viewing.senderId || viewing.senderName)}

			<!-- Header: gradient strip with farm badge, status, task title -->
			<div
				class="shrink-0 border-b-2 border-red-600 bg-gradient-to-r from-red-50/60 to-white px-5 py-3 pr-12"
			>
				<div class="flex items-center gap-2 text-xs">
					<span class="rounded bg-red-600 px-2 py-0.5 font-semibold text-white">
						{viewing.farm}
					</span>
					<StatusBadge status={viewing.status} />
				</div>
				<Dialog.Title class="mt-1 text-base leading-snug font-semibold break-words">
					{viewing.task}
				</Dialog.Title>
				<Dialog.Description class="mt-0.5 text-xs text-muted-foreground">
					{viewing.joNo ? `JO# ${viewing.joNo}` : 'No JO#'}
					{viewing.senderName ? ` · ${viewing.senderName}` : ''}
				</Dialog.Description>
			</div>

			<!-- Scrollable body -->
			<div class="min-h-0 flex-1 space-y-3 overflow-y-auto bg-stone-50 px-5 py-4">
				<!-- Details -->
				<dl class="grid grid-cols-2 gap-x-3 gap-y-2">
					{#each [[requested ? 'Proposed date' : 'Date', fmtDate(viewing.date)], ['Requested by', viewing.senderName], ['JO#', viewing.joNo], ['Farm code', viewing.farmCode]] as [label, value] (label)}
						<div>
							<dt class="text-xs text-muted-foreground">{label}</dt>
							<dd class="text-sm font-medium break-words">{value || '—'}</dd>
						</div>
					{/each}
				</dl>

				{#if viewing.description}
					<div class="rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-sm">
						<p class="text-xs text-muted-foreground">Description</p>
						<p class="text-sm break-words whitespace-pre-wrap">{viewing.description}</p>
					</div>
				{/if}

				{#if requested}
					<form
						method="POST"
						action="?/followUp"
						class="space-y-3"
						use:enhance={() => {
							sending = true;
							return async ({ result, update }) => {
								if (result.type === 'success') {
									await update({ reset: false });
									draft = '';
									viewingId = null;
									toast.success('Saved');
								} else if (result.type === 'failure') {
									toast.error(String(result.data?.message ?? 'Not saved. Please try again.'));
								} else {
									toast.error('Not saved. Please try again.');
								}
								sending = false;
							};
						}}
					>
						<input type="hidden" name="id" value={viewing.id} />

						<div class="grid grid-cols-2 gap-3">
							<div class="grid gap-1">
								<label for="view-status" class="text-xs font-medium">Status</label>
								<select
									id="view-status"
									name="status"
									bind:value={newStatus}
									class="h-8 w-full rounded-md border bg-white px-2 text-sm focus:border-red-500 focus:outline-none"
								>
									<option value="Pending">Pending</option>
									<option value="Complete">Complete</option>
								</select>
							</div>
							<div class="grid gap-1">
								<label for="view-mnl" class="text-xs font-medium">MNL JO#</label>
								<input
									id="view-mnl"
									name="mnlJoNo"
									inputmode="numeric"
									maxlength="50"
									bind:value={newMnl}
									oninput={(e) => (newMnl = e.currentTarget.value.replace(/\D/g, ''))}
									class="h-8 w-full rounded-md border bg-white px-2 text-sm focus:border-red-500 focus:outline-none"
								/>
							</div>
						</div>

						<div class="grid grid-cols-2 gap-3">
							<div class="grid gap-1">
								<label for="view-start" class="text-xs font-medium">Start date</label>
								<DatePicker id="view-start" name="startTime" bind:value={newStart} clearable />
							</div>
							<div class="grid gap-1">
								<label for="view-end" class="text-xs font-medium">End date</label>
								<DatePicker id="view-end" name="endTime" bind:value={newEnd} clearable />
							</div>

							<div class="grid gap-1">
								<label for="view-actual-start" class="text-xs font-medium">Actual start date</label>
								<DatePicker
									id="view-actual-start"
									name="actlstartTime"
									bind:value={newActualStart}
									clearable
								/>
							</div>
							<div class="grid gap-1">
								<label for="view-actual-end" class="text-xs font-medium">Actual end date</label>
								<DatePicker
									id="view-actual-end"
									name="actlendTime"
									bind:value={newActualEnd}
									clearable
								/>
							</div>
						</div>

						<!-- Remarks history, chat-style (failed-reports look) -->
						<div class="grid gap-2">
							<label for="view-remark" class="text-xs font-medium">Remarks</label>
							{#if chat.length}
								{#key chat.length}
									<ul
										use:scrollDown
										class="max-h-56 space-y-3 overflow-y-auto rounded-xl bg-stone-100 p-2.5"
									>
										{#each chat as m (m.id)}
											{@const who = m.authorName || 'Unknown user'}
											<li class="flex items-start gap-2.5">
												<!-- Avatar -->
												<div
													class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-inset {avatarColor(
														who
													)}"
													aria-hidden="true"
												>
													{initials(who)}
												</div>

												<!-- Bubble column -->
												<div class="min-w-0 flex-1">
													<div class="mb-1 flex items-baseline gap-2">
														<span class="truncate text-[11px] font-semibold text-gray-900">
															{who}
														</span>
														<span class="shrink-0 text-[10px] text-gray-400">
															{formatDay(m.createdAt)} · {formatTime(m.createdAt)}
														</span>
													</div>
													<div
														class="relative max-w-[92%] rounded-2xl rounded-tl-sm border px-3 py-2 text-sm shadow-sm {m.mine
															? 'border-red-200 bg-red-50'
															: 'border-gray-200 bg-white'}"
													>
														<p class="break-words whitespace-pre-wrap">{m.message}</p>
													</div>
												</div>
											</li>
										{/each}
									</ul>
								{/key}
							{:else}
								<div
									class="rounded-xl border border-dashed border-gray-200 bg-stone-100 px-3 py-5 text-center"
								>
									<p class="text-xs font-medium text-gray-700">No remarks yet</p>
									<p class="mt-0.5 text-[11px] text-gray-500">
										Changes to remarks will appear here.
									</p>
								</div>
							{/if}
							<textarea
								id="view-remark"
								name="message"
								bind:value={draft}
								rows="2"
								maxlength="2000"
								placeholder="Add a remark"
								class="w-full rounded-md border bg-white px-2.5 py-1.5 text-sm focus:border-red-500 focus:outline-none"
							></textarea>
						</div>

						<Button
							type="submit"
							disabled={sending || !changed}
							size="sm"
							class="w-full rounded-md bg-red-600 text-white hover:bg-red-700"
						>
							{sending ? 'Saving…' : 'Save'}
						</Button>
					</form>
				{:else}
					<dl class="space-y-2 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
						{#each [['Status', viewing.status], ['Start date', fmtDate(viewing.startTime)], ['End date', fmtDate(viewing.endTime)], ['MNL JO#', viewing.mnlJoNo], ['Remarks', viewing.notes]] as [label, value] (label)}
							{#if value}
								<div>
									<dt class="text-xs text-muted-foreground">{label}</dt>
									<dd class="text-sm break-words whitespace-pre-wrap">{value}</dd>
								</div>
							{/if}
						{/each}
					</dl>
				{/if}
			</div>

			<!-- Footer with Close -->
			<div class="flex shrink-0 items-center justify-between border-t bg-white px-5 py-3">
				<p class="text-[11px] text-gray-400">Most recent last</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="h-9 rounded-full px-5"
					onclick={() => (viewingId = null)}
				>
					Close
				</Button>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
