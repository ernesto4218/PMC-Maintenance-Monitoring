// src/app.d.ts
import type { User, Session } from 'better-auth';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	const __APP_VERSION__: string;
	const __APP_COMMIT__: string;
	namespace App {
		interface Locals {
			session: Session | null;
			user:
				| (User & {
						role?: string | null; // or 'admin' | 'user' | null
				  })
				| null;
		}

		// interface Error {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
