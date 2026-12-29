// src/lib/constants/joborder-filters.ts
export const DATE_FILTERS = [
	{ label: 'Job date', from: 'from', to: 'to' },
	{ label: 'Start', from: 'startFrom', to: 'startTo' },
	{ label: 'End', from: 'endFrom', to: 'endTo' },
	{ label: 'Actual start', from: 'actualStartFrom', to: 'actualStartTo' },
	{ label: 'Actual end', from: 'actualEndFrom', to: 'actualEndTo' },
	{ label: 'Submitted', from: 'submittedFrom', to: 'submittedTo' }
] as const;

type DateKey = (typeof DATE_FILTERS)[number]['from' | 'to'];

export type JobOrderFilters = Record<DateKey, string> & {
	search: string;
	status: string;
	farm: string[];
	requester: string[];
	source: string;
	joType: string;
	progress: string;
	remarks: string;
	sort: string;
};

export const defaultFilters = (): JobOrderFilters => ({
	search: '',
	status: 'All',
	farm: [],
	requester: [],
	source: 'All',
	joType: 'All',
	progress: 'All',
	remarks: 'All',
	sort: 'newest',
	from: '',
	to: '',
	startFrom: '',
	startTo: '',
	endFrom: '',
	endTo: '',
	actualStartFrom: '',
	actualStartTo: '',
	actualEndFrom: '',
	actualEndTo: '',
	submittedFrom: '',
	submittedTo: ''
});

export function readFilters(params: URLSearchParams): JobOrderFilters {
	const f = defaultFilters();
	const out = f as Record<string, string | string[]>;
	const dateKeys: string[] = DATE_FILTERS.flatMap((d) => [d.from, d.to]);

	for (const key of Object.keys(f)) {
		if (Array.isArray(out[key])) out[key] = params.getAll(key);
		else {
			const value = params.get(key);
			if (!value || (dateKeys.includes(key) && !/^\d{4}-\d{2}-\d{2}$/.test(value))) continue;
			out[key] = value;
		}
	}
	return f;
}

export function writeFilters(f: JobOrderFilters): URLSearchParams {
	const defaults = defaultFilters() as Record<string, string | string[]>;
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(f)) {
		if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
		else if (value && value !== defaults[key]) params.set(key, value);
	}
	return params;
}
