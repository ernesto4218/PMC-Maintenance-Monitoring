// src/lib/server/db/index.ts
import { building } from '$app/env';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';

const rawUrl = process.env.DATABASE_URL?.trim();
const connectionString =
	rawUrl && rawUrl.length > 0
		? rawUrl
		: building
			? 'mysql://root:build@localhost:3306/maintenance'
			: undefined;

if (!building && !connectionString) {
	throw new Error('DATABASE_URL is not set');
}

const client = mysql.createPool(
	connectionString ?? 'mysql://root:build@localhost:3306/maintenance'
);

export const db = drizzle(client, { schema, mode: 'default' });
