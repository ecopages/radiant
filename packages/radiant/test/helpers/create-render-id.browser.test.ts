import { createRenderId } from '@ecopages/radiant/helpers/create-render-id';
import { afterEach, describe, expect, test, vi } from 'vitest';

describe('createRenderId (browser)', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	test('returns an id of its own each time, which a selector can name as it is', () => {
		const ids = Array.from({ length: 50 }, () => createRenderId());

		expect(new Set(ids).size).toBe(50);
		for (const id of ids) expect(() => document.querySelector(`#${id}`)).not.toThrow();
	});

	test('works on an HTTP origin, which has no crypto.randomUUID', () => {
		vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });

		expect(createRenderId()).toMatch(/^[a-z][0-9a-f]{32}$/);
	});
});
