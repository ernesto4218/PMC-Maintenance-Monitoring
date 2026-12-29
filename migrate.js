// migrate.mjs
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
	throw new Error('DATABASE_URL environment variable is missing.');
}

const conn = await mysql.createConnection(databaseUrl);

try {
	console.log('Running database migrations...');

	await migrate(drizzle(conn), {
		migrationsFolder: './drizzle'
	});

	console.log('Database migrations completed successfully.');
} catch (err) {
	console.error('DATABASE MIGRATION FAILED');
	console.error(err);

	process.exitCode = 1;
} finally {
	await conn.end();
}
