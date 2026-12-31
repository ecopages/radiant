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

test.each([
	['a State read directly', (source: State<{ count: number }>) => source],
	[
		'a wrapped source',
		(source: State<{ count: number }>) => ({
			get: () => source.get(),
			subscribe: (notify: (value: { count: number }) => void) => source.subscribe(notify),
		}),
	],
])('a projected binding over %s follows a value mutated in place', (_name, wrap) => {
	const source = new State({ count: 1 }, { equals: () => false });
	const projected = adaptReactiveStateToJsxBinding(wrap(source)).map((value) => value.count);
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
