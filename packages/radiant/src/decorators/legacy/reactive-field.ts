import { REACTIVE_HOST, type ReactiveHostLike } from '../../core/reactive-host';
import { markInternalStateAccessor, warnDiscardedPreUpgradeValue } from '../shared/pre-upgrade-warning';
import { registerLegacyInstanceInitializer, registerLegacyPostConstructionInitializer } from './instance-initializers';
import { bootstrapReactiveMember } from './member-bootstrap';

/**
 * Installs the legacy `@state` field and its accessor.
 *
 * @remarks Legacy field initializers assign through the prototype when `useDefineForClassFields` is off. Giving the
 * prototype an accessor before construction lets that assignment reach the member without first creating an own data
 * property, so installing the own accessor later stays on the fast-properties path. Field definitions that still
 * create an own data property keep working through the post-construction adoption.
 */
export function reactiveField(target: ReactiveHostLike, propertyKey: string) {
	const stagingKey = Symbol(`@ecopages/radiant/state:${propertyKey}`);
	const read = function (this: ReactiveHostLike): unknown {
		if (this.constructor.prototype === this) return undefined;

		const member = this.getReactiveMember(propertyKey);
		return member ? member.get() : (this as unknown as Record<symbol, unknown>)[stagingKey];
	};
	const write = function (this: ReactiveHostLike, value: unknown): void {
		const member = this[REACTIVE_HOST].getWritableMember(propertyKey);

		if (member) {
			member.set(value);
			return;
		}

		(this as unknown as Record<symbol, unknown>)[stagingKey] = value;
	};

	markInternalStateAccessor(read);
	markInternalStateAccessor(write);
	Object.defineProperty(target, propertyKey, {
		get: read,
		set: write,
		enumerable: true,
		configurable: true,
	});

	registerLegacyInstanceInitializer(target, (element) => {
		warnDiscardedPreUpgradeValue(element, propertyKey, '@state');
		bootstrapReactiveMember(element, propertyKey, element[propertyKey as keyof typeof element]);
	});

	registerLegacyPostConstructionInitializer(target, (element) => {
		element.createReactiveField(propertyKey, element[propertyKey as keyof typeof element], {
			suppressInitialNotify: true,
		});
	});
}
