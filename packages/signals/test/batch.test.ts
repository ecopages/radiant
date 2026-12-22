import { describe, expect, test, vi } from 'vitest';
import { batch, computed, createStore, effect, state, subtle } from '../index';

describe('batch', () => {
	test('notifies each changed signal once, with its last value, when the callback returns', () => {
		const price = state(0);
		const seen: number[] = [];
		price.subscribe((value) => seen.push(value));

		const result = batch(() => {
			for (let tick = 1; tick <= 100; tick += 1) price.set(tick);
			expect(price.get()).toBe(100);
			expect(seen).toEqual([]);
			return 'done';
		});

		expect(result).toBe('done');
		expect(seen).toEqual([100]);
		price.set(101);
		expect(seen).toEqual([100, 101]);
	});

	test('a computed over two changed signals publishes once, and reads fresh inside the batch', () => {
		const first = state('Ada');
		const last = state('Byron');
		const name = computed(() => `${first.get()} ${last.get()}`);
		const seen: string[] = [];
		name.subscribe((value) => seen.push(value));

		batch(() => {
			first.set('Grace');
			expect(name.get()).toBe('Grace Byron');
			last.set('Hopper');
		});

		expect(seen).toEqual(['Grace Hopper']);
	});

	test('subscribers hear a change that was already read inside the batch', () => {
		const count = state(1);
		const double = computed(() => count.get() * 2);
		const seen: number[] = [];
		double.subscribe((value) => seen.push(value));

		batch(() => {
			count.set(2);
			double.get();
		});

		expect(seen).toEqual([4]);
	});

	test('a nested batch waits for the outer one', () => {
		const count = state(0);
		const notify = vi.fn();
		count.subscribe(notify);

		batch(() => {
			batch(() => count.set(1));
			expect(notify).not.toHaveBeenCalled();
			count.set(2);
		});

		expect(notify.mock.calls).toEqual([[2]]);
	});

	test('covers store writes, including a branch the store replaces with a batch of its own', () => {
		const store = createStore({ user: { name: 'Ada', age: 1 } });
		const seen: string[] = [];
		computed(() => `${store.user.name} ${store.user.age}`).subscribe((value) => seen.push(value));

		batch(() => {
			store.user = { name: 'Grace', age: 2 };
			expect(seen).toEqual([]);
			store.user.age = 3;
		});

		expect(seen).toEqual(['Grace 3']);
	});

	test('delivers the changes made before an error and rethrows it, and the next write is not batched', () => {
		const count = state(0);
		const seen: number[] = [];
		count.subscribe((value) => seen.push(value));

		expect(() =>
			batch(() => {
				count.set(1);
				throw new Error('stop');
			}),
		).toThrow('stop');
		expect(seen).toEqual([1]);

		count.set(2);
		expect(seen).toEqual([1, 2]);
	});

	test('a throwing subscriber does not stop the other signals', () => {
		const first = state(0);
		const second = state(0);
		const notify = vi.fn();
		first.subscribe(() => {
			throw new Error('broken');
		});
		second.subscribe(notify);

		expect(() =>
			batch(() => {
				first.set(1);
				second.set(1);
			}),
		).toThrow('broken');
		expect(notify).toHaveBeenCalledWith(1);
	});

	test('a subscriber can write and batch again while the batch delivers', () => {
		const source = state(0);
		const mirror = state(0);
		const later = state(0);
		const seen: string[] = [];
		source.subscribe((value) => {
			mirror.set(value);
			batch(() => later.set(value * 10));
		});
		mirror.subscribe((value) => seen.push(`mirror ${value}`));
		later.subscribe((value) => seen.push(`later ${value}`));

		batch(() => {
			source.set(1);
			source.set(2);
		});

		expect(seen).toEqual(['mirror 2', 'later 20']);
	});

	test('watchers are told once, after the batch', () => {
		const count = state(0);
		const notify = vi.fn();
		const watcher = new subtle.Watcher(notify);
		watcher.watch(count);

		batch(() => {
			count.set(1);
			count.set(2);
			expect(notify).not.toHaveBeenCalled();
		});

		expect(notify).toHaveBeenCalledTimes(1);
		expect(watcher.getPending()).toEqual([count]);
	});

	test('an effect with a synchronous scheduler runs once per batch', () => {
		const count = state(0);
		const runs: number[] = [];
		const stop = effect(() => void runs.push(count.get()), { scheduler: (run) => run() });

		batch(() => {
			count.set(1);
			count.set(2);
		});

		expect(runs).toEqual([0, 2]);
		stop();
	});
});
