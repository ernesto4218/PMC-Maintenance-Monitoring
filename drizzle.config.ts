import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	dialect: 'mysql',
	dbCredentials: {
		url: process.env.DATABASE_URL ?? 'mysql://root:build@localhost:3306/maintenance'
	},
	verbose: true,
	strict: true
});
