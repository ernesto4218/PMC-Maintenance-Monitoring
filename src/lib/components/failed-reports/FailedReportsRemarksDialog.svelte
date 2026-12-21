<!-- src/lib/components/failed-reports/FailedReportsRemarksDialog.svelte -->
<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { correctedLabel, shortRef } from './helpers.js';

	let {
		open = $bindable(false),
		report = $bindable(null)
	}: {
		open?: boolean;
		report?: any;
	} = $props();

	let remarksText = $state('');
	let saving = $state(false);

	// Sync remarks whenever a new report is passed in
	$effect(() => {
		if (report) {
			remarksText = report.remarks ?? '';
		}
	});

	function close() {
		if (saving) return;
		open = false;
		report = null;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!report || saving) return;

		saving = true;
		try {
			const fd = new FormData();
			fd.set('id', report.id);
			// Status is read-only in this dialog; echo it back unchanged so the
			// action's validation keeps working.
			fd.set('corrected', report.corrected ?? 'no');
			fd.set('remarks', remarksText.trim());

			const res = await fetch('?/updateRemarks', {
				method: 'POST',
				body: fd,
				headers: { accept: 'application/json' }
			});

			// Try to parse SvelteKit's { type: 'failure' | 'success' } envelope,
			// but don't assume it's always JSON (e.g. router-level 404s are HTML).
			const ct = res.headers.get('content-type') ?? '';
			const payload = ct.includes('application/json') ? await res.json().catch(() => null) : null;

			if (payload?.type === 'failure') {
				toast.error(payload.data?.error ?? 'Could not save remarks.');
				return;
			}
			if (!res.ok) {
				// Non-JSON 404/405 here almost always means the SvelteKit action
				// couldn't be reached — surface that instead of a generic message.
				toast.error(
					res.status === 404
						? 'Action endpoint not found (check the +page.server.ts path).'
						: 'Could not save. Please try again.'
				);
				return;
			}

			toast.success('Report updated');
			open = false;
			report = null;
			await invalidateAll();
		} catch {
			toast.error('Could not save. Please try again.');
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root
	{open}
	onOpenChange={(o) => {
		if (!o && saving) return;
		open = o;
		if (!o) report = null;
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-[80] bg-black/40 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-[80] flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-2xl outline-none data-[state=closed]:animate-out data-[state=closed]:zoom-out-95 data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:zoom-in-95 data-[state=open]:fade-in"
		>
			{#if report}
				<div class="shrink-0 border-b px-5 py-3">
					<Dialog.Title class="text-base font-semibold">Update remarks</Dialog.Title>
					<Dialog.Description class="mt-0.5 text-xs text-muted-foreground">
						{report.category || 'Uncategorized'} · {shortRef(report.id)}
					</Dialog.Description>
				</div>

				<form onsubmit={save} class="flex min-h-0 flex-1 flex-col">
					<input type="hidden" name="id" value={report.id} />

					<div class="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
						<!-- Status: read-only -->
						<div class="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
							<span class="block text-xs font-medium text-gray-700">Status</span>
							<span class="mt-0.5 block text-sm font-medium text-gray-900">
								{correctedLabel(report.corrected ?? 'no')}
							</span>
						</div>

						<label class="block">
							<span class="text-xs font-medium text-gray-700">
								Remarks
								<span class="font-normal text-gray-400">(optional)</span>
							</span>
							<textarea
								bind:value={remarksText}
								rows="4"
								placeholder="Notes, follow-up needed, etc."
								class="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-none"
							></textarea>
							<span class="mt-1 block text-[0.65rem] text-gray-400">
								Visible to admin and maintenance only.
							</span>
						</label>
					</div>

					<div class="flex shrink-0 gap-2 border-t px-5 py-3">
						<Button
							type="button"
							variant="outline"
							onclick={close}
							disabled={saving}
							class="h-11 flex-1 rounded-full"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={saving}
							class="h-11 flex-1 rounded-full bg-red-600 px-6 font-semibold hover:bg-red-700"
						>
							{saving ? 'Saving…' : 'Save'}
						</Button>
					</div>
				</form>
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
