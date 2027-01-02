import { State } from '@ecopages/signals';
import { expect, test } from 'vitest';
import { adaptReactiveStateToJsxBinding } from '../../src/core/reactive-binding-adapter';

test('member bindings follow a non-tracking subscribable source', () => {
	let current = { count: 1 };
	const listeners = new Set<(value: typeof current) => void>();
	const binding = adaptReactiveStateToJsxBinding({
		get: () => current,
		subscribe: (listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	});
	const seen: number[] = [];
	const unsubscribe = binding.count.subscribe((value) => seen.push(value));
	current = { count: 2 };
	for (const listener of listeners) listener(current);
	expect(binding.count.getValue()).toBe(2);
	expect(seen).toEqual([2]);
	unsubscribe();
	expect(listeners.size).toBe(0);
	current = { count: 3 };
	expect(binding.count.getValue()).toBe(3);
});

test('a projected binding follows a value mutated in place', () => {
	const source = new State({ count: 1 }, { equals: () => false });
	const projected = adaptReactiveStateToJsxBinding({
		get: () => source.get(),
		subscribe: (notify) => source.subscribe(notify),
	}).map((value) => value.count);
	const seen: number[] = [];
	const unsubscribe = projected.subscribe((value) => seen.push(value));
	const value = source.get();

	value.count = 2;
	source.set(value);
	expect(seen).toEqual([2]);

	unsubscribe();
	value.count = 3;
	source.set(value);
	expect(seen).toEqual([2]);
	expect(projected.getValue()).toBe(3);
});

test('a projected binding projects once per change and subscribes to its source once, however many subscribers it has', () => {
	let current = 0;
	const listeners = new Set<(value: number) => void>();
	let projections = 0;
	const projected = adaptReactiveStateToJsxBinding({
		get: () => current,
		subscribe: (listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	}).map((value) => {
		projections += 1;
		return `${value}`;
	});
	const seen: string[] = [];
	const unsubscribes = Array.from({ length: 3 }, () => projected.subscribe((value) => seen.push(value)));
	expect(listeners.size).toBe(1);

	projections = 0;
	current = 1;
	for (const listener of listeners) listener(current);
	expect(projections).toBe(1);
	expect(seen).toEqual(['1', '1', '1']);

	unsubscribes[0]!();
	unsubscribes[0]!();
	expect(listeners.size).toBe(1);
	for (const unsubscribe of unsubscribes.slice(1)) unsubscribe();
	expect(listeners.size).toBe(0);

	current = 2;
	expect(projected.getValue()).toBe('2');
	const unsubscribe = projected.subscribe((value) => seen.push(value));
	current = 3;
	for (const listener of listeners) listener(current);
	expect(seen.at(-1)).toBe('3');
	unsubscribe();
	expect(listeners.size).toBe(0);
});
