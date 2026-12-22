import { expect, test } from 'vitest';
import { computed, fromExternalStore } from '../index';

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
