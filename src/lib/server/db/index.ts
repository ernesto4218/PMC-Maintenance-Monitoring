// src/lib/server/db/index.ts
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { building } from '$app/env';
import * as schema from './schema';

const BUILD_PLACEHOLDER = 'mysql://root:build@localhost:3306/maintenance';

const rawUrl = process.env.DATABASE_URL?.trim();
const connectionString = rawUrl || (building ? BUILD_PLACEHOLDER : undefined);

if (!connectionString) {
	throw new Error('DATABASE_URL is not set');
}

// ---- DEBUG GUARD ----
// Drizzle iterates `schema` and reads value.constructor on every entry.
// If any value is null/undefined (broken export or namespace re-export),
// you'll get the cryptic "Cannot read properties of null (reading 'constructor')".
// This guard names the offending export before Drizzle gets a chance.
for (const [key, value] of Object.entries(schema)) {
	if (value === null || value === undefined) {
		throw new Error(
			`[db] Schema export "${key}" is ${value}. ` +
				`This came from schema.ts / auth.schema.ts / joborder.schema.ts. ` +
				`Remove any "export * as X from ..." lines — those produce namespace ` +
				`objects that Drizzle can't handle. Use "export * from ..." instead.`
		);
	}
}
// ---------------------

const client = mysql.createPool(connectionString);

export const db = drizzle(client, { schema, mode: 'default' });
