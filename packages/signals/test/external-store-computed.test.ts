import { expect, test, vi } from 'vitest';
import { State, batch, computed, fromExternalStore } from '../index';

function createStore<Value>(server: Value, client: Value) {
	const listeners = new Set<() => void>();
	const signal = fromExternalStore({
		getServerSnapshot: () => server,
		getSnapshot: () => client,
		subscribe: (notify: () => void) => {
			listeners.add(notify);
			return () => listeners.delete(notify);
		},
	});
	return { listeners, signal };
}

test('a computed keeps no subscription to a store it stopped reading while it subscribed', () => {
	const ready = createStore(false, true);
	const pending = createStore('loading', 'loading');
	const label = computed(() => (ready.signal.get() ? 'ready' : pending.signal.get()));
	label.get();

	const unsubscribe = label.subscribe(() => {});
	expect(label.get()).toBe('ready');
	expect([ready.listeners.size, pending.listeners.size]).toEqual([1, 0]);

	unsubscribe();
	expect([ready.listeners.size, pending.listeners.size]).toEqual([0, 0]);
});

test('subscribes a second dependency added before a reentrant store publish', () => {
	const ready = createStore(false, true);
	const extra = new State(1);
	const flag = new State(false);
	const label = computed(() => (flag.get() ? `${ready.signal.get()}${extra.get()}` : 'idle'));
	const notify = vi.fn();
	const unsubscribe = label.subscribe(notify);

	flag.set(true);
	expect(label.get()).toBe('true1');
	expect(notify).toHaveBeenLastCalledWith('true1');

	extra.set(2);
	expect(label.get()).toBe('true2');
	expect(notify).toHaveBeenLastCalledWith('true2');

	unsubscribe();
});

test.each([
	['a dependency read for the first time', false],
	['a new dependency that replaces an earlier one', true],
])('re-checks a guard before the dependency it guards after %s', (_name, replaces) => {
	const toggle = new State(false);
	const user = new State<{ name: string } | null>({ name: 'a' });
	const guard = computed(() => user.get() !== null);
	const name = computed(() => user.get()!.name);
	const other = new State('a');
	const view = computed(() => {
		if (!toggle.get()) {
			if (replaces) other.get();
			return name.get();
		}

		return guard.get() ? name.get() : 'none';
	});

	expect(view.get()).toBe('a');
	toggle.set(true);
	expect(view.get()).toBe('a');
	user.set(null);
	expect(view.get()).toBe('none');
});

test('re-checks a guard first after a run reads the same dependencies in another order', () => {
	const guardFirst = new State(false);
	const user = new State<{ name: string } | null>({ name: 'a' });
	const guard = computed(() => user.get() !== null);
	const name = computed(() => user.get()!.name);
	const view = computed(() => {
		if (guardFirst.get()) return guard.get() ? name.get() : 'none';

		name.get();
		guard.get();
		return name.get();
	});

	expect(view.get()).toBe('a');
	guardFirst.set(true);
	expect(view.get()).toBe('a');
	user.set(null);
	expect(view.get()).toBe('none');
});

test('subscribes the new dependency after the dropped one throws on unsubscribe', () => {
	let fail = true;
	const failing = fromExternalStore({
		getSnapshot: () => 0,
		subscribe: () => () => {
			if (!fail) return;
			fail = false;
			throw new Error('unsubscribe failed');
		},
	});
	const useFailing = new State(true);
	const other = new State(1);
	const view = computed(() => (useFailing.get() ? failing.get() : other.get()));
	const notify = vi.fn();
	const unsubscribe = view.subscribe(notify);

	expect(() => useFailing.set(false)).toThrow('unsubscribe failed');
	expect(view.get()).toBe(1);
	other.set(2);

	expect(notify).toHaveBeenLastCalledWith(2);
	unsubscribe();
});

test('recovers the dependencies released after an unsubscriber subscribed the computed again', () => {
	const notify = vi.fn();
	let resubscribe = true;
	const store = fromExternalStore({
		getSnapshot: () => 0,
		subscribe: () => () => {
			if (!resubscribe) return;
			resubscribe = false;
			view.subscribe(notify);
		},
	});
	const other = new State(1);
	const view = computed(() => store.get() + other.get());

	view.subscribe(() => {})();
	other.set(2);
	view.get();
	other.set(3);

	expect(notify).toHaveBeenLastCalledWith(3);
});

test('subscribes every dependency after a run that subscribed its own computed again', () => {
	const first = new State(1);
	const second = new State(10);
	const notify = vi.fn();
	let reversed = false;
	let stop = () => {};
	const view = computed((): number => {
		if (!reversed) return first.get() + second.get();

		const value = second.get();
		reversed = false;
		stop();
		stop = view.subscribe(notify);
		return first.get() + value;
	});
	stop = view.subscribe(notify);

	batch(() => {
		reversed = true;
		second.set(20);
		view.get();
	});
	first.set(5);

	expect(notify).toHaveBeenLastCalledWith(25);
	stop();
});
