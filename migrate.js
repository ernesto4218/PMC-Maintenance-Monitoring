// migrate.mjs
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';

const conn = await mysql.createConnection(process.env.DATABASE_URL);

try {
	await migrate(drizzle(conn), { migrationsFolder: './drizzle' });
	console.log('migrations done');
} catch (err) {
	console.error('MIGRATION FAILED');
	console.error(err.message);
	if (err.cause) console.error('CAUSE:', err.cause);
	process.exitCode = 1;
} finally {
	await conn.end();
}
