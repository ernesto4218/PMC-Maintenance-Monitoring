// src/routes/(admin)/+layout.server.ts
import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) {
		redirect(302, '/login');
	}

	if (locals.user.role !== 'admin') {
		// Option A: redirect regular users to their dashboard
		redirect(302, '/user');

		// Option B: throw a 403 Forbidden error instead
		// error(403, 'Forbidden: Admin access required');
	}

	return {
		user: locals.user
	};
};
