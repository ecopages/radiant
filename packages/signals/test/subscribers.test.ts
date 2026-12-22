import { describe, expect, test } from 'vitest';
import { computed, state } from '../index';

describe('subscribers of one signal', () => {
	test('a subscriber added by the only subscriber receives the same change', () => {
		const source = state(0);
		const calls: string[] = [];
		source.subscribe((value) => {
			calls.push(`first ${value}`);
			if (value === 1) source.subscribe((next) => calls.push(`second ${next}`));
		});

		source.set(1);
		expect(calls).toEqual(['first 1', 'second 1']);
		source.set(2);
		expect(calls).toEqual(['first 1', 'second 1', 'first 2', 'second 2']);
	});

	test('a subscriber that replaces itself hands the same change on', () => {
		const source = state(0);
		const calls: string[] = [];
		const unsubscribe = source.subscribe((value) => {
			calls.push(`first ${value}`);
			unsubscribe();
			source.subscribe((next) => calls.push(`second ${next}`));
		});

		source.set(1);
		source.set(2);
		expect(calls).toEqual(['first 1', 'second 1', 'second 2']);
	});

	test('one function subscribed twice is called once, and one unsubscribe ends it', () => {
		const source = state(0);
		const calls: number[] = [];
		const listen = (value: number) => calls.push(value);
		const unsubscribe = source.subscribe(listen);
		source.subscribe(listen);

		source.set(1);
		unsubscribe();
		source.set(2);
		expect(calls).toEqual([1]);
	});

	test('a subscriber removed by an earlier one is not called', () => {
		const source = state(0);
		const calls: string[] = [];
		let unsubscribeSecond = () => {};
		source.subscribe(() => {
			calls.push('first');
			unsubscribeSecond();
		});
		unsubscribeSecond = source.subscribe(() => calls.push('second'));

		source.set(1);
		expect(calls).toEqual(['first']);
	});
});

test('a computed subscribed again after its last subscriber left follows the dependencies it has by then', () => {
	const useLeft = state(true);
	const left = state('left');
	const right = state('right');
	const side = computed(() => (useLeft.get() ? left.get() : right.get()));
	const calls: string[] = [];

	side.subscribe(() => {})();
	useLeft.set(false);
	side.subscribe((value) => calls.push(value));
	left.set('ignored');
	right.set('changed');
	useLeft.set(true);
	expect(calls).toEqual(['changed', 'ignored']);
});
