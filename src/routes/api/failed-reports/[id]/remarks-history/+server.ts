// src/routes/api/failed-reports/[id]/remarks-history/+server.ts
import { json, error } from '@sveltejs/kit';
import { POULTRY_API_KEY, POULTRY_URL } from '$app/env/private';
import type { RequestHandler } from './$types';

const BASE = POULTRY_URL.replace(/\/+$/, '');
const HEADERS = {
	'x-api-key': POULTRY_API_KEY,
	Accept: 'application/json'
} as const;

export const GET: RequestHandler = async ({ params, locals }) => {
	// TODO: replace with your actual auth guard
	// if (!locals.user) throw error(401, 'Unauthorized');

	if (!POULTRY_API_KEY) {
		throw error(502, 'Poultry API key is not configured.');
	}

	const res = await fetch(
		`${BASE}/api/maintenance/failed-reports/${encodeURIComponent(params.id)}/remarks-history`,
		{ headers: HEADERS }
	);

	if (res.status === 404) {
		// Either the report doesn't exist, or poultry hasn't exposed the endpoint yet.
		return json({ history: [], endpointMissing: true }, { status: 200 });
	}

	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw error(
			res.status === 401 ? 502 : res.status,
			body.error ?? 'Could not load remarks history.'
		);
	}

	const data = await res.json();
	return json({ history: data.history ?? [] });
};
