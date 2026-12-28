<!-- src/lib/components/admin/joborder/StatusBadge.svelte -->
<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { CheckCircle2, Clock } from '@lucide/svelte';
	let { status }: { status: string } = $props();
	const done = $derived(status === 'Complete');
</script>

<Badge
	variant="outline"
	class="gap-1 rounded px-1.5 {done
		? 'border-emerald-200 bg-emerald-50 text-emerald-700'
		: 'border-amber-200 bg-amber-50 text-amber-700'}"
>
	{#if done}<CheckCircle2 class="size-3" />{:else}<Clock class="size-3" />{/if}
	{done ? 'Complete' : 'Pending'}
</Badge>
