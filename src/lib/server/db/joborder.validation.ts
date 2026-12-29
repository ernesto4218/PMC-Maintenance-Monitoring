// src/lib/server/db/joborder.validation.ts
import { z } from 'zod';

const dateValue = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date');
const optionalDate = dateValue.or(z.literal('')).optional();
const optionalNumber = z.string().regex(/^\d*$/, 'Numbers only').max(50).optional();

export const jobOrderSchema = z.object({
	date: dateValue,
	farm: z.string().min(1, 'Farm is required').max(100),
	task: z.string().trim().min(1, 'Task is required').max(255),
	mnlJoNo: optionalNumber,
	joNo: optionalNumber,
	startTime: optionalDate,
	endTime: optionalDate,
	actlstartTime: optionalDate,
	actlendTime: optionalDate,
	status: z.enum(['Pending', 'In Progress', 'Complete']).default('Pending'),
	notes: z.string().optional()
});
