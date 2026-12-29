// src/routes/(admin)/admin/job-orders/+page.server.ts
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { jobOrderSchema } from '#lib/server/db/joborder.validation.ts';
import {
	createJobOrder,
	updateJobOrder,
	deleteJobOrder,
	getJobOrders,
	getJobOrderById,
	getJobOrderStats,
	getRemarkHistory,
	addFollowUp
} from '#lib/server/services/joborder.services.ts';
import type { NewFarmTask } from '#lib/server/db/joborder.schema.ts';

export const load: PageServerLoad = async ({ url }) => {
	const param = (key: string, fallback = '') => url.searchParams.get(key) ?? fallback;

	const filters = {
		search: param('search'),
		status: param('status', 'All'),
		farm: param('farm', 'All'),
		date: param('date'),
		from: param('from'),
		to: param('to'),
		joType: param('joType', 'All'),
		sort: param('sort', 'newest')
	};

	// A single picked date overrides the from/to range
	const [tasks, stats] = await Promise.all([
		getJobOrders({
			...filters,
			from: filters.date || filters.from,
			to: filters.date || filters.to
		}),
		getJobOrderStats()
	]);

	const history = await getRemarkHistory(tasks.map((t) => t.id));

	return {
		tasks: tasks.map((t) => ({ ...t, history: history.filter((h) => h.taskId === t.id) })),
		stats,
		filters
	};
};

function parseFormData(formData: FormData): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [k, v] of formData.entries()) {
		if (typeof v === 'string') out[k] = v;
	}
	return out;
}

function toNewFarmTask(data: ReturnType<typeof jobOrderSchema.parse>): NewFarmTask {
	return {
		date: data.date,
		farm: data.farm,
		task: data.task,
		mnlJoNo: data.mnlJoNo || null,
		joNo: data.joNo || null,
		startTime: data.startTime || null,
		endTime: data.endTime || null,
		status: data.status,
		notes: data.notes || null,
		actlstartTime: data.actlstartTime || null,
		actlendTime: data.actlendTime || null
	};
}

// Job orders requested from the validator app are locked
async function isRequested(id: string) {
	const task = await getJobOrderById(id);
	return !!(task?.senderId || task?.senderName);
}

export const actions: Actions = {
	create: async ({ request }) => {
		const raw = parseFormData(await request.formData());
		const parsed = jobOrderSchema.safeParse(raw);
		if (!parsed.success) {
			return fail(400, {
				errors: parsed.error.flatten().fieldErrors,
				data: raw,
				message: 'Please fix the highlighted fields'
			});
		}
		try {
			await createJobOrder(toNewFarmTask(parsed.data));
			return { success: true, message: 'Job order created successfully' };
		} catch (err) {
			console.error('[createJobOrder]', err);
			return fail(500, { message: 'Failed to create job order' });
		}
	},

	update: async ({ request }) => {
		const raw = parseFormData(await request.formData());
		const id = raw.id;
		if (!id) return fail(400, { message: 'Missing job order ID' });

		const parsed = jobOrderSchema.safeParse(raw);
		if (!parsed.success) {
			return fail(400, {
				errors: parsed.error.flatten().fieldErrors,
				data: raw,
				message: 'Please fix the highlighted fields'
			});
		}
		try {
			if (await isRequested(id)) {
				return fail(403, { message: 'Requested job orders cannot be edited' });
			}
			await updateJobOrder(id, toNewFarmTask(parsed.data));
			return { success: true, message: 'Job order updated' };
		} catch (err) {
			console.error('[updateJobOrder]', err);
			return fail(500, { message: 'Failed to update job order' });
		}
	},

	delete: async ({ request }) => {
		const raw = parseFormData(await request.formData());
		const id = raw.id;
		if (!id) return fail(400, { message: 'Missing job order ID' });
		try {
			if (await isRequested(id)) {
				return fail(403, { message: 'Requested job orders cannot be deleted' });
			}
			await deleteJobOrder(id);
			return { success: true, message: 'Job order deleted' };
		} catch (err) {
			console.error('[deleteJobOrder]', err);
			return fail(500, { message: 'Failed to delete job order' });
		}
	},

	followUp: async ({ request, locals }) => {
		const raw = parseFormData(await request.formData());
		const id = raw.id;
		const status = raw.status;
		const message = raw.message?.trim() ?? '';

		if (!id) return fail(400, { message: 'Missing job order ID' });
		if (status !== 'Pending' && status !== 'Complete') {
			return fail(400, { message: 'Invalid status' });
		}
		if (message.length > 2000) return fail(400, { message: 'Remarks are too long' });

		const dates = jobOrderSchema
			.pick({ startTime: true, endTime: true, actlstartTime: true, actlendTime: true })
			.safeParse(raw);
		if (!dates.success) return fail(400, { message: 'Use a valid date' });
		const startTime = dates.data.startTime || null;
		const endTime = dates.data.endTime || null;
		const actlstartTime = dates.data.actlstartTime || null;
		const actlendTime = dates.data.actlendTime || null;
		if (startTime && endTime && endTime < startTime) {
			return fail(400, { message: 'End date cannot be before the start date' });
		}
		if (actlstartTime && actlendTime && actlendTime < actlstartTime) {
			return fail(400, { message: 'Actual end date cannot be before the actual start date' });
		}

		const mnl = jobOrderSchema.pick({ mnlJoNo: true }).safeParse(raw);
		if (!mnl.success) return fail(400, { message: 'MNL JO# must be numbers only' });
		const mnlJoNo = mnl.data.mnlJoNo || null;

		try {
			if (!(await isRequested(id))) return fail(404, { message: 'Requested job order not found' });
			await addFollowUp(id, {
				status,
				startTime,
				endTime,
				actlstartTime,
				actlendTime,
				mnlJoNo,
				message,
				authorName: locals.user?.name ?? 'Admin'
			});
			return { success: true, message: 'Job order updated' };
		} catch (err) {
			console.error('[followUp]', err);
			return fail(500, { message: 'Failed to update job order' });
		}
	},

	toggleStatus: async ({ request }) => {
		const raw = parseFormData(await request.formData());
		const id = raw.id;
		if (!id) return fail(400, { message: 'Missing ID' });
		try {
			const current = await getJobOrderById(id);
			if (!current) return fail(404, { message: 'Job order not found' });
			const next = current.status === 'Complete' ? 'Pending' : 'Complete';
			await updateJobOrder(id, { status: next });
			return { success: true, message: `Marked as ${next}` };
		} catch (err) {
			console.error('[toggleStatus]', err);
			return fail(500, { message: 'Failed to update status' });
		}
	}
};
