<!-- src/routes/(admin)/admin/requests/+page.svelte -->
<script lang="ts">
	import PhotoDialogUrl from '#lib/components/PhotoDialogUrl.svelte';
	import FailedReportsHeader from '#lib/components/failed-reports/FailedReportsHeader.svelte';
	import FailedReportsTable from '#lib/components/failed-reports/FailedReportsTable.svelte';
	import FailedReportsDetailDialog from '#lib/components/failed-reports/FailedReportsDetailDialog.svelte';
	import FailedReportsRemarksDialog from '#lib/components/failed-reports/FailedReportsRemarksDialog.svelte';
	import {
		farmLabel,
		getTime,
		type FarmById,
		type SortDir,
		type SortKey,
		type StatusFilter
	} from '#lib/components/failed-reports/helpers.js';
	import { Inbox as InboxIcon } from '@lucide/svelte';
	import FailedReportsRemarksHistoryDialog from '#lib/components/failed-reports/FailedReportsRemarksHistoryDialog.svelte';

	let { data } = $props();

	const reports = $derived(data.reports ?? []);
	const farms = $derived(data.farms ?? []);
	let historyOpen = $state(false);
	let historyReport = $state<any>(null);

	// ---- filter / sort / pagination state ----
	let statusFilter = $state<StatusFilter>('all');
	let farmFilter = $state('all');
	let categoryFilter = $state('all');
	let searchQuery = $state('');

	let sortKey = $state<SortKey>('date');
	let sortDir = $state<SortDir>('desc');

	let currentPage = $state(1);
	let pageSizeRaw = $state('10');
	const pageSize = $derived(Number(pageSizeRaw) || 10);

	// ---- dialog state ----
	let detailOpen = $state(false);
	let selectedReport = $state<any>(null);

	let remarksOpen = $state(false);
	let remarksReport = $state<any>(null);

	let photoOpen = $state(false);
	let photoSrc = $state('');
	let photoLabel = $state('');
	let photoAlt = $state('');

	const farmById = $derived<FarmById>(Object.fromEntries(farms.map((f: any) => [f.id, f])));

	// ---- derived lists ----
	const filtered = $derived.by(() => {
		let list = reports;
		if (statusFilter !== 'all') list = list.filter((r: any) => r.corrected === statusFilter);
		if (farmFilter !== 'all') list = list.filter((r: any) => r.farmId === farmFilter);
		if (categoryFilter !== 'all') list = list.filter((r: any) => r.category === categoryFilter);
		const q = searchQuery.trim().toLowerCase();
		if (q) {
			list = list.filter((r: any) =>
				[r.category, r.description, r.capa, r.personnel, r.id, farmLabel(farmById, r.farmId)]
					.filter(Boolean)
					.some((v) => String(v).toLowerCase().includes(q))
			);
		}
		return list;
	});

	const sorted = $derived.by(() => {
		const list = [...filtered];
		list.sort((a: any, b: any) => {
			let va: any, vb: any;
			if (sortKey === 'category') {
				va = (a.category ?? '').toLowerCase();
				vb = (b.category ?? '').toLowerCase();
			} else {
				va = getTime(a[sortKey]);
				vb = getTime(b[sortKey]);
			}
			if (va < vb) return sortDir === 'asc' ? -1 : 1;
			if (va > vb) return sortDir === 'asc' ? 1 : -1;
			return 0;
		});
		return list;
	});

	const totalPages = $derived(Math.max(1, Math.ceil(sorted.length / pageSize)));
	const displayPage = $derived(Math.min(currentPage, totalPages));
	const paginated = $derived.by(() => {
		const start = (displayPage - 1) * pageSize;
		return sorted.slice(start, start + pageSize);
	});

	const hasFilters = $derived(
		statusFilter !== 'all' ||
			farmFilter !== 'all' ||
			categoryFilter !== 'all' ||
			searchQuery.trim() !== ''
	);

	// ---- handlers ----
	function toggleSort(key: SortKey) {
		if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
		else {
			sortKey = key;
			sortDir = 'desc';
		}
	}

	function goToPage(p: number) {
		currentPage = Math.max(1, Math.min(p, totalPages));
	}

	function clearFilters() {
		statusFilter = 'all';
		farmFilter = 'all';
		categoryFilter = 'all';
		searchQuery = '';
	}

	function openDetail(r: any) {
		selectedReport = r;
		detailOpen = true;
	}

	function openRemarks(r: any) {
		remarksReport = r;
		remarksOpen = true;
	}

	function openPhoto(src: string, label: string) {
		photoSrc = src;
		photoLabel = label;
		photoAlt = label;
		photoOpen = true;
	}

	function openHistory(report: any) {
		historyReport = report;
		historyOpen = true;
	}

	// Reset to page 1 whenever filters or sort change
	$effect(() => {
		statusFilter;
		farmFilter;
		categoryFilter;
		searchQuery;
		sortKey;
		sortDir;
		currentPage = 1;
	});
</script>

<main class="mx-auto w-full max-w-6xl bg-stone-50">
	<FailedReportsHeader
		{reports}
		{farms}
		bind:statusFilter
		bind:farmFilter
		bind:categoryFilter
		bind:searchQuery
	/>

	<div class="mt-2">
		{#if reports.length === 0}
			<div class="rounded-xl border border-stone-200 bg-white px-6 py-16 text-center">
				<div
					class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
				>
					<InboxIcon class="h-6 w-6" />
				</div>
				<p class="font-semibold text-gray-900">No failed reports</p>
				<p class="mt-1 text-sm text-gray-500">Nothing has been reported yet.</p>
			</div>
		{:else}
			<FailedReportsTable
				{paginated}
				sortedLength={sorted.length}
				reportsLength={reports.length}
				{hasFilters}
				{displayPage}
				{totalPages}
				{farmById}
				{sortKey}
				{sortDir}
				bind:pageSizeRaw
				onToggleSort={toggleSort}
				onGoToPage={goToPage}
				onOpenDetail={openDetail}
				onOpenRemarks={openRemarks}
				onOpenHistory={openHistory}
				onClearFilters={clearFilters}
			/>
		{/if}
	</div>
</main>

<FailedReportsDetailDialog
	bind:open={detailOpen}
	bind:report={selectedReport}
	{farmById}
	onOpenPhoto={openPhoto}
/>

<FailedReportsRemarksDialog bind:open={remarksOpen} bind:report={remarksReport} />
<FailedReportsRemarksHistoryDialog bind:open={historyOpen} bind:report={historyReport} />
<PhotoDialogUrl bind:open={photoOpen} src={photoSrc} label={photoLabel} alt={photoAlt} />
