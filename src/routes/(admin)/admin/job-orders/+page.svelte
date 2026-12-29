<!-- src/routes/(admin)/admin/job-orders/+page.svelte -->
<script lang="ts">
	import type { PageData } from './$types';
	import { refreshAll } from '$app/navigation';
	import type { FarmTask } from '#lib/server/db/joborder.schema.ts';
	import JobOrderHeader from '#lib/components/admin/joborder/JobOrderHeader.svelte';
	import JobOrderTable from '#lib/components/admin/joborder/JobOrderTable.svelte';
	import JobOrderFormModal from '#lib/components/admin/joborder/JobOrderFormModal.svelte';
	import DeleteConfirmDialog from '#lib/components/admin/joborder/DeleteConfirmDialog.svelte';

	let { data }: { data: PageData } = $props();

	let formOpen = $state(false);
	let editingOrder = $state<FarmTask | null>(null);
	let deleteOpen = $state(false);
	let deletingOrder = $state<FarmTask | null>(null);
	let refreshing = $state(false);

	function openForm(task: FarmTask | null = null) {
		editingOrder = task;
		formOpen = true;
	}

	function handleDelete(task: FarmTask) {
		deletingOrder = task;
		deleteOpen = true;
	}

	async function refresh() {
		refreshing = true;
		try {
			await refreshAll();
		} finally {
			refreshing = false;
		}
	}
</script>

<svelte:head>
	<title>Farm Job Orders</title>
</svelte:head>

<JobOrderHeader
	filters={data.filters}
	requesters={data.requesters}
	stats={data.stats}
	{refreshing}
	onAdd={() => openForm()}
	onRefresh={refresh}
/>

<div class="space-y-2 p-4">
	<JobOrderTable tasks={data.tasks} onEdit={openForm} onDelete={handleDelete} />
</div>

<JobOrderFormModal bind:open={formOpen} jobOrder={editingOrder} />
<DeleteConfirmDialog bind:open={deleteOpen} jobOrder={deletingOrder} />
