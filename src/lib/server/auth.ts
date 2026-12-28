// src/lib/server/auth.ts
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { building } from '$app/env';
import { db } from '#lib/server/db/index.ts';

const env = process.env;

const baseURL = env.ORIGIN || (building ? 'http://localhost:3000' : undefined);

const secret =
	env.BETTER_AUTH_SECRET ||
	(building ? 'build-time-placeholder-secret-change-at-runtime' : undefined);

if (!building && (!baseURL || !secret)) {
	throw new Error('ORIGIN and BETTER_AUTH_SECRET must be set at runtime');
}

export const auth = betterAuth({
	baseURL,
	secret,
	database: drizzleAdapter(db, { provider: 'mysql' }),
	emailAndPassword: { enabled: true },
	plugins: [
		sveltekitCookies(getRequestEvent) // must be the last plugin
	],
	user: {
		additionalFields: {
			role: {
				type: 'string',
				required: false,
				defaultValue: 'user',
				input: false
			}
		}
	}
});
