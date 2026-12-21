<!-- src/lib/components/PhotoDialogUrl.svelte -->
<script lang="ts">
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Download, ExternalLink, Minus, Plus, RotateCw } from '@lucide/svelte';

	let {
		open = $bindable(false),
		src,
		label = 'Photo',
		alt = 'Photo'
	}: {
		open?: boolean;
		src: string;
		label?: string;
		alt?: string;
	} = $props();

	const MIN_SCALE = 0.25;
	const MAX_SCALE = 8;
	const ZOOM_STEP = 1.4;

	let viewport = $state<HTMLDivElement | null>(null);
	let scale = $state(1);
	let rotation = $state(0);
	let tx = $state(0);
	let ty = $state(0);
	let isDragging = $state(false);
	let viewW = $state(0);
	let viewH = $state(0);
	let imgW = $state(0);
	let imgH = $state(0);

	// Active fingers / mouse, used for panning and pinch zoom
	const pointers = new Map<number, { x: number; y: number }>();

	// Shrinks a sideways image so it still fits the viewport
	const fit = $derived(
		rotation % 180 && imgW && imgH ? Math.min(1, viewW / imgH, viewH / imgW) : 1
	);

	const iconButton = buttonVariants({
		variant: 'ghost',
		size: 'icon',
		class: 'size-10 rounded-full sm:size-9'
	});

	function reset() {
		scale = 1;
		rotation = 0;
		tx = 0;
		ty = 0;
	}

	// Start fresh when the viewer closes or the photo changes
	$effect(() => {
		void src;
		void open;
		reset();
		pointers.clear();
		isDragging = false;
	});

	function zoomTo(next: number, cx?: number, cy?: number) {
		const target = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
		if (target === scale) return;
		if (viewport && cx !== undefined && cy !== undefined) {
			const r = viewport.getBoundingClientRect();
			const px = cx - r.left - r.width / 2;
			const py = cy - r.top - r.height / 2;
			const ratio = target / scale;
			tx = px - (px - tx) * ratio;
			ty = py - (py - ty) * ratio;
		}
		scale = target;
	}

	const zoomIn = () => zoomTo(scale * ZOOM_STEP);
	const zoomOut = () => zoomTo(scale / ZOOM_STEP);
	const rotate = () => (rotation += 90); // keeps turning clockwise

	function onWheel(e: WheelEvent) {
		e.preventDefault();
		zoomTo(scale * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
	}

	function onDoubleClick(e: MouseEvent) {
		if (scale > 1.01) {
			scale = 1;
			tx = 0;
			ty = 0;
		} else {
			zoomTo(2.5, e.clientX, e.clientY);
		}
	}

	function pinch() {
		const [a, b] = [...pointers.values()];
		return {
			distance: Math.hypot(a.x - b.x, a.y - b.y),
			x: (a.x + b.x) / 2,
			y: (a.y + b.y) / 2
		};
	}

	function onPointerDown(e: PointerEvent) {
		if (e.button !== 0) return;
		viewport?.setPointerCapture(e.pointerId);
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
		isDragging = true;
	}

	function onPointerMove(e: PointerEvent) {
		const last = pointers.get(e.pointerId);
		if (!last) return;
		const before = pointers.size === 2 ? pinch() : null;
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

		if (before) {
			const after = pinch();
			if (before.distance) zoomTo(scale * (after.distance / before.distance), after.x, after.y);
			tx += after.x - before.x;
			ty += after.y - before.y;
		} else if (pointers.size === 1) {
			tx += e.clientX - last.x;
			ty += e.clientY - last.y;
		}
	}

	function onPointerUp(e: PointerEvent) {
		pointers.delete(e.pointerId);
		isDragging = pointers.size > 0;
	}

	function onKeydown(e: KeyboardEvent) {
		if (!open || e.metaKey || e.ctrlKey || e.altKey) return;

		const actions: Record<string, () => void> = {
			'+': zoomIn,
			'=': zoomIn,
			'-': zoomOut,
			_: zoomOut,
			'0': reset,
			r: rotate,
			R: rotate
		};
		const action = actions[e.key];
		if (!action) return;
		e.preventDefault();
		action();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<Dialog.Root bind:open>
	<Dialog.Content class="z-100 flex h-[90dvh] w-[95vw] max-w-5xl flex-col gap-3 p-3 sm:max-w-5xl">
		<Dialog.Header class="shrink-0 px-1 pr-10">
			<Dialog.Title class="truncate text-left text-sm font-medium">{label}</Dialog.Title>
			<Dialog.Description class="sr-only">
				{alt}. Drag to pan, scroll or pinch to zoom, press R to rotate and 0 to reset.
			</Dialog.Description>
		</Dialog.Header>

		<div class="relative min-h-0 flex-1">
			<div
				bind:this={viewport}
				bind:clientWidth={viewW}
				bind:clientHeight={viewH}
				class={[
					'relative size-full touch-none overflow-hidden rounded-lg bg-muted/40 select-none',
					isDragging ? 'cursor-grabbing' : 'cursor-grab'
				]}
				role="application"
				aria-label={alt}
				onwheel={onWheel}
				onpointerdown={onPointerDown}
				onpointermove={onPointerMove}
				onpointerup={onPointerUp}
				onpointercancel={onPointerUp}
				ondblclick={onDoubleClick}
			>
				{#if src}
					<img
						{src}
						{alt}
						draggable="false"
						bind:clientWidth={imgW}
						bind:clientHeight={imgH}
						class={[
							'pointer-events-none absolute top-1/2 left-1/2 max-h-full max-w-full',
							!isDragging &&
								'transition-transform duration-150 ease-out motion-reduce:transition-none'
						]}
						style="transform: translate(-50%, -50%) translate({tx}px, {ty}px) scale({scale *
							fit}) rotate({rotation}deg);"
					/>
				{/if}
			</div>

			<!-- Floating toolbar -->
			<div
				class="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full border bg-background/90 p-1 shadow-sm backdrop-blur"
				role="toolbar"
				aria-label="Photo controls"
			>
				<button
					type="button"
					class={iconButton}
					onclick={zoomOut}
					disabled={scale <= MIN_SCALE}
					aria-label="Zoom out"
					title="Zoom out (−)"
				>
					<Minus class="size-4" />
				</button>
				<button
					type="button"
					class="h-9 min-w-14 rounded-full text-xs font-medium tabular-nums hover:bg-muted"
					onclick={reset}
					aria-label="Reset view"
					title="Reset view (0)"
				>
					{Math.round(scale * 100)}%
				</button>
				<button
					type="button"
					class={iconButton}
					onclick={zoomIn}
					disabled={scale >= MAX_SCALE}
					aria-label="Zoom in"
					title="Zoom in (+)"
				>
					<Plus class="size-4" />
				</button>

				<span class="mx-1 h-5 w-px bg-border" aria-hidden="true"></span>

				<button
					type="button"
					class={iconButton}
					onclick={rotate}
					aria-label="Rotate 90 degrees"
					title="Rotate (R)"
				>
					<RotateCw class="size-4" />
				</button>

				{#if src}
					<a class={iconButton} href={src} download aria-label="Download photo" title="Download">
						<Download class="size-4" />
					</a>
					<a
						class={iconButton}
						href={src}
						target="_blank"
						rel="noopener noreferrer"
						aria-label="Open in new tab"
						title="Open in new tab"
					>
						<ExternalLink class="size-4" />
					</a>
				{/if}
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
