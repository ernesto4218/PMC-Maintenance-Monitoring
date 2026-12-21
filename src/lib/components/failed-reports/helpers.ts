// src/lib/components/failed-reports/helpers.ts
import {
	DateFormatter,
	getLocalTimeZone,
	parseDate,
	type DateValue
} from '@internationalized/date';

export type StatusFilter = 'all' | 'no' | 'partial' | 'yes';
export type SortKey = 'date' | 'auditDate' | 'category';
export type SortDir = 'asc' | 'desc';
export type FarmById = Record<string, any>;

const df = new DateFormatter('en-US', { dateStyle: 'medium' });

export function toDateValue(s: string | Date | null | undefined): DateValue | undefined {
	if (!s) return undefined;
	if (s instanceof Date) {
		if (Number.isNaN(s.getTime())) return undefined;
		return parseDate(s.toISOString().slice(0, 10));
	}
	try {
		return parseDate(s);
	} catch {
		try {
			const d = new Date(s);
			if (Number.isNaN(d.getTime())) return undefined;
			return parseDate(d.toISOString().slice(0, 10));
		} catch {
			return undefined;
		}
	}
}

export function formatDate(s: string | Date | null | undefined): string {
	const v = toDateValue(s);
	return v ? df.format(v.toDate(getLocalTimeZone())) : '—';
}

export function getTime(s: string | Date | null | undefined): number {
	if (!s) return 0;
	if (s instanceof Date) return s.getTime();
	const d = new Date(s);
	return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

export function farmLabel(farmById: FarmById, id: string | null | undefined): string {
	if (!id) return '—';
	const f = farmById[id];
	if (!f) return 'Unknown farm';
	return f.code ? `${f.name} · ${f.code}` : f.name;
}

export function farmAddress(farmById: FarmById, id: string | null | undefined): string {
	if (!id) return '';
	return farmById[id]?.address ?? '';
}

export function correctedLabel(v: string): string {
	return v === 'yes' ? 'Corrected' : v === 'partial' ? 'Partial' : 'Open';
}

export function correctedClass(v: string): string {
	return v === 'yes'
		? 'bg-green-50 text-green-700 ring-green-200'
		: v === 'partial'
			? 'bg-amber-50 text-amber-700 ring-amber-200'
			: 'bg-red-50 text-red-700 ring-red-200';
}

export function shortRef(id: string): string {
	return `#${id.slice(0, 6).toUpperCase()}`;
}

export function ageInfo(dateStr: string | null | undefined): { label: string; cls: string } {
	const t = getTime(dateStr);
	if (!t) return { label: '—', cls: 'bg-gray-50 text-gray-500 ring-gray-200' };
	const days = Math.floor((Date.now() - t) / 86400000);
	if (days < 0)
		return { label: `in ${Math.abs(days)}d`, cls: 'bg-blue-50 text-blue-700 ring-blue-200' };
	if (days === 0) return { label: 'Today', cls: 'bg-green-50 text-green-700 ring-green-200' };
	if (days <= 3) return { label: `${days}d ago`, cls: 'bg-amber-50 text-amber-700 ring-amber-200' };
	if (days <= 7)
		return { label: `${days}d ago`, cls: 'bg-orange-50 text-orange-700 ring-orange-200' };
	if (days <= 30) return { label: `${days}d ago`, cls: 'bg-red-50 text-red-700 ring-red-200' };
	return { label: `${Math.floor(days / 30)}mo ago`, cls: 'bg-red-50 text-red-700 ring-red-200' };
}
