import { building } from '$app/env';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';

const url =
	process.env.DATABASE_URL ??
	(building ? 'mysql://root:build@localhost:3306/maintenance' : undefined);

if (!building && !url) {
	throw new Error('DATABASE_URL is not set');
}

const client = mysql.createPool(url ?? 'mysql://root:build@localhost:3306/maintenance');

export const db = drizzle(client, { schema, mode: 'default' });
