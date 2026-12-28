// src/routes/api/validator/proposals/+server.ts
import { POULTRY_API_KEY } from '$app/env/private';
import { createHash, timingSafeEqual } from 'node:crypto';
import { error, json } from '@sveltejs/kit';
import { jobOrderSchema } from '#lib/server/db/joborder.validation.ts';
import {
	createJobOrder,
	getJobOrderById,
	getProposalsBySender,
	getRemarkHistory,
	toPoultryProposal
} from '#lib/server/services/joborder.services.ts';
import type { RequestHandler } from './$types';

const hash = (value: string) => createHash('sha256').update(value).digest();

// Non-empty string that fits the column
const isText = (v: unknown, max: number): v is string =>
	typeof v === 'string' && v.trim().length > 0 && v.length <= max;

const isDate = (v: unknown): v is string => isText(v, 10) && /^\d{4}-\d{2}-\d{2}$/.test(v);

// Optional fields: null if missing or too long (payload still has the original)
const opt = (v: unknown, max: number) => (isText(v, max) ? v : null);

export const POST: RequestHandler = async ({ request }) => {
	const key = request.headers.get('x-api-key') ?? '';

	if (!POULTRY_API_KEY || !timingSafeEqual(hash(key), hash(POULTRY_API_KEY))) {
		error(401, 'Unauthorized');
	}

	const p = await request.json().catch(() => null);

	if (!isText(p?.id, 36)) error(400, 'Missing or invalid proposal id.');

	// Same rules as the job order form
	const parsed = jobOrderSchema.safeParse({
		date: p.proposedDate,
		farm: p.farmname,
		task: p.task,
		status: 'Pending'
	});
	if (!parsed.success) error(400, parsed.error.issues[0].message);
	const job = parsed.data;

	const existing = await getJobOrderById(p.id);
	if (existing) return json({ received: true, joNo: existing.joNo });

	try {
		// The proposal is the farm task: one row holds both
		const jobOrder = await createJobOrder({
			...job,
			id: p.id,
			senderId: opt(p.senderID, 36),
			senderName: opt(p.senderName, 255),
			submittedBy: opt(p.submittedBy, 36),
			submittedDate: isDate(p.date) ? p.date : null,
			farmId: opt(p.farmId, 36),
			farmCode: opt(p.farmcode, 50),
			description: opt(p.description, 16000),
			remarks: opt(p.remarks, 16000),
			payload: p
		});

		return json({ received: true, joNo: jobOrder.joNo }, { status: 201 });
	} catch (err) {
		// The same proposal may have been saved by a parallel request
		const saved = await getJobOrderById(p.id);
		if (saved) return json({ received: true, joNo: saved.joNo });
		throw err;
	}
};

// NEW — the poultry validator page reads its submissions from here.
// GET /api/validator/proposals?senderId=<validator user id>
export const GET: RequestHandler = async ({ request, url }) => {
	const key = request.headers.get('x-api-key') ?? '';

	if (!POULTRY_API_KEY || !timingSafeEqual(hash(key), hash(POULTRY_API_KEY))) {
		error(401, 'Unauthorized');
	}

	const senderId = url.searchParams.get('senderId') ?? '';
	if (!isText(senderId, 36)) error(400, 'Missing or invalid senderId.');

	const rows = await getProposalsBySender(senderId);
	const history = await getRemarkHistory(rows.map((r) => r.id));

	// Group history by task so each proposal carries its own updates
	const byTask = new Map<string, typeof history>();
	for (const h of history) {
		const list = byTask.get(h.taskId) ?? [];
		list.push(h);
		byTask.set(h.taskId, list);
	}

	return json({
		proposals: rows.map((r) => ({
			...toPoultryProposal(r),
			history: byTask.get(r.id) ?? []
		}))
	});
};
