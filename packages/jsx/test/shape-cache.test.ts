import { describe, expect, test } from 'vitest';
import { getCachedByShape } from '../src/shape-cache.ts';

describe('getCachedByShape', () => {
	test('creates a value once per key and returns it on later calls', () => {
		const cache = new Map<string, number>();
		let created = 0;
		const create = () => ++created;

		expect(getCachedByShape(cache, 'a', 2, create)).toBe(1);
		expect(getCachedByShape(cache, 'a', 2, create)).toBe(1);
		expect(created).toBe(1);
	});

	test('evicts the least recently used key beyond the cap, counting a hit as a use', () => {
		const cache = new Map<string, string>();

		getCachedByShape(cache, 'a', 2, () => 'a');
		getCachedByShape(cache, 'b', 2, () => 'b');
		getCachedByShape(cache, 'a', 2, () => 'a again');
		getCachedByShape(cache, 'c', 2, () => 'c');

		expect([...cache.keys()]).toEqual(['a', 'c']);
		expect(cache.get('a')).toBe('a');
	});

	test('reorders hits only once the cache is more than half full', () => {
		const cache = new Map<string, string>();
		const read = (key: string) => getCachedByShape(cache, key, 4, () => key);

		read('a');
		read('b');
		read('a');
		expect([...cache.keys()]).toEqual(['a', 'b']);

		read('c');
		read('a');
		read('d');
		read('e');
		expect([...cache.keys()]).toEqual(['c', 'a', 'd', 'e']);
	});

	test('a cached undefined is a hit', () => {
		const cache = new Map<string, string | undefined>();
		let created = 0;

		getCachedByShape(cache, 'a', 2, () => (created++, undefined));
		getCachedByShape(cache, 'b', 2, () => 'b');
		getCachedByShape(cache, 'a', 2, () => (created++, undefined));
		getCachedByShape(cache, 'c', 2, () => 'c');

		expect(created).toBe(1);
		expect([...cache.keys()]).toEqual(['a', 'c']);
	});
});
