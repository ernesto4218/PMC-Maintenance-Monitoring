// src/lib/server/poultry.ts
import { POULTRY_URL, POULTRY_API_KEY } from '$app/env/private';

export type PoultryConfig = {
	base: string;
	headers: Record<string, string>;
};

/**
 * Reads POULTRY_* inside the request — never at module scope — so a
 * missing value throws loudly instead of silently sending `x-api-key: undefined`.
 */
export function poultryConfig(): PoultryConfig {
	const base = POULTRY_URL?.replace(/\/+$/, '');
	const key = POULTRY_API_KEY;

	if (!base) {
		throw new Error('[poultry] POULTRY_URL is not set in the runtime environment.');
	}
	if (!key) {
		throw new Error('[poultry] POULTRY_API_KEY is not set in the runtime environment.');
	}

	return {
		base,
		headers: {
			'x-api-key': key,
			Accept: 'application/json'
		}
	};
}

/** For endpoints that receive a call from Poultry and validate the incoming key. */
export function poultryApiKey(): string {
	const key = POULTRY_API_KEY;
	if (!key) {
		throw new Error('[poultry] POULTRY_API_KEY is not set in the runtime environment.');
	}
	return key;
}

/** Validates an incoming `x-api-key` header. Never throws. */
export function isAuthorizedPoultryRequest(request: Request): boolean {
	const incoming = request.headers.get('x-api-key');
	if (!incoming) return false;
	try {
		return incoming === poultryApiKey();
	} catch {
		return false;
	}
}
