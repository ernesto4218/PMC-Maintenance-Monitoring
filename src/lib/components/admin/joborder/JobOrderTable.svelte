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

	const query = $derived(appPage.url.search);
	$effect.pre(() => {
		query;
		currentPage = 1;
	});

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

	function initials(name: string | null | undefined) {
		const n = (name ?? '').trim();
		if (!n) return '?';
		const parts = n.split(/\s+/).filter(Boolean);
		const first = parts[0]?.[0] ?? '';
		const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
		return (first + second).toUpperCase() || '?';
	}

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

	// FIX: read the original request remark from `remarks`/`notes` (the fields
	// that actually get populated) and only fall back to `payload.remarks`.
	const chat = $derived.by(() => {
		if (!viewing) return [];
		const original =
			viewing.remarks ||
			viewing.notes ||
			(viewing.payload as { remarks?: string } | null)?.remarks ||
			'';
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

	function scrollDown(node: HTMLElement) {
		node.scrollTop = node.scrollHeight;
	}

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
					<Table.Head class="h-8">Actual start</Table.Head>
					<Table.Head class="h-8">Actual end</Table.Head>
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
						<Table.Cell class="py-1.5 align-top">
							<p class="w-64 break-words whitespace-pre-wrap">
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
						<Table.Cell class="py-1.5 whitespace-nowrap">
							{fmtDate(task.actlstartTime) || '—'}
						</Table.Cell>
						<Table.Cell class="py-1.5 whitespace-nowrap">
							{fmtDate(task.actlendTime) || '—'}
						</Table.Cell>
						<Table.Cell class="py-1.5">
							<StatusBadge status={task.status} />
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
		class="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg"
	>
		{#if viewing}
			{@const requested = !!(viewing.senderId || viewing.senderName)}

			<!-- Header -->
			<div class="shrink-0 border-b bg-white px-5 py-4 pr-12">
				<div class="flex flex-wrap items-center gap-1.5">
					<span class="rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
						{viewing.farm}{#if viewing.farmCode}<span class="font-normal opacity-80">
								· {viewing.farmCode}
							</span>{/if}
					</span>
					<StatusBadge status={viewing.status} />
				</div>
				<Dialog.Title class="mt-2 text-base leading-snug font-semibold break-words">
					{viewing.task}
				</Dialog.Title>
				<Dialog.Description
					class="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground"
				>
					<span>{fmtDate(viewing.date) || 'No date'}</span>
					{#if viewing.joNo}<span>· JO# {viewing.joNo}</span>{/if}
					{#if viewing.senderName}<span>· {viewing.senderName}</span>{/if}
				</Dialog.Description>
			</div>

			<!-- Body -->
			<div class="min-h-0 flex-1 space-y-3 overflow-y-auto bg-stone-50 px-5 py-4">
				<dl class="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border bg-white p-3.5">
					<div>
						<dt class="text-[11px] text-muted-foreground">Requested by</dt>
						<dd class="text-sm font-medium break-words">{viewing.senderName || '—'}</dd>
					</div>
					<div>
						<dt class="text-[11px] text-muted-foreground">JO#</dt>
						<dd class="text-sm font-medium break-words tabular-nums">{viewing.joNo || '—'}</dd>
					</div>
					<div>
						<dt class="text-[11px] text-muted-foreground">MNL JO#</dt>
						<dd class="text-sm font-medium break-words tabular-nums">{viewing.mnlJoNo || '—'}</dd>
					</div>
					<div>
						<dt class="text-[11px] text-muted-foreground">Farm code</dt>
						<dd class="text-sm font-medium break-words">{viewing.farmCode || '—'}</dd>
					</div>
				</dl>

				<div class="rounded-xl border bg-white px-3.5 py-3">
					<p class="text-[11px] text-muted-foreground">Description</p>
					<p class="mt-0.5 text-sm break-words whitespace-pre-wrap">
						{viewing.description || '—'}
					</p>
				</div>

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

						<div class="rounded-xl border bg-white p-3.5">
							<div class="grid grid-cols-2 gap-3">
								<div class="grid gap-1">
									<label for="view-status" class="text-xs font-medium">Status</label>
									<select
										id="view-status"
										name="status"
										bind:value={newStatus}
										class="h-8 w-full rounded-md border bg-white px-2 text-sm focus:border-red-500 focus:outline-none"
									>
										<option value="In Progress">In Progress</option>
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
						</div>

						<div class="rounded-xl border bg-white p-3.5">
							<p class="mb-2 text-[11px] font-medium text-muted-foreground">Proposed dates</p>
							<div class="grid grid-cols-2 gap-3">
								<div class="grid gap-1">
									<label for="view-start" class="text-xs font-medium">Start</label>
									<DatePicker id="view-start" name="startTime" bind:value={newStart} clearable />
								</div>
								<div class="grid gap-1">
									<label for="view-end" class="text-xs font-medium">End</label>
									<DatePicker id="view-end" name="endTime" bind:value={newEnd} clearable />
								</div>
							</div>
						</div>

						<div class="rounded-xl border bg-white p-3.5">
							<p class="mb-2 text-[11px] font-medium text-muted-foreground">Actual dates</p>
							<div class="grid grid-cols-2 gap-3">
								<div class="grid gap-1">
									<label for="view-actual-start" class="text-xs font-medium">Start</label>
									<DatePicker
										id="view-actual-start"
										name="actlstartTime"
										bind:value={newActualStart}
										clearable
									/>
								</div>
								<div class="grid gap-1">
									<label for="view-actual-end" class="text-xs font-medium">End</label>
									<DatePicker
										id="view-actual-end"
										name="actlendTime"
										bind:value={newActualEnd}
										clearable
									/>
								</div>
							</div>
						</div>

						<div class="rounded-xl border bg-white p-3.5">
							<div class="mb-2 flex items-center justify-between">
								<label for="view-remark" class="text-[11px] font-medium text-muted-foreground">
									Remarks
								</label>
								{#if chat.length}
									<span class="text-[10px] text-muted-foreground">
										{chat.length} message{chat.length === 1 ? '' : 's'}
									</span>
								{/if}
							</div>
							{#if chat.length}
								{#key chat.length}
									<ul
										use:scrollDown
										class="mb-2 max-h-56 space-y-3 overflow-y-auto rounded-lg bg-stone-100 p-2.5"
									>
										{#each chat as m (m.id)}
											{@const who = m.authorName || 'Unknown user'}
											<li class="flex items-start gap-2.5">
												<div
													class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-1 ring-inset {avatarColor(
														who
													)}"
													aria-hidden="true"
												>
													{initials(who)}
												</div>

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
									class="mb-2 rounded-lg border border-dashed border-gray-200 bg-stone-50 px-3 py-4 text-center"
								>
									<p class="text-xs font-medium text-gray-700">No remarks yet</p>
									<p class="mt-0.5 text-[11px] text-gray-500">Add the first one below.</p>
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
							{sending ? 'Saving…' : 'Save changes'}
						</Button>
					</form>
				{:else}
					<dl class="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border bg-white p-3.5">
						{#each [['Start date', fmtDate(viewing.startTime)], ['End date', fmtDate(viewing.endTime)], ['Actual start', fmtDate(viewing.actlstartTime)], ['Actual end', fmtDate(viewing.actlendTime)]] as [label, value] (label)}
							<div>
								<dt class="text-[11px] text-muted-foreground">{label}</dt>
								<dd class="text-sm font-medium">{value || '—'}</dd>
							</div>
						{/each}
					</dl>
					<div class="rounded-xl border bg-white px-3.5 py-3">
						<p class="text-[11px] text-muted-foreground">Remarks</p>
						<p class="mt-0.5 text-sm break-words whitespace-pre-wrap">
							{viewing.remarks || viewing.notes || '—'}
						</p>
					</div>
				{/if}
			</div>

			<!-- Footer -->
			<div class="flex shrink-0 items-center justify-end border-t bg-white px-5 py-3">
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
