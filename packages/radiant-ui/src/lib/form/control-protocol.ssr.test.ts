import '@ecopages/radiant/server/install-ssr-runtime';
import { describe, expect, it } from 'vitest';
import {
	findFieldControl,
	getAriaControlTarget,
	getAriaControlTargets,
	isNativeTextControl,
	readControlEdited,
	readControlValue,
	readControlValidity,
	registerFieldControl,
	readControlName,
	writeControlValue,
} from './control-protocol';
import '../../components/ui/date-input/date-input.script';

describe('field control protocol on the SSR DOM', () => {
	it('discovers rui-select hosts when no marked descendant exists', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<input type="text" />
			<rui-select value="pro"></rui-select>
		`;

		expect(findFieldControl(field)?.localName).toBe('rui-select');
	});

	it('detects presentational text controls by tag name', () => {
		const input = document.createElement('input');
		const div = document.createElement('div');
		expect(isNativeTextControl(input)).toBe(true);
		expect(isNativeTextControl(div)).toBe(false);
	});

	/**
	 * In a real DOM the `checked` property tracks user selection while the attribute keeps
	 * marking whatever was server-rendered, so the property has to win. This is why the
	 * radio-group branch cannot simply swap `:checked` for `[checked]`.
	 */
	it('targets the user-selected radio, not the server-rendered one', () => {
		const host = document.createElement('rui-radio-group');
		host.innerHTML = `
			<input type="radio" value="free" />
			<input type="radio" value="pro" checked />
		`;
		const [free, pro] = Array.from(host.querySelectorAll<HTMLInputElement>('input[type="radio"]'));

		expect(getAriaControlTarget(host).getAttribute('value')).toBe('pro');

		pro!.checked = false;
		free!.checked = true;

		expect(getAriaControlTarget(host).getAttribute('value')).toBe('free');
		expect(pro!.hasAttribute('checked')).toBe(true);
	});

	it('discovers the checkbox-group host, not inner checkbox hosts', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<div class="rui-field" data-ref="field">
				<rui-checkbox-group value="news">
					<div data-checkbox-group-root data-rui-control role="group">
						<rui-checkbox value="news" checked></rui-checkbox>
						<rui-checkbox value="travel"></rui-checkbox>
					</div>
				</rui-checkbox-group>
			</div>
		`;

		const control = findFieldControl(field);
		expect(control?.localName).toBe('rui-checkbox-group');
		expect(getAriaControlTarget(control!).getAttribute('data-checkbox-group-root')).not.toBeNull();
	});

	it('prefers a select host over the listbox inside its popup', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<rui-select>
				<button data-rui-control type="button"></button>
				<div role="listbox"></div>
			</rui-select>
		`;

		expect(findFieldControl(field)?.localName).toBe('rui-select');
	});

	it('discovers a standalone listbox as the field control', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<rui-listbox>
				<div role="listbox" data-rui-control></div>
			</rui-listbox>
		`;

		expect(findFieldControl(field)?.localName).toBe('rui-listbox');
	});

	it('discovers standalone rui-date-input stamped with data-rui-control', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<rui-date-input data-rui-control data-rui-control-type="date" data-rui-aria-target='[data-ref="root"]'>
				<div data-ref="root" id="segments"></div>
			</rui-date-input>
		`;

		const control = findFieldControl(field);
		expect(control?.localName).toBe('rui-date-input');
		expect(getAriaControlTarget(control!).id).toBe('segments');
	});

	it('honors data-rui-aria-target on the control host', () => {
		const host = document.createElement('rui-date-field');
		host.setAttribute('data-rui-aria-target', '[data-segment-root]');
		host.innerHTML = '<div data-segment-root id="segments"></div>';

		expect(getAriaControlTarget(host).id).toBe('segments');
	});

	it('honors data-rui-aria-targets for multi-surface hosts', () => {
		const host = document.createElement('rui-date-range-picker');
		host.setAttribute('data-rui-aria-targets', '[data-start],[data-end]');
		host.innerHTML = '<div data-start id="start"></div><div data-end id="end"></div>';

		const targets = getAriaControlTargets(host);
		expect(targets.map((node) => node.id)).toEqual(['start', 'end']);
	});

	it('discovers a host registered with registerFieldControl', () => {
		registerFieldControl('my-swatch', {
			read: (host) => host.getAttribute('hex') ?? '',
			write: (host, value) => {
				host.setAttribute('hex', value == null ? '' : String(value));
			},
		});
		const field = document.createElement('div');
		field.innerHTML = `<my-swatch hex="ff00aa"></my-swatch>`;
		const control = findFieldControl(field);
		expect(control?.localName).toBe('my-swatch');
		expect(readControlValue(control!)).toBe('ff00aa');
		writeControlValue(control!, '00ffaa');
		expect(control?.getAttribute('hex')).toBe('00ffaa');
	});

	it('reads the name a control carries, from its property or its attribute, and not from its members', () => {
		const withProperty = document.createElement('x-named');
		Reflect.set(withProperty, 'name', ' quantity ');
		const withAttribute = document.createElement('rui-select');
		withAttribute.setAttribute('name', 'country');
		const group = document.createElement('rui-radio-group');
		group.innerHTML = '<input type="radio" name="size" value="b" />';
		const input = document.createElement('input');
		input.name = 'email';

		expect(readControlName(withProperty)).toBe('quantity');
		expect(readControlName(withAttribute)).toBe('country');
		expect(readControlName(group)).toBe('');
		expect(readControlName(input)).toBe('email');
		expect(readControlName(document.createElement('rui-switch'))).toBe('');
		expect(readControlName(null)).toBe('');
	});

	it('normalizes adapter validity into a single native fact', () => {
		customElements.define('x-normalized-validity', class extends HTMLElement {});
		registerFieldControl('x-normalized-validity', {
			read: () => '',
			write: () => {},
			validity: () => ({ valid: false, message: '' }),
		});
		expect(readControlValidity(document.createElement('x-normalized-validity'))).toEqual({
			type: 'customError',
			message: undefined,
		});
	});

	it('returns no validity fact without ElementInternals', () => {
		const field = document.createElement('div');
		field.innerHTML = `<rui-date-input></rui-date-input>`;
		const host = field.querySelector('rui-date-input') as HTMLElement;

		expect(() => readControlValidity(host)).not.toThrow();
		expect(readControlValidity(host)).toBeNull();
	});

	it('reads nothing as edited, since the SSR DOM has no default state', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<input data-rui-control value="a" />
			<select data-rui-control><option value="a">A</option></select>
		`;
		const [input, select] = [field.querySelector('input'), field.querySelector('select')];

		expect(readControlEdited(input as HTMLElement)).toBe(false);
		expect(readControlEdited(select as HTMLElement)).toBe(false);
	});
});
