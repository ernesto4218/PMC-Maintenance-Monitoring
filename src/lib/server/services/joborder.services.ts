// src/lib/server/services/joborder.services.ts
import { db } from '#lib/server/db/index.ts';
import {
	farmTasks,
	farmTaskRemarks,
	type FarmTask,
	type FarmTaskRemark,
	type NewFarmTask
} from '#lib/server/db/joborder.schema.ts';
import { and, asc, desc, eq, gte, inArray, like, lte, ne, or, sql } from 'drizzle-orm';

export type JobOrderFilters = {
	search?: string;
	status?: string;
	farm?: string;
	from?: string;
	to?: string;
	joType?: string;
	sort?: string;
};

export async function getJobOrders(f: JobOrderFilters = {}): Promise<FarmTask[]> {
	const term = f.search?.trim() ? `%${f.search.trim()}%` : '';
	const order = f.sort === 'oldest' ? asc : desc;

	return db
		.select()
		.from(farmTasks)
		.where(
			and(
				term
					? or(
							like(farmTasks.farm, term),
							like(farmTasks.task, term),
							like(farmTasks.mnlJoNo, term),
							like(farmTasks.joNo, term),
							like(farmTasks.notes, term),
							like(farmTasks.senderName, term),
							like(farmTasks.description, term),
							like(farmTasks.remarks, term)
						)
					: undefined,
				f.status && f.status !== 'All' ? eq(farmTasks.status, f.status) : undefined,
				f.farm && f.farm !== 'All' ? eq(farmTasks.farm, f.farm) : undefined,
				f.from ? gte(farmTasks.date, f.from) : undefined,
				f.to ? lte(farmTasks.date, f.to) : undefined,
				// ne() also leaves out NULL values
				f.joType === 'jo' ? ne(farmTasks.joNo, '') : undefined,
				f.joType === 'mnl' ? ne(farmTasks.mnlJoNo, '') : undefined
			)
		)
		.orderBy(order(farmTasks.date), order(farmTasks.createdAt));
}

export async function getJobOrderById(id: string): Promise<FarmTask | undefined> {
	const rows = await db.select().from(farmTasks).where(eq(farmTasks.id, id)).limit(1);
	return rows[0];
}

async function nextJoNo(): Promise<string> {
	const [row] = await db
		.select({ max: sql<number>`coalesce(max(cast(${farmTasks.joNo} as unsigned)), 0)` })
		.from(farmTasks);
	return String(Number(row.max) + 1);
}

export async function createJobOrder(data: NewFarmTask): Promise<FarmTask> {
	const id = data.id ?? crypto.randomUUID();

	// If two people save at once, the unique index rejects one, so retry
	for (let attempt = 1; ; attempt++) {
		try {
			await db.insert(farmTasks).values({ ...data, id, joNo: await nextJoNo() });
			break;
		} catch (err: any) {
			const code = err?.code ?? err?.cause?.code;
			if (code !== 'ER_DUP_ENTRY' || attempt >= 5) throw err;
		}
	}

	const rows = await db.select().from(farmTasks).where(eq(farmTasks.id, id)).limit(1);
	return rows[0];
}

export async function updateJobOrder(id: string, data: Partial<NewFarmTask>): Promise<FarmTask> {
	// id and JO# never change after creation
	const { id: _id, joNo: _joNo, ...safe } = data;
	await db
		.update(farmTasks)
		.set({ ...safe, updatedAt: new Date() })
		.where(eq(farmTasks.id, id));
	const rows = await db.select().from(farmTasks).where(eq(farmTasks.id, id)).limit(1);
	return rows[0];
}

export async function deleteJobOrder(id: string): Promise<void> {
	await db.delete(farmTasks).where(eq(farmTasks.id, id));
}

export async function getJobOrderStats(): Promise<{
	total: number;
	pending: number;
	complete: number;
}> {
	const rows = await db
		.select({ status: farmTasks.status, count: sql<number>`count(*)` })
		.from(farmTasks)
		.groupBy(farmTasks.status);

	let total = 0;
	let pending = 0;
	let complete = 0;
	for (const r of rows) {
		const c = Number(r.count);
		total += c;
		if (r.status === 'Pending') pending = c;
		if (r.status === 'Complete') complete = c;
	}
	return { total, pending, complete };
}

export async function getDistinctFarms(): Promise<string[]> {
	const rows = await db.selectDistinct({ farm: farmTasks.farm }).from(farmTasks);
	return rows.map((r) => r.farm).sort((a, b) => a.localeCompare(b));
}

export async function getRemarkHistory(taskIds: string[]): Promise<FarmTaskRemark[]> {
	if (!taskIds.length) return [];
	return db
		.select()
		.from(farmTaskRemarks)
		.where(inArray(farmTaskRemarks.taskId, taskIds))
		.orderBy(asc(farmTaskRemarks.createdAt));
}

// Changes only the status, dates, MNL JO# and remarks, and keeps each remark in the history
// Changes only the status, dates, MNL JO# and remarks, and keeps each remark in the history
export async function addFollowUp(
	taskId: string,
	data: {
		status: string;
		startTime: string | null;
		endTime: string | null;
		actlstartTime: string | null;
		actlendTime: string | null;
		mnlJoNo: string | null;
		message: string;
		authorName: string;
	}
): Promise<void> {
	const { message, authorName, ...fields } = data;
	await db.transaction(async (tx) => {
		await tx
			.update(farmTasks)
			.set({
				...fields,
				...(message && { remarks: message }),
				updatedAt: new Date()
			})
			.where(eq(farmTasks.id, taskId));
		if (message) await tx.insert(farmTaskRemarks).values({ taskId, authorName, message });
	});
}

// ─────────────────────────────────────────────────────────────────────────────
// NEW — read-back for the poultry validator page
// ─────────────────────────────────────────────────────────────────────────────

/** All proposals submitted by one validator, newest first. */
export async function getProposalsBySender(senderId: string): Promise<FarmTask[]> {
	return db
		.select()
		.from(farmTasks)
		.where(eq(farmTasks.senderId, senderId))
		.orderBy(desc(farmTasks.createdAt));
}

/** The shape poultry's Table.svelte expects. Keep in sync with Proposal there. */
export type PoultryProposal = {
	id: string;
	date: string;
	proposedDate: string;
	farm: string;
	task: string;
	description: string;
	remarks: string;
	status: string;
	joNo: string | null;
	mnlJoNo: string;
	startTime: string | null;
	endTime: string | null;
};

export function toPoultryProposal(r: FarmTask): PoultryProposal {
	return {
		id: r.id,
		date: r.submittedDate ?? r.createdAt.toISOString().slice(0, 10),
		proposedDate: r.date,
		farm: r.farm,
		task: r.task,
		description: r.description ?? '',
		remarks: r.remarks ?? '',
		status: r.status,
		joNo: r.joNo,
		mnlJoNo: r.mnlJoNo ?? '',
		startTime: r.startTime,
		endTime: r.endTime
	};
}
