import { describe, expect, test } from 'vitest';
import { REACTIVE_HOST, type ReactiveHostLike } from '../../src/core/reactive-host';
import { reactiveField } from '../../src/decorators/legacy/reactive-field';

function createTarget(member?: { get: () => unknown; set: (value: unknown) => void }) {
	class Target {
		declare count: unknown;
		getReactiveMember = () => member;
		[REACTIVE_HOST] = { getWritableMember: () => member };
	}
	reactiveField(Target.prototype as unknown as ReactiveHostLike, 'count');
	return Target;
}

describe('the legacy @state prototype accessor', () => {
	test('keeps a value assigned before the member exists, without an own property', () => {
		const target = new (createTarget())();

		target.count = 3;

		expect(target.count).toBe(3);
		expect(Object.hasOwn(target, 'count')).toBe(false);
	});

	test('reads and writes the member once it exists', () => {
		let value: unknown = 1;
		const target = new (createTarget({ get: () => value, set: (next) => (value = next) }))();

		target.count = 2;

		expect([target.count, value]).toEqual([2, 2]);
	});

	test('reads undefined on the prototype', () => {
		expect(createTarget().prototype.count).toBeUndefined();
	});
});
