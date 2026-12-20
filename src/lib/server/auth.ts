// src/lib/server/auth.ts

import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db/index.ts';
import { env } from 'process';
import { building } from '$app/env';

const baseURL = env.ORIGIN ?? (building ? 'http://localhost:3000' : undefined);

const secret =
	env.BETTER_AUTH_SECRET ??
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
		sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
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
