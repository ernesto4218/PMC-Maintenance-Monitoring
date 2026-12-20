import 'dotenv/config';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';
import { building } from '$app/env';

const BUILD_PLACEHOLDER = 'mysql://root:build@localhost:3306/maintenance';

const rawUrl = process.env.DATABASE_URL?.trim();
const connectionString = rawUrl || (building ? BUILD_PLACEHOLDER : undefined);

if (!connectionString) {
	throw new Error('DATABASE_URL is not set');
}

const client = mysql.createPool(connectionString);

export const db = drizzle(client, { schema, mode: 'default' });
