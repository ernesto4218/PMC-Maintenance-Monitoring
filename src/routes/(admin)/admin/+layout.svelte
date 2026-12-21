<!-- src/routes/(admin)/admin/+layout.svelte -->
<script lang="ts">
	import Adminsidebar from '#lib/components/admin/sidebar/adminsidebar.svelte';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Bell, BookOpen, Search } from '@lucide/svelte';

	let { children, data } = $props();

	//@ts-ignore
	let user = $derived(data.session.user);
	let initials = $derived(
		user?.name
			?.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((n) => n[0])
			.join('')
			.toUpperCase() || 'U'
	);
</script>

<Sidebar.Provider class="h-screen w-screen bg-white">
	<Adminsidebar {data} />

	<main class="flex h-full flex-1 flex-col overflow-hidden">
		<header class="flex items-center justify-between p-2">
			<Sidebar.Trigger class="text-black hover:bg-gray-300" />
			<div class="flex items-center gap-2 font-semibold text-black">
				<span class="sm:inline-block">PMC Maintenance Monitoring System</span>
			</div>

			<div class="flex flex-1 items-center justify-end gap-4 md:gap-6">
				<Button variant="outline" size="icon" class="relative">
					<Bell class="h-4 w-4" />
					<span class="absolute top-1 right-1 flex h-2 w-2 rounded-full bg-red-500"></span>
				</Button>
				<a href="/admin/profile" title={user?.name} aria-label="Open your profile">
					<Avatar.Root class="h-9 w-9 rounded-full ring-2 ring-amber-400/40">
						{#if user?.image}
							<Avatar.Image src={user.image} alt={user.name ?? 'Avatar'} />
						{/if}
						<Avatar.Fallback
							class="bg-gradient-to-br from-red-600 to-orange-500 text-xs font-semibold text-white"
						>
							{initials}
						</Avatar.Fallback>
					</Avatar.Root>
				</a>
			</div>
		</header>

		<div class="flex-1 overflow-y-auto">
			{@render children?.()}
		</div>
	</main>
</Sidebar.Provider>
