import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';
import { env } from 'process';
import { building } from '$app/env';

const connectionString =
	env.DATABASE_URL ?? (building ? 'mysql://root:build@localhost:3306/maintenance' : undefined);

if (!connectionString) {
	throw new Error('DATABASE_URL is not set');
}

const client = mysql.createPool(connectionString);

export const db = drizzle(client, { schema, mode: 'default' });
