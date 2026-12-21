// src/routes/(admin)/admin/requests/+page.server.ts
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { POULTRY_API_KEY, POULTRY_URL } from '$app/env/private';

const BASE = POULTRY_URL.replace(/\/+$/, '');
const HEADERS = {
	'x-api-key': POULTRY_API_KEY,
	Accept: 'application/json'
} as const;

function normalize(r: any) {
	return {
		...r,
		// these now point at maintenance's own /api/photos/:id proxy
		beforePhotoUrl: r.beforePhotoId ? `/api/photos/${r.beforePhotoId}` : null,
		afterPhotoUrl: r.afterPhotoId ? `/api/photos/${r.afterPhotoId}` : null
	};
}

export const load: PageServerLoad = async ({ fetch }) => {
	if (!POULTRY_API_KEY) {
		console.error('POULTRY_API_KEY is not set — check .env and restart dev');
		return { reports: [], farms: [] };
	}

	const [reportsRes, farmsRes] = await Promise.all([
		fetch(`${BASE}/api/maintenance/failed-reports`, { headers: HEADERS }),
		fetch(`${BASE}/api/maintenance/farms`, { headers: HEADERS })
	]);

	if (!reportsRes.ok) {
		console.error('Poultry /api/maintenance/failed-reports →', reportsRes.status);
		return { reports: [], farms: [] };
	}

	const reportsJson = await reportsRes.json();
	const farmsJson = farmsRes.ok ? await farmsRes.json() : { farms: [] };

	console.log('reportsJson ', reportsJson);
	console.log('farmsJson ', farmsJson);

	return {
		reports: (reportsJson.reports ?? []).map(normalize),
		farms: farmsJson.farms ?? []
	};
};

export const actions: Actions = {
	addFailedReport: async ({ request, fetch }) => {
		const fd = await request.formData();

		const res = await fetch(`${BASE}/api/maintenance/failed-reports`, {
			method: 'POST',
			headers: { 'x-api-key': POULTRY_API_KEY },
			body: fd
		});

		if (!res.ok) {
			const body = await res.json().catch(() => ({}));
			return fail(res.status === 401 ? 502 : res.status, {
				error: body.error ?? 'Could not add the report.'
			});
		}

		return { success: true };
	},

	updateRemarks: async ({ request, fetch, locals }) => {
		const fd = await request.formData();
		const id = String(fd.get('id') ?? '');
		const corrected = String(fd.get('corrected') ?? '');
		const remarks = String(fd.get('remarks') ?? '');

		if (!id) return fail(400, { error: 'Missing report id.' });
		if (!['no', 'partial', 'yes'].includes(corrected)) {
			return fail(400, { error: 'Invalid status.' });
		}

		const patch = new FormData();
		patch.set('corrected', corrected);
		patch.set('remarks', remarks);

		// If poultry records who changed it, include the maintenance user:
		const user = locals.user;
		if (user) {
			patch.set('changedById', user.id ?? '');
			patch.set('changedByName', user.name ?? user.email ?? '');
		}

		const res = await fetch(`${BASE}/api/maintenance/failed-reports/${encodeURIComponent(id)}`, {
			method: 'PATCH',
			headers: { 'x-api-key': POULTRY_API_KEY },
			body: patch
		});

		if (!res.ok) {
			const body = await res.json().catch(() => ({}));
			return fail(res.status === 401 ? 502 : res.status, {
				error: body.error ?? 'Could not update the report.'
			});
		}

		return { success: true };
	},

	deleteFailedReport: async ({ request, fetch }) => {
		const fd = await request.formData();
		const id = String(fd.get('id') ?? '');

		if (!id) return fail(400, { error: 'Missing report id.' });

		const res = await fetch(`${BASE}/api/maintenance/failed-reports/${encodeURIComponent(id)}`, {
			method: 'DELETE',
			headers: { 'x-api-key': POULTRY_API_KEY }
		});

		if (!res.ok) {
			const body = await res.json().catch(() => ({}));
			return fail(res.status === 401 ? 502 : res.status, {
				error: body.error ?? 'Could not delete the report.'
			});
		}

		return { success: true };
	}
};
