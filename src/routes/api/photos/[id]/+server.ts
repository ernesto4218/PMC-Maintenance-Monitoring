// src/routes/api/photos/[id]/+server.ts
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { POULTRY_API_KEY, POULTRY_URL } from '$app/env/private';

const BASE = POULTRY_URL.replace(/\/+$/, '');

export const GET: RequestHandler = async ({ params, locals, fetch }) => {
	// 1. Only signed-in maintenance users may fetch photos
	if (!locals.user) throw error(401, 'Not signed in');

	// 2. Ask poultry for the file using the server-side key
	let res: Response;
	try {
		res = await fetch(`${BASE}/api/photos/${encodeURIComponent(params.id)}/file`, {
			headers: { 'x-api-key': POULTRY_API_KEY }
		});
	} catch (err) {
		console.error('Photo proxy: poultry unreachable', err);
		throw error(502, 'Could not reach photo service');
	}

	if (res.status === 404) throw error(404, 'Photo not found');
	if (!res.ok) {
		console.error('Photo proxy: poultry returned', res.status);
		throw error(502, 'Photo service error');
	}

	// 3. Stream the bytes straight through, preserving content headers
	const headers = new Headers();
	const ct = res.headers.get('content-type');
	const cd = res.headers.get('content-disposition');
	if (ct) headers.set('Content-Type', ct);
	if (cd) headers.set('Content-Disposition', cd);
	headers.set('Cache-Control', 'private, max-age=3600');

	return new Response(res.body, { status: 200, headers });
};
