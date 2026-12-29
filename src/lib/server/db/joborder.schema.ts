// src/lib/server/db/joborder.schema.ts
import { mysqlTable, date, varchar, text, timestamp, json } from 'drizzle-orm/mysql-core';

export const farmTasks = mysqlTable('farm_tasks', {
	id: varchar('id', { length: 36 })
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	date: date('date', { mode: 'string' }).notNull(),
	farm: varchar('farm', { length: 100 }).notNull(),
	task: varchar('task', { length: 255 }).notNull(),
	mnlJoNo: varchar('mnl_jo_no', { length: 50 }),
	joNo: varchar('jo_no', { length: 50 }).unique('farm_tasks_jo_no_unique'),
	startTime: date('start_time', { mode: 'string' }),
	endTime: date('end_time', { mode: 'string' }),
	actlstartTime: date('actual_start_time', { mode: 'string' }),
	actlendTime: date('actual_end_time', { mode: 'string' }),
	status: varchar('status', { length: 30 }).notNull().default('Pending'),
	notes: text('notes'),
	// Filled only for tasks that came from a validator proposal
	senderId: varchar('sender_id', { length: 36 }),
	senderName: varchar('sender_name', { length: 255 }),
	submittedBy: varchar('submitted_by', { length: 36 }),
	submittedDate: date('submitted_date', { mode: 'string' }),
	farmId: varchar('farm_id', { length: 36 }),
	farmCode: varchar('farm_code', { length: 50 }),
	description: text('description'),
	remarks: text('remarks'),
	payload: json('payload'), // the request body as received
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow()
});

// One row for every remark an admin adds to a requested job order
export const farmTaskRemarks = mysqlTable('farm_task_remarks', {
	id: varchar('id', { length: 36 })
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	taskId: varchar('task_id', { length: 36 }).notNull(),
	authorName: varchar('author_name', { length: 255 }).notNull(),
	message: text('message').notNull(),
	createdAt: timestamp('created_at').notNull().defaultNow()
});

export type FarmTaskRemark = typeof farmTaskRemarks.$inferSelect;
export type FarmTask = typeof farmTasks.$inferSelect;
export type NewFarmTask = typeof farmTasks.$inferInsert;
