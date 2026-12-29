// src/lib/server/services/joborder.services.ts
import { db } from '#lib/server/db/index.ts';
import {
	farmTasks,
	farmTaskRemarks,
	type FarmTask,
	type FarmTaskRemark,
	type NewFarmTask
} from '#lib/server/db/joborder.schema.ts';
import { defaultFilters, type JobOrderFilters } from '#lib/constants/joborder-filters.ts';
import type { AnyMySqlColumn } from 'drizzle-orm/mysql-core';
import {
	and,
	asc,
	desc,
	eq,
	gt,
	gte,
	inArray,
	isNotNull,
	isNull,
	like,
	lt,
	lte,
	ne,
	or,
	sql
} from 'drizzle-orm';

const filled = (col: AnyMySqlColumn) => ne(col, ''); // also leaves out NULL
const blank = (col: AnyMySqlColumn) => or(isNull(col), eq(col, ''));

function progressCondition(progress: string) {
	const t = farmTasks;
	const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());

	switch (progress) {
		case 'notStarted':
			return and(isNull(t.actlstartTime), isNull(t.actlendTime), ne(t.status, 'Complete'));
		case 'ongoing':
			return and(isNotNull(t.actlstartTime), isNull(t.actlendTime), ne(t.status, 'Complete'));
		case 'finished':
			return or(isNotNull(t.actlendTime), eq(t.status, 'Complete'));
		case 'overdue':
			return and(lt(t.endTime, today), isNull(t.actlendTime), ne(t.status, 'Complete'));
		case 'startedLate':
			return gt(t.actlstartTime, t.startTime);
		case 'finishedLate':
			return gt(t.actlendTime, t.endTime);
		case 'onTime':
			return lte(t.actlendTime, t.endTime);
	}
}

export async function getJobOrders(f: JobOrderFilters = defaultFilters()): Promise<FarmTask[]> {
	const t = farmTasks;
	const term = f.search.trim() ? `%${f.search.trim()}%` : '';
	const searchable = [
		t.farm,
		t.farmCode,
		t.task,
		t.mnlJoNo,
		t.joNo,
		t.notes,
		t.senderName,
		t.description,
		t.remarks
	];

	const ranges = [
		[t.date, f.from, f.to],
		[t.startTime, f.startFrom, f.startTo],
		[t.endTime, f.endFrom, f.endTo],
		[t.actlstartTime, f.actualStartFrom, f.actualStartTo],
		[t.actlendTime, f.actualEndFrom, f.actualEndTo],
		[t.submittedDate, f.submittedFrom, f.submittedTo]
	] as const;

	const joNumber = sql`cast(${t.joNo} as unsigned)`;
	const order = {
		oldest: [asc(t.date), asc(t.createdAt)],
		joDesc: [desc(joNumber)],
		joAsc: [asc(joNumber)],
		farm: [asc(t.farm), desc(t.date)],
		start: [desc(t.startTime), desc(t.date)]
	}[f.sort] ?? [desc(t.date), desc(t.createdAt)];

	return db
		.select()
		.from(t)
		.where(
			and(
				term ? or(...searchable.map((col) => like(col, term))) : undefined,
				f.status !== 'All' ? eq(t.status, f.status) : undefined,
				f.farm.length ? inArray(t.farm, f.farm) : undefined,
				f.requester.length ? inArray(t.senderName, f.requester) : undefined,
				f.source === 'requested' ? or(filled(t.senderId), filled(t.senderName)) : undefined,
				f.source === 'manual' ? and(blank(t.senderId), blank(t.senderName)) : undefined,
				f.joType === 'jo' ? filled(t.joNo) : undefined,
				f.joType === 'mnl' ? filled(t.mnlJoNo) : undefined,
				f.joType === 'noMnl' ? blank(t.mnlJoNo) : undefined,
				f.remarks === 'with' ? or(filled(t.remarks), filled(t.notes)) : undefined,
				f.remarks === 'without' ? and(blank(t.remarks), blank(t.notes)) : undefined,
				progressCondition(f.progress),
				...ranges.flatMap(([col, from, to]) => [
					from ? gte(col, from) : undefined,
					to ? lte(col, to) : undefined
				])
			)
		)
		.orderBy(...order);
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
	inProgress: number;
	complete: number;
}> {
	const rows = await db
		.select({ status: farmTasks.status, count: sql<number>`count(*)` })
		.from(farmTasks)
		.groupBy(farmTasks.status);

	let total = 0;
	let pending = 0;
	let inProgress = 0;
	let complete = 0;
	for (const r of rows) {
		const c = Number(r.count);
		total += c;
		if (r.status === 'Pending') pending = c;
		if (r.status === 'In Progress') inProgress = c;
		if (r.status === 'Complete') complete = c;
	}
	return { total, pending, inProgress, complete };
}

export async function getDistinctFarms(): Promise<string[]> {
	const rows = await db.selectDistinct({ farm: farmTasks.farm }).from(farmTasks);
	return rows.map((r) => r.farm).sort((a, b) => a.localeCompare(b));
}

export async function getRequesters(): Promise<string[]> {
	const rows = await db.selectDistinct({ name: farmTasks.senderName }).from(farmTasks);
	return rows.flatMap((r) => (r.name ? [r.name] : [])).sort((a, b) => a.localeCompare(b));
}

export async function getRemarkHistory(taskIds: string[]): Promise<FarmTaskRemark[]> {
	if (!taskIds.length) return [];
	return db
		.select()
		.from(farmTaskRemarks)
		.where(inArray(farmTaskRemarks.taskId, taskIds))
		.orderBy(asc(farmTaskRemarks.createdAt));
}

// FIX: never overwrite farmTasks.remarks — it holds the original requester
// remark (or admin's initial notes). Follow-up messages live in farmTaskRemarks.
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
			.set({ ...fields, updatedAt: new Date() })
			.where(eq(farmTasks.id, taskId));
		if (message) await tx.insert(farmTaskRemarks).values({ taskId, authorName, message });
	});
}

export async function getProposalsBySender(senderId: string): Promise<FarmTask[]> {
	return db
		.select()
		.from(farmTasks)
		.where(eq(farmTasks.senderId, senderId))
		.orderBy(desc(farmTasks.createdAt));
}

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
	actlstartTime: string | null;
	actlendTime: string | null;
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
		endTime: r.endTime,
		actlstartTime: r.actlstartTime,
		actlendTime: r.actlendTime
	};
}
