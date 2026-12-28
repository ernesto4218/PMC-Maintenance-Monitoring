<!-- src/lib/components/admin/joborder/DeleteConfirmDialog.svelte -->
<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { Loader2 } from '@lucide/svelte';
	import type { FarmTask } from '#lib/server/db/joborder.schema.ts';

	let { open = $bindable(false), jobOrder = null }: { open?: boolean; jobOrder?: FarmTask | null } =
		$props();

	let submitting = $state(false);

	function handleSubmit() {
		submitting = true;
		return async ({ result }: { result: any }) => {
			submitting = false;
			if (result.type === 'success') {
				toast.success(result.data?.message ?? 'Job order deleted');
				open = false;
				await invalidateAll();
			} else {
				toast.error(result.data?.message ?? 'Failed to delete job order');
			}
		};
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="rounded-lg p-4 sm:max-w-sm">
		{#if jobOrder}
			<Dialog.Header>
				<Dialog.Title class="text-base">Delete job order?</Dialog.Title>
				<Dialog.Description>
					{jobOrder.farm}, {jobOrder.date}:
					<span class="line-clamp-2 text-foreground">{jobOrder.task}</span>
					This can’t be undone.
				</Dialog.Description>
			</Dialog.Header>
			<form method="POST" action="?/delete" use:enhance={handleSubmit}>
				<input type="hidden" name="id" value={jobOrder.id} />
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
						Delete
					</Button>
				</Dialog.Footer>
			</form>
		{/if}
	</Dialog.Content>
</Dialog.Root>
