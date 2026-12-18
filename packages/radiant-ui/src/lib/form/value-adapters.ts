/**
 * The value adapter parts more than one catalog control shares. A control with its own shape declares it in its script.
 *
 * @remarks Declares functions and literals only, so a consumer's bundler drops the parts no imported control uses.
 */
import type { PropTransform } from '@ecopages/radiant';
import { multiValueTransform } from '../multi-value';
import { isDisabledElement, type FieldControlAdapter } from './control-protocol';

type ValueAdapter = Pick<FieldControlAdapter, 'read' | 'write'>;

export const stringValueAdapter: ValueAdapter = {
	read: (host) => {
		const value = Reflect.get(host, 'value');
		return typeof value === 'string' ? value : (host.getAttribute('value') ?? '');
	},
	write: (host, value) => {
		const next = value == null ? '' : String(value);
		host.setAttribute('value', next);
		if ('value' in host) {
			Reflect.set(host, 'value', next);
		}
	},
};

/**
 * @remarks `write` sets the inner checkbox as well as the host's attribute. A native form reset returns only the inner
 * checkbox to its default, so the host can still hold the value the form writes back: the attribute then changes
 * nothing and, without the direct write, the checkbox the form submits keeps the browser's reset value.
 */
export const booleanValueAdapter: ValueAdapter = {
	read: (host) => {
		const input = host.querySelector<HTMLInputElement>('input[type="checkbox"]');
		return input?.checked ?? host.hasAttribute('checked');
	},
	write: (host, value) => {
		host.toggleAttribute('checked', Boolean(value));
		const input = host.querySelector<HTMLInputElement>('input[type="checkbox"]');
		if (input) {
			input.checked = Boolean(value);
		}
	},
};

export function readHostValue<T>(host: HTMLElement, transform: PropTransform<T>): T {
	const value = Reflect.get(host, 'value');
	if (value !== undefined && transform.fromProperty) {
		return transform.fromProperty(value);
	}
	if (transform.fromAttribute) {
		return transform.fromAttribute(host.getAttribute('value'));
	}
	return value as T;
}

export function writeHostValue(host: HTMLElement, value: unknown): void {
	Reflect.set(host, 'value', value);
}

/** For a host whose value is a list of strings. */
export const stringArrayValueAdapter: ValueAdapter = {
	read: (host) => readHostValue(host, multiValueTransform),
	write: writeHostValue,
};

/** Disabled when the host has members matching `selector` and all of them are. */
export function disabledMembers(selector: string): NonNullable<FieldControlAdapter['disabled']> {
	return (host) => {
		const members = Array.from(host.querySelectorAll<HTMLElement>(selector));
		return members.length > 0 && members.every(isDisabledElement);
	};
}
