<!-- src/routes/login/+page.svelte -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.ts';

	import {
		Wrench,
		Mail,
		Lock,
		Eye,
		EyeOff,
		Activity,
		BellRing,
		ClipboardList,
		ShieldCheck,
		CircleAlert,
		LoaderCircle
	} from '@lucide/svelte';

	let { form }: { form: ActionData } = $props();

	let showPassword = $state(false);
	let loading = $state(false);

	const features = [
		{
			icon: Activity,
			title: 'Real-time monitoring',
			desc: 'Track equipment health and uptime live.'
		},
		{
			icon: BellRing,
			title: 'Instant alerts',
			desc: 'Get notified the moment a fault is detected.'
		},
		{
			icon: ClipboardList,
			title: 'Work orders',
			desc: 'Schedule, assign and close maintenance tasks.'
		}
	];
</script>

<svelte:head>
	<title>Sign in | PMC Maintenance Monitoring System</title>
</svelte:head>

<div class="grid min-h-screen lg:grid-cols-2">
	<!-- Brand panel -->
	<aside
		class="relative hidden flex-col justify-between overflow-hidden bg-zinc-950 p-10 text-white lg:flex"
	>
		<!-- decorative background -->
		<div
			class="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-red-600/30 blur-3xl"
		></div>
		<div
			class="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-red-700/20 blur-3xl"
		></div>
		<div
			class="pointer-events-none absolute inset-0 opacity-[0.04]"
			style="background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px); background-size: 40px 40px;"
		></div>

		<div class="relative flex items-center gap-3">
			<div
				class="flex h-10 w-10 items-center justify-center rounded-lg bg-red-600 shadow-lg shadow-red-600/30"
			>
				<img src="/company_logo.png" alt="logo" />
			</div>
			<span class="text-xl font-semibold tracking-tight">PMC Monitoring System</span>
		</div>

		<div class="relative space-y-8">
			<div class="space-y-3">
				<h2 class="text-4xl leading-tight font-bold tracking-tight">
					Keep every asset <span class="text-red-500">running</span>.
				</h2>
				<p class="max-w-md text-zinc-400">
					A centralized maintenance monitoring system for tracking equipment, preventing downtime
					and keeping your team on schedule.
				</p>
			</div>

			<ul class="space-y-5">
				{#each features as { icon: Icon, title, desc }}
					<li class="flex items-start gap-4">
						<div
							class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-500"
						>
							<Icon class="h-5 w-5" />
						</div>
						<div>
							<p class="font-medium">{title}</p>
							<p class="text-sm text-zinc-400">{desc}</p>
						</div>
					</li>
				{/each}
			</ul>
		</div>

		<div class="relative flex items-center gap-2 text-sm text-zinc-500">
			<span class="relative flex h-2.5 w-2.5">
				<span
					class="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75"
				></span>
				<span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500"></span>
			</span>
			All systems monitored
		</div>
	</aside>

	<!-- Form panel -->
	<main class="flex items-center justify-center bg-zinc-50 p-6 dark:bg-zinc-900">
		<div class="w-full max-w-md space-y-6">
			<!-- mobile brand -->
			<div class="flex items-center justify-center gap-3 lg:hidden">
				<div class="flex h-10 w-10 items-center justify-center rounded-lg bg-red-600 text-white">
					<Wrench class="h-5 w-5" />
				</div>
				<span class="text-xl font-semibold tracking-tight">MaintainIQ</span>
			</div>

			<Card.Root class="border-t-4 border-t-red-600 shadow-xl">
				<Card.Header class="space-y-1">
					<Card.Title class="text-2xl font-bold">Welcome back</Card.Title>
					<Card.Description>Sign in to access the maintenance dashboard.</Card.Description>
				</Card.Header>

				<Card.Content>
					<form
						method="post"
						action="?/signInEmail"
						class="space-y-4"
						use:enhance={() => {
							loading = true;
							return async ({ update }) => {
								await update();
								loading = false;
							};
						}}
					>
						<div class="space-y-2">
							<Label for="email">Email</Label>
							<div class="relative">
								<Mail
									class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
								/>
								<Input
									id="email"
									type="email"
									name="email"
									placeholder="technician@company.com"
									autocomplete="email"
									required
									class="rounded-lg pl-9 focus-visible:ring-red-500"
								/>
							</div>
						</div>

						<div class="space-y-2">
							<Label for="password">Password</Label>
							<div class="relative">
								<Lock
									class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
								/>
								<Input
									id="password"
									type={showPassword ? 'text' : 'password'}
									name="password"
									placeholder="••••••••"
									autocomplete="current-password"
									required
									class="rounded-lg pr-10 pl-9 focus-visible:ring-red-500"
								/>
								<button
									type="button"
									onclick={() => (showPassword = !showPassword)}
									class="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition hover:text-red-600"
									aria-label={showPassword ? 'Hide password' : 'Show password'}
								>
									{#if showPassword}
										<EyeOff class="h-4 w-4" />
									{:else}
										<Eye class="h-4 w-4" />
									{/if}
								</button>
							</div>
						</div>

						{#if form?.message}
							<Alert variant="destructive">
								<CircleAlert class="h-4 w-4" />
								<AlertDescription>{form.message}</AlertDescription>
							</Alert>
						{/if}

						<Button
							type="submit"
							disabled={loading}
							class="w-full rounded-lg bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500"
						>
							{#if loading}
								<LoaderCircle class="mr-2 h-4 w-4 animate-spin" />
								Please wait...
							{:else}
								<ShieldCheck class="mr-2 h-4 w-4" />
								Sign in
							{/if}
						</Button>
					</form>
				</Card.Content>

				<Card.Footer class="justify-center border-t pt-6">
					<p class="text-center text-sm text-muted-foreground">
						Need an account? Please contact the
						<span class="font-medium text-red-600">system administrator</span>.
					</p>
				</Card.Footer>
			</Card.Root>

			<p class="text-center text-xs text-muted-foreground">
				Authorized personnel only. Activity may be logged for security.
			</p>
		</div>
	</main>
</div>
