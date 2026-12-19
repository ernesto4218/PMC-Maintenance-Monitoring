// src/routes/(user)/+layout.server.ts
// src/routes/(user)/+layout.server.ts
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) {
		redirect(302, '/login');
	}

	// If you want ONLY 'user' (and not 'admin') on a route, check:
	// if (locals.user.role !== 'user') redirect(302, '/admin');

	return {
		user: locals.user
	};
};
