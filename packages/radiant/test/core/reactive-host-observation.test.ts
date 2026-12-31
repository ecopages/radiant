import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fromExternalStore } from '@ecopages/signals';
import { ReactiveHost } from '../../src/core/reactive-host';

function createHost() {
	return new ReactiveHost({}, { defineProperty: Object.defineProperty }, () => {});
}

describe('the stop function of observeMembers', () => {
	test('does not end an observation that started after it was released', () => {
		const host = createHost();
		const member = host.createReactiveMember('n', 0);
		const seen: number[] = [];
		host.registerUpdateCallback('n', () => seen.push(member.get()));

		const stale = host.observeMembers();
		host.unobserveMembers();
		const current = host.observeMembers();
		stale();
		member.set(1);

		expect(seen).toEqual([1]);
		current();
		member.set(2);
		expect(seen).toEqual([1]);
	});
});

describe('adoptReactiveMember', () => {
	test('returns the existing member and leaves it as it is for an undefined initial value', () => {
		const host = createHost();
		const member = host.createReactiveMember('n', 5);

		expect(host.adoptReactiveMember('n', undefined)).toBe(member);
		expect(member.get()).toBe(5);
	});

	test('initializes an existing member without reporting it while unobserved', () => {
		const host = createHost();
		const member = host.createReactiveMember('n', 5);
		const seen: number[] = [];
		host.registerUpdateCallback('n', () => seen.push(member.get()));

		expect(host.adoptReactiveMember('n', 7)).toBe(member);
		host.observeMembers();

		expect(member.get()).toBe(7);
		expect(seen).toEqual([]);
	});

	test('creates a member when absent', () => {
		const host = createHost();

		expect(host.adoptReactiveMember('n', 3).get()).toBe(3);
	});
});

describe('host member change reports', () => {
	beforeEach(() => {
		vi.stubEnv('NODE_ENV', 'production');
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	function countSubscriptions(member: { subscribe: (notify: (value: number) => void) => () => void }) {
		const originalSubscribe = member.subscribe.bind(member);
		const counts = { active: 0, total: 0 };
		member.subscribe = (notify) => {
			counts.active += 1;
			counts.total += 1;
			const unsubscribe = originalSubscribe(notify);
			let released = false;
			return () => {
				if (released) return;
				released = true;
				counts.active -= 1;
				unsubscribe();
			};
		};
		return counts;
	}

	test('only subscribes members that have an update consumer', () => {
		const reported: string[] = [];
		const host = new ReactiveHost({}, { defineProperty: Object.defineProperty }, (name) => reported.push(name));
		const member = host.createReactiveMember('n', 0);
		const counts = countSubscriptions(member);

		host.connectHost();
		expect(counts.active).toBe(0);
		member.set(1);
		expect(reported).toEqual([]);

		const dispose = host.registerUpdatedCallback(['n'], () => {});
		expect(counts.active).toBe(1);
		member.set(2);
		expect(reported).toEqual(['n']);

		dispose();
		expect(counts.active).toBe(0);
		member.set(3);
		expect(reported).toEqual(['n']);
		host.disconnectHost();
	});

	test('reports members no updated callback names while one is registered', () => {
		const reported: string[] = [];
		const host = new ReactiveHost({}, { defineProperty: Object.defineProperty }, (name) => reported.push(name));
		const watched = host.createReactiveMember('a', 0);
		const unwatched = host.createReactiveMember('b', 0);

		host.connectHost();
		const dispose = host.registerUpdatedCallback(['a'], () => {});
		watched.set(1);
		unwatched.set(1);
		expect(reported).toEqual(['a', 'b']);

		dispose();
		unwatched.set(2);
		expect(reported).toEqual(['a', 'b']);
		host.disconnectHost();
	});

	test('subscribes an external store member on connect with nothing consuming it', () => {
		const listeners = new Set<() => void>();
		const store = fromExternalStore({
			getServerSnapshot: () => 'server',
			getSnapshot: () => 'client',
			subscribe: (notify) => {
				listeners.add(notify);
				return () => listeners.delete(notify);
			},
		});
		const host = new ReactiveHost({}, { defineProperty: Object.defineProperty }, () => {});
		host.registerReactiveMember('status', store);

		host.connectHost();
		expect([store.get(), listeners.size]).toEqual(['client', 1]);

		host.disconnectHost();
		expect(listeners.size).toBe(0);
	});

	test('a synchronous callback subscribes once without a host change report subscription', () => {
		const reported: string[] = [];
		const host = new ReactiveHost({}, { defineProperty: Object.defineProperty }, (name) => reported.push(name));
		const member = host.createReactiveMember('n', 0);
		const counts = countSubscriptions(member);
		const seen: number[] = [];

		host.registerUpdateCallback('n', () => seen.push(member.get()));
		host.connectHost();
		expect(counts.active).toBe(1);

		member.set(1);
		expect(seen).toEqual([1]);
		expect(reported).toEqual([]);

		host.disconnectHost();
		expect(counts.active).toBe(0);
	});

	test('a host overriding updated() subscribes every member while connected', () => {
		const reported: string[] = [];
		const host = new ReactiveHost(
			{},
			{ defineProperty: Object.defineProperty },
			(name) => reported.push(name),
			() => true,
		);
		const member = host.createReactiveMember('n', 0);
		const counts = countSubscriptions(member);

		host.connectHost();
		expect(counts.active).toBe(1);
		member.set(1);
		expect(reported).toEqual(['n']);

		host.disconnectHost();
		expect(counts.active).toBe(0);
		member.set(2);
		expect(reported).toEqual(['n']);
	});

	test('subscribes a member registered while observed when an updated callback watches it', () => {
		const reported: string[] = [];
		const host = new ReactiveHost({}, { defineProperty: Object.defineProperty }, (name) => reported.push(name));
		host.registerUpdatedCallback(['n'], () => {});
		host.connectHost();
		const member = host.createReactiveMember('n', 0);

		member.set(1);
		expect(reported).toEqual(['n']);
		host.disconnectHost();
		member.set(2);
		expect(reported).toEqual(['n']);
	});

	test('reports a pre-connect change for an updated() override during an SSR connect', () => {
		const reported: string[] = [];
		const host = new ReactiveHost(
			{},
			{ defineProperty: Object.defineProperty },
			(name) => reported.push(name),
			() => true,
		);
		const member = host.createReactiveMember('n', 0);

		member.set(1);
		host.connectHost(false);
		expect(reported).toEqual(['n']);
		host.disconnectHost();
	});
});
