// src/routes/(admin)/admin/requests/+page.server.ts (maintenance)
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { poultryConfig } from '#lib/server/poultry.ts';

const CATEGORY = 'infrastructure';

function normalize(r: any) {
	return {
		...r,
		fullName: [r.firstName, r.middleName, r.lastName].filter(Boolean).join(' ') || null,
		beforePhotoUrl: r.beforePhotoId ? `/api/photos/${r.beforePhotoId}` : null,
		afterPhotoUrl: r.afterPhotoId ? `/api/photos/${r.afterPhotoId}` : null
	};
}

function extractError(text: string): string | null {
	if (!text) return null;

	try {
		const j = JSON.parse(text);
		if (j && typeof j.error === 'string') return j.error;
		if (j && typeof j.message === 'string') return j.message;
	} catch {
		// Not JSON
	}

	const trimmed = text.trim();
	return trimmed ? trimmed.slice(0, 300) : null;
}

export const load: PageServerLoad = async ({ fetch }) => {
	let cfg;

	try {
		cfg = poultryConfig();
	} catch (err) {
		console.error('[admin/requests load] config error:', err);
		return { reports: [], farms: [] };
	}

	const [reportsRes, farmsRes] = await Promise.all([
		fetch(`${cfg.base}/api/maintenance/failed-reports`, {
			headers: cfg.headers
		}),
		fetch(`${cfg.base}/api/maintenance/farms`, {
			headers: cfg.headers
		})
	]);

	if (!reportsRes.ok) {
		const text = await reportsRes.text().catch(() => '');

		console.error('[admin/requests load] poultry GET failed-reports →', {
			status: reportsRes.status,
			body: text.slice(0, 500),
			keyPresent: !!cfg.headers['x-api-key'],
			keyLen: cfg.headers['x-api-key']?.length ?? 0
		});

		return { reports: [], farms: [] };
	}

	const reportsJson = await reportsRes.json().catch(() => ({}));
	const farmsJson = farmsRes.ok ? await farmsRes.json().catch(() => ({})) : { farms: [] };

	return {
		reports: (reportsJson.reports ?? []).map(normalize),
		farms: farmsJson.farms ?? []
	};
};

export const actions: Actions = {
	addFailedReport: async ({ request, fetch }) => {
		let cfg;

		try {
			cfg = poultryConfig();
		} catch (err) {
			console.error('[addFailedReport] config error:', err);
			return fail(500, {
				error: 'Server is not configured correctly.'
			});
		}

		const fd = await request.formData();
		fd.set('category', CATEGORY);

		const res = await fetch(`${cfg.base}/api/maintenance/failed-reports`, {
			method: 'POST',
			headers: cfg.headers,
			body: fd
		});

		if (!res.ok) {
			const text = await res.text().catch(() => '');

			console.error('[addFailedReport] poultry error', {
				status: res.status,
				body: text.slice(0, 500)
			});

			return fail(res.status === 401 ? 502 : res.status, {
				error: extractError(text) ?? 'Could not add the report.'
			});
		}

		return { success: true };
	},

	updateRemarks: async ({ request, fetch, locals }) => {
		let cfg;

		try {
			cfg = poultryConfig();
		} catch (err) {
			console.error('[updateRemarks] config error:', err);
			return fail(500, {
				error: 'Server is not configured correctly.'
			});
		}

		const fd = await request.formData();

		const id = String(fd.get('id') ?? '');
		const corrected = String(fd.get('corrected') ?? '');
		const remarks = String(fd.get('remarks') ?? '');

		if (!id) {
			return fail(400, { error: 'Missing report id.' });
		}

		if (!['no', 'partial', 'yes'].includes(corrected)) {
			return fail(400, { error: 'Invalid status.' });
		}

		const user = locals.user;

		const patch = {
			corrected,
			remarks,
			changedById: user?.id ?? null,
			changedByName: user?.name ?? user?.email ?? 'Maintenance user'
		};

		const res = await fetch(
			`${cfg.base}/api/maintenance/failed-reports/${encodeURIComponent(id)}`,
			{
				method: 'PATCH',
				headers: {
					...cfg.headers,
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(patch)
			}
		);

		if (!res.ok) {
			const text = await res.text().catch(() => '');

			console.error('[updateRemarks] poultry error', {
				status: res.status,
				body: text.slice(0, 500)
			});

			return fail(res.status === 401 ? 502 : res.status, {
				error: extractError(text) ?? 'Could not update the report.'
			});
		}

		return { success: true };
	},

	deleteFailedReport: async ({ request, fetch }) => {
		let cfg;

		try {
			cfg = poultryConfig();
		} catch (err) {
			console.error('[deleteFailedReport] config error:', err);
			return fail(500, {
				error: 'Server is not configured correctly.'
			});
		}

		const fd = await request.formData();
		const id = String(fd.get('id') ?? '');

		if (!id) {
			return fail(400, { error: 'Missing report id.' });
		}

		const res = await fetch(
			`${cfg.base}/api/maintenance/failed-reports/${encodeURIComponent(id)}`,
			{
				method: 'DELETE',
				headers: cfg.headers
			}
		);

		if (!res.ok) {
			const text = await res.text().catch(() => '');

			console.error('[deleteFailedReport] poultry error', {
				status: res.status,
				body: text.slice(0, 500)
			});

			return fail(res.status === 401 ? 502 : res.status, {
				error: extractError(text) ?? 'Could not delete the report.'
			});
		}

		return { success: true };
	}
};
