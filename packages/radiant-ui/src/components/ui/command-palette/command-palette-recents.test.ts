import { afterEach, describe, expect, it, vi } from 'vitest';
import { addRecent, isJsonValue, readRecents, writeRecents } from './command-palette-recents';

class Plain {
	value = 1;
}

describe('isJsonValue', () => {
	const cycle: Record<string, unknown> = {};
	cycle.self = cycle;
	const sparse = new Array<number>(3);
	sparse[0] = 1;
	sparse[2] = 3;
	const thrower = {
		get boom(): number {
			throw new Error('boom');
		},
	};
	let deep: unknown = 1;
	for (let depth = 0; depth < 20000; depth += 1) {
		deep = [deep];
	}

	it.for([
		['null', null],
		['true', true],
		['a finite number', -1.5],
		['a string', 'text'],
		['an empty array', []],
		['nested arrays and objects', { a: [1, { b: null }], c: 'd' }],
		['an object without a prototype', Object.assign(Object.create(null), { a: 1 })],
		['the same object twice, not as a cycle', (() => ({ a: { x: 1 }, b: { x: 1 } }))()],
	] as const)('accepts %s', ([, value]) => {
		expect(isJsonValue(value)).toBe(true);
	});

	it.for([
		['undefined', undefined],
		['a function', () => 1],
		['a symbol', Symbol('s')],
		['a bigint', 1n],
		['NaN', Number.NaN],
		['Infinity', Number.POSITIVE_INFINITY],
		['a class instance', new Plain()],
		['a Date', new Date(0)],
		['a Map', new Map()],
		['a cycle', cycle],
		['a sparse array', sparse],
		['an undefined array entry', [undefined]],
		['an undefined property', { a: undefined }],
		['a symbol key', { [Symbol('k')]: 1 }],
		['a throwing getter', thrower],
		['a structure too deep to walk', deep],
	] as const)('rejects %s', ([, value]) => {
		expect(isJsonValue(value)).toBe(false);
	});

	it('accepts exactly what a JSON round trip gives back unchanged', () => {
		const value = { a: [1, 'two', null, { b: false }] };

		expect(JSON.parse(JSON.stringify(value))).toEqual(value);
		expect(isJsonValue(value)).toBe(true);
	});
});

describe('recents and data', () => {
	const KEY = 'recents-unit-test';

	afterEach(() => {
		vi.restoreAllMocks();
		localStorage.clear();
	});

	it('keeps JSON data on the stored recent', () => {
		const [stored] = addRecent([], { id: 'a', label: 'A', data: { run: 'open', args: [1, 2] } }, 5);

		expect(stored.data).toEqual({ run: 'open', args: [1, 2] });
	});

	it('leaves data out, and keeps the item, when it is not JSON', () => {
		const item = { id: 'a', label: 'A', href: '/a' };

		for (const data of [() => 1, new Plain(), Number.NaN, undefined]) {
			const [stored] = addRecent([], { ...item, data }, 5);
			expect(stored).toEqual(item);
			expect('data' in stored).toBe(false);
		}
	});

	it('round-trips data through storage', () => {
		const recents = addRecent([], { id: 'a', label: 'A', data: { n: 1, list: ['x', null, true] } }, 5);
		writeRecents(KEY, recents);

		expect(readRecents(KEY, 5)).toEqual([{ id: 'a', label: 'A', data: { n: 1, list: ['x', null, true] } }]);
	});

	it('keeps an entry and ignores its data when the stored data is not JSON', () => {
		vi.spyOn(JSON, 'parse').mockReturnValue([
			{ id: 'a', label: 'A', data: () => 1 },
			{ id: 'b', label: 'B', data: { ok: true } },
		]);
		localStorage.setItem(KEY, '[]');

		const recents = readRecents(KEY, 5);

		expect(recents.map((entry) => entry.id)).toEqual(['a', 'b']);
		expect('data' in recents[0]).toBe(false);
		expect(recents[1].data).toEqual({ ok: true });
	});

	it('reads stored data of any JSON shape, and still drops entries of the wrong shape', () => {
		localStorage.setItem(
			KEY,
			JSON.stringify([
				{ id: 'a', label: 'A', data: null },
				{ id: 'b', label: 'B', data: [1, 'x'] },
				{ id: '', label: 'no id', data: 1 },
				{ label: 'no id at all' },
			]),
		);

		expect(readRecents(KEY, 5)).toEqual([
			{ id: 'a', label: 'A', data: null },
			{ id: 'b', label: 'B', data: [1, 'x'] },
		]);
	});
});
