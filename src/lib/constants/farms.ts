// src/lib/constants/farms.ts
// src/lib/constants/farms.ts
export const FARM_OPTIONS = [
	'CAN-1',
	'CAN-2',
	'CAN-3',
	'CAN-4',
	'CAN-5',
	'CAN-6',
	'CAN-7',
	'CAN-8'
] as const;

export type FarmOption = (typeof FARM_OPTIONS)[number];
