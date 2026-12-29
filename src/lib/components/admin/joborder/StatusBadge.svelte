<!-- src/lib/components/admin/joborder/StatusBadge.svelte -->
<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { CheckCircle2, Clock, LoaderCircle } from '@lucide/svelte';

	let { status }: { status: string } = $props();

	const style = $derived(
		status === 'Complete'
			? 'border-emerald-200 bg-emerald-50 text-emerald-700'
			: status === 'In Progress'
				? 'border-blue-200 bg-blue-50 text-blue-700'
				: status === 'Pending'
					? 'border-amber-200 bg-amber-50 text-amber-700'
					: 'border-gray-200 bg-gray-50 text-gray-600'
	);
</script>

<Badge variant="outline" class="gap-1 rounded px-1.5 {style}">
	{#if status === 'Complete'}
		<CheckCircle2 class="size-3" />
	{:else if status === 'In Progress'}
		<LoaderCircle class="size-3" />
	{:else}
		<Clock class="size-3" />
	{/if}
	{status || '—'}
</Badge>
