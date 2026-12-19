import { userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import '../../components/ui/checkbox/checkbox.script';
import '../../components/ui/checkbox-group/checkbox-group.script';
import { RuiDateInputElement } from '../../components/ui/date-input';
import '../../components/ui/number-field/number-field.script';
import '../../components/ui/select/select.script';
import {
	findFieldControl,
	focusFieldControl,
	getAriaControlTarget,
	isFieldValueEvent,
	paintsOwnFieldAria,
	readControlEdited,
	readControlValidity,
	readControlValue,
	registerFieldControl,
	writeControlValue,
} from './control-protocol';

/**
 * Client behaviour of the field control protocol: bubbling events, native `.value`, and custom elements upgraded by
 * `document.createElement`. `control-protocol.ssr.test.ts` covers the same helpers on the SSR DOM.
 */
describe('field control protocol in the browser', () => {
	it('discovers marked inputs and host tags, not bare natives', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<input type="text" value="bare" />
			<input data-rui-control type="email" value="marked" />
		`;

		const control = findFieldControl(field);
		expect(control).not.toBeNull();
		expect(control?.hasAttribute('data-rui-control')).toBe(true);
		expect((control as HTMLInputElement).value).toBe('marked');
	});

	/** Dispatch `type` on `target` and return the event as the field's bubble listener sees it. */
	function seenAtField(field: HTMLElement, target: Element, type = 'change'): Event {
		let seen: Event | undefined;
		field.addEventListener(type, (event) => (seen = event), { once: true });
		target.dispatchEvent(new Event(type, { bubbles: true }));
		if (!seen) {
			throw new Error('the event did not reach the field');
		}
		return seen;
	}

	it('counts an event dispatched on a standalone host control', () => {
		const field = document.createElement('div');
		field.innerHTML = `<rui-listbox></rui-listbox>`;

		expect(isFieldValueEvent(field, seenAtField(field, field.querySelector('rui-listbox')!))).toBe(true);
	});

	it('counts an event dispatched on a marked native input and ignores a bare one', () => {
		const field = document.createElement('div');
		field.innerHTML = `<input type="text" /><input data-rui-control type="email" />`;
		const [bare, marked] = Array.from(field.querySelectorAll('input'));

		expect(isFieldValueEvent(field, seenAtField(field, marked!))).toBe(true);
		expect(isFieldValueEvent(field, seenAtField(field, bare!))).toBe(false);
	});

	it('ignores an event from the listbox, a query input or the chips inside a select', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<rui-select>
				<div role="listbox"></div>
				<input data-autocomplete-input />
				<div data-tag-group></div>
			</rui-select>
		`;

		for (const inner of ['[role="listbox"]', 'input', '[data-tag-group]']) {
			expect(isFieldValueEvent(field, seenAtField(field, field.querySelector(inner)!, 'input'))).toBe(false);
		}
		expect(isFieldValueEvent(field, seenAtField(field, field.querySelector('rui-select')!))).toBe(true);
	});

	it('counts a member input of a wrapper or group, and not a host nested in the group', () => {
		const field = document.createElement('div');
		field.innerHTML = `
			<rui-checkbox-group>
				<rui-checkbox><input type="checkbox" /></rui-checkbox>
				<rui-select></rui-select>
			</rui-checkbox-group>
		`;

		expect(isFieldValueEvent(field, seenAtField(field, field.querySelector('input')!))).toBe(true);
		expect(isFieldValueEvent(field, seenAtField(field, field.querySelector('rui-select')!))).toBe(false);
		expect(isFieldValueEvent(field, seenAtField(field, field.querySelector('rui-checkbox-group')!))).toBe(false);
	});

	it('counts the events of a registered host and ignores a non-target input bubbling through it', () => {
		if (!customElements.get('x-value-host')) {
			customElements.define('x-value-host', class extends HTMLElement {});
		}
		registerFieldControl('x-value-host', {
			read: () => '',
			write: () => {},
		});
		const field = document.createElement('div');
		field.innerHTML = `<x-value-host><input /></x-value-host>`;

		expect(isFieldValueEvent(field, seenAtField(field, field.querySelector('x-value-host')!, 'input'))).toBe(true);
		expect(isFieldValueEvent(field, seenAtField(field, field.querySelector('input')!, 'input'))).toBe(false);
	});

	it('keeps the adapter registered for a catalog tag when the control module loads later', async () => {
		registerFieldControl('rui-knob', { read: () => 'consumer', write: () => {} });

		await import('../../components/ui/knob');

		expect(readControlValue(document.createElement('rui-knob'))).toBe('consumer');
	});

	it('leaves the field painting the ARIA of a catalog host that declares a target', () => {
		const host = document.createElement('rui-date-input');
		host.setAttribute('data-rui-aria-target', '[data-ref="root"]');

		expect(paintsOwnFieldAria(host)).toBe(false);
	});

	it('reads the validity of a number field from its native input', () => {
		const host = document.createElement('rui-number-field');
		host.innerHTML = '<input type="number" max="10" value="12" data-number-field-input data-rui-control />';

		expect(readControlValidity(host)).toMatchObject({ type: 'rangeOverflow' });
	});

	describe('native select', () => {
		function select(multiple: boolean) {
			const element = document.createElement('select');
			element.multiple = multiple;
			element.innerHTML = '<option value="a">A</option><option value="b">B</option><option value="c">C</option>';
			document.body.append(element);
			return element;
		}

		it('reads and writes a single select by value', () => {
			const element = select(false);

			writeControlValue(element, 'b');
			expect(element.value).toBe('b');
			expect(readControlValue(element)).toBe('b');

			writeControlValue(element, undefined);
			expect(readControlValue(element)).not.toBe('b');
			element.remove();
		});

		it('reads and writes a multiple select as a list of values', () => {
			const element = select(true);

			writeControlValue(element, ['a', 'c']);
			expect(Array.from(element.selectedOptions, (option) => option.value)).toEqual(['a', 'c']);
			expect(readControlValue(element)).toEqual(['a', 'c']);

			writeControlValue(element, []);
			expect(readControlValue(element)).toEqual([]);
			writeControlValue(element, 'b');
			expect(readControlValue(element)).toEqual(['b']);
			element.remove();
		});
	});

	describe('control validity', () => {
		function defineFace(tag: string, adapter?: Parameters<typeof registerFieldControl>[1]) {
			if (!customElements.get(tag)) {
				customElements.define(
					tag,
					class extends HTMLElement {
						static formAssociated = true;
						readonly internals = this.attachInternals();
					},
				);
			}
			registerFieldControl(tag, {
				read: (host) => host.getAttribute('value') ?? '',
				write: (host, value) => host.setAttribute('value', String(value)),
				...adapter,
			});
			return document.createElement(tag) as HTMLElement & { internals: ElementInternals };
		}

		it('reports nothing for a host that is not form-associated', () => {
			if (!customElements.get('x-plain-validity')) {
				customElements.define('x-plain-validity', class extends HTMLElement {});
			}
			registerFieldControl('x-plain-validity', { read: () => '', write: () => {} });

			expect(readControlValidity(document.createElement('x-plain-validity'))).toBeNull();
		});

		it('cannot say for a custom element that is not defined yet', () => {
			registerFieldControl('x-lazy-validity', { read: () => '', write: () => {} });

			expect(readControlValidity(document.createElement('x-lazy-validity'))).toBeUndefined();
		});

		it('reads validity properties from a form-associated host', () => {
			const host = defineFace('x-validity-default');
			Object.defineProperty(host, 'validity', { get: () => host.internals.validity });
			Object.defineProperty(host, 'validationMessage', { get: () => host.internals.validationMessage });
			document.body.append(host);
			expect(readControlValidity(host)).toBeNull();

			host.internals.setValidity({ customError: true }, 'Enter all 6 characters');
			expect(readControlValidity(host)).toEqual({
				type: 'customError',
				message: 'Enter all 6 characters',
			});
			host.remove();
		});

		it('reads a native input, textarea or select and names the failing flag', () => {
			const input = document.createElement('input');
			input.type = 'email';
			input.required = true;
			document.body.append(input);
			expect(readControlValidity(input)).toMatchObject({ type: 'valueMissing' });

			input.value = 'x';
			expect(readControlValidity(input)).toMatchObject({ type: 'typeMismatch' });
			expect(readControlValidity(input)?.message).toBeTruthy();

			input.value = 'a@b.co';
			expect(readControlValidity(input)).toBeNull();

			const textarea = document.createElement('textarea');
			textarea.required = true;
			textarea.minLength = 3;
			document.body.append(textarea);
			expect(readControlValidity(textarea)).toMatchObject({ type: 'valueMissing' });

			const select = document.createElement('select');
			select.required = true;
			select.innerHTML = '<option value=""></option><option value="a">a</option>';
			document.body.append(select);
			expect(readControlValidity(select)).toMatchObject({ type: 'valueMissing' });
			input.remove();
			textarea.remove();
			select.remove();
		});

		it('carries the constraint of the failing flag as params', () => {
			const input = document.createElement('input');
			document.body.append(input);

			input.type = 'number';
			input.min = '5';
			input.max = '10';
			input.value = '3';
			expect(readControlValidity(input)).toMatchObject({ type: 'rangeUnderflow', params: { min: 5 } });
			input.value = '30';
			expect(readControlValidity(input)).toMatchObject({ type: 'rangeOverflow', params: { max: 10 } });

			input.min = '0';
			input.max = '100';
			input.step = '2';
			input.value = '3';
			expect(readControlValidity(input)).toMatchObject({ type: 'stepMismatch', params: { step: 2 } });

			input.type = 'date';
			input.min = '1970-01-01';
			input.max = '2100-01-01';
			input.step = '2';
			input.value = '1970-01-02';
			expect(readControlValidity(input)).toMatchObject({ type: 'stepMismatch', params: { step: '2' } });

			input.type = 'text';
			input.removeAttribute('min');
			input.removeAttribute('max');
			input.removeAttribute('step');
			input.pattern = '[a-z]+';
			input.value = '123';
			expect(readControlValidity(input)).toMatchObject({
				type: 'patternMismatch',
				params: { pattern: '[a-z]+' },
			});

			input.type = 'email';
			input.removeAttribute('pattern');
			input.value = 'x';
			expect(readControlValidity(input)).toMatchObject({ type: 'typeMismatch', params: { inputType: 'email' } });
			input.remove();
		});

		it('carries minLength for a value the user typed too short', async () => {
			const input = document.createElement('input');
			input.minLength = 8;
			document.body.append(input);
			input.focus();
			await userEvent.keyboard('abc');

			expect(readControlValidity(input)).toMatchObject({ type: 'tooShort', params: { minLength: 8 } });
			input.remove();
		});

		it('treats a control barred from constraint validation as valid', () => {
			const input = document.createElement('input');
			input.required = true;
			input.disabled = true;
			document.body.append(input);

			expect(readControlValidity(input)).toBeNull();
			input.remove();
		});

		it('does not fire invalid while reading', () => {
			const host = defineFace('x-validity-quiet');
			Object.defineProperty(host, 'validity', { get: () => host.internals.validity });
			const onInvalid = vi.fn();
			host.addEventListener('invalid', onInvalid);
			host.internals.setValidity({ customError: true }, 'Nope');

			readControlValidity(host);

			expect(onInvalid).not.toHaveBeenCalled();
		});

		it('lets the adapter override the default', () => {
			const host = defineFace('x-validity-override', {
				read: () => '',
				write: () => {},
				validity: () => ({ valid: false, message: 'From adapter' }),
			});

			expect(readControlValidity(host)).toEqual({ type: 'customError', message: 'From adapter' });
		});
	});
});

void RuiDateInputElement;

describe('readControlEdited', () => {
	/** A host that is not defined reads nothing, so the hosts a test reads are defined before its markup exists. */
	function define(...tags: string[]): void {
		for (const tag of tags) {
			if (!customElements.get(tag)) {
				customElements.define(tag, class extends HTMLElement {});
			}
		}
	}

	function field(markup: string): HTMLElement {
		const root = document.createElement('div');
		root.innerHTML = markup;
		document.body.append(root);
		return root;
	}

	it('compares a text control with the value its markup declared', () => {
		const root = field('<input data-rui-control value="server"><textarea data-rui-control>server</textarea>');
		const input = root.querySelector('input') as HTMLInputElement;
		const textarea = root.querySelector('textarea') as HTMLTextAreaElement;
		expect(readControlEdited(input)).toBe(false);
		expect(readControlEdited(textarea)).toBe(false);

		input.value = 'typed';
		textarea.value = 'typed';

		expect(readControlEdited(input)).toBe(true);
		expect(readControlEdited(textarea)).toBe(true);
		root.remove();
	});

	it('compares a checkbox with its markup default', () => {
		const root = field('<input type="checkbox" data-rui-control checked>');
		const input = root.querySelector('input') as HTMLInputElement;
		expect(readControlEdited(input)).toBe(false);

		input.checked = false;

		expect(readControlEdited(input)).toBe(true);
		root.remove();
	});

	it('does not read the first option a single select shows by default as an edit', () => {
		const root = field(
			'<select data-rui-control><option value="a">A</option><option value="b">B</option></select>',
		);
		const select = root.querySelector('select') as HTMLSelectElement;
		expect(readControlEdited(select)).toBe(false);

		select.value = 'b';
		expect(readControlEdited(select)).toBe(true);

		select.value = 'a';
		expect(readControlEdited(select)).toBe(false);
		root.remove();
	});

	it('skips a disabled option when it works out which option a single select shows by default', () => {
		const root = field(
			'<select data-rui-control><option value="a" disabled>A</option><optgroup disabled><option value="b">B</option></optgroup><option value="c">C</option></select>',
		);
		const select = root.querySelector('select') as HTMLSelectElement;

		expect(select.value).toBe('c');
		expect(readControlEdited(select)).toBe(false);
		root.remove();
	});

	it('follows the option a single select marks selected', () => {
		const root = field(
			'<select data-rui-control><option value="a">A</option><option value="b" selected>B</option></select>',
		);
		const select = root.querySelector('select') as HTMLSelectElement;
		expect(readControlEdited(select)).toBe(false);

		select.value = 'a';

		expect(readControlEdited(select)).toBe(true);
		root.remove();
	});

	it('shows nothing selected in a list box until the visitor picks', () => {
		const root = field(
			'<select data-rui-control size="3"><option value="a">A</option><option value="b">B</option></select>',
		);
		const select = root.querySelector('select') as HTMLSelectElement;
		expect(readControlEdited(select)).toBe(false);

		select.options[0]!.selected = true;

		expect(readControlEdited(select)).toBe(true);
		root.remove();
	});

	it('compares every option of a multiple select', () => {
		const root = field(
			'<select data-rui-control multiple><option value="a" selected>A</option><option value="b">B</option></select>',
		);
		const select = root.querySelector('select') as HTMLSelectElement;
		expect(readControlEdited(select)).toBe(false);

		select.options[1]!.selected = true;

		expect(readControlEdited(select)).toBe(true);
		root.remove();
	});

	it('reads the marked native inputs a host owns whatever events it reports its value with', () => {
		define('x-edited-members', 'x-edited-host');
		registerFieldControl('x-edited-members', { read: () => '', write: () => {}, events: 'members' });
		registerFieldControl('x-edited-host', { read: () => '', write: () => {} });
		const root = field(
			'<x-edited-members data-rui-control><input value="a"></x-edited-members><x-edited-host data-rui-control><input data-rui-control value="a"></x-edited-host><x-edited-host data-rui-control><input value="a"></x-edited-host>',
		);
		const [members, marked, unmarked] = Array.from(
			root.querySelectorAll<HTMLElement>('x-edited-members, x-edited-host'),
		);
		for (const control of [members, marked, unmarked]) {
			expect(readControlEdited(control!)).toBe(false);
			control!.querySelector<HTMLInputElement>('input')!.value = 'typed';
		}

		expect(readControlEdited(members!)).toBe(true);
		expect(readControlEdited(marked!)).toBe(true);
		expect(readControlEdited(unmarked!)).toBe(false);
		root.remove();
	});

	it('stops at the nearest host that reports its own value', () => {
		define('x-edited-outer', 'x-edited-settings', 'rui-checkbox');
		registerFieldControl('x-edited-outer', { read: () => '', write: () => {} });
		registerFieldControl('x-edited-settings', { read: () => '', write: () => {} });
		const root = field(
			'<x-edited-outer data-rui-control><x-edited-settings><rui-checkbox><input type="checkbox" data-rui-control></rui-checkbox></x-edited-settings></x-edited-outer>',
		);
		const outer = root.querySelector('x-edited-outer') as HTMLElement;
		const settings = root.querySelector('x-edited-settings') as HTMLElement;
		const box = root.querySelector('input') as HTMLInputElement;
		box.checked = true;

		expect(readControlEdited(outer)).toBe(false);
		expect(readControlEdited(settings)).toBe(true);
		root.remove();
	});

	it('does not read the marked inputs of a form-associated host, whose value lives in the element', () => {
		if (!customElements.get('x-edited-associated')) {
			customElements.define(
				'x-edited-associated',
				class extends HTMLElement {
					static formAssociated = true;
				},
			);
		}
		registerFieldControl('x-edited-associated', { read: () => '', write: () => {} });
		const root = field(
			'<x-edited-associated data-rui-control><input data-rui-control value="a"></x-edited-associated>',
		);
		const host = root.querySelector('x-edited-associated') as HTMLElement;

		host.querySelector('input')!.value = 'typed';

		expect(readControlEdited(host)).toBe(false);
		root.remove();
	});

	it('records the inputs an adapter put in place while writing, not only those it replaced', () => {
		define('x-edited-replacer');
		registerFieldControl('x-edited-replacer', {
			read: () => '',
			write: (host, value) => {
				const next = document.createElement('input');
				next.setAttribute('data-rui-control', '');
				next.setAttribute('value', 'server');
				host.replaceChildren(next);
				next.value = String(value);
			},
		});
		const root = field(
			'<x-edited-replacer data-rui-control><input data-rui-control value="a"></x-edited-replacer>',
		);
		const host = root.querySelector('x-edited-replacer') as HTMLElement;

		writeControlValue(host, 'from the store');
		host.after(host.firstElementChild!);

		expect(readControlEdited(host.nextElementSibling as HTMLElement)).toBe(false);
		root.remove();
	});

	it('records the inputs an adapter put in place when the caller passed one of its marked members', () => {
		define('x-edited-replacer');
		registerFieldControl('x-edited-replacer', {
			read: () => '',
			write: (host, value) => {
				const next = document.createElement('input');
				next.setAttribute('data-rui-control', '');
				next.setAttribute('value', 'server');
				host.replaceChildren(next);
				next.value = String(value);
			},
		});
		const root = field(
			'<x-edited-replacer data-rui-control><input data-rui-control value="a"></x-edited-replacer>',
		);
		const host = root.querySelector('x-edited-replacer') as HTMLElement;

		writeControlValue(host.querySelector('input')!, 'from the store');
		host.after(host.firstElementChild!);

		expect(readControlEdited(host.nextElementSibling as HTMLElement)).toBe(false);
		root.remove();
	});

	it('reads no input of a custom element host that is not defined yet', () => {
		registerFieldControl('x-edited-undefined', { read: () => '', write: () => {} });
		const root = field(
			'<x-edited-undefined data-rui-control><input data-rui-control value="a"></x-edited-undefined>',
		);
		const host = root.querySelector('x-edited-undefined') as HTMLElement;
		host.querySelector('input')!.value = 'typed';

		expect(readControlEdited(host)).toBe(false);

		customElements.define('x-edited-undefined', class extends HTMLElement {});
		expect(readControlEdited(host)).toBe(true);
		root.remove();
	});

	it('does not read a native input the form wrote as edited when it moves into another host', () => {
		define('x-edited-writer');
		registerFieldControl('x-edited-writer', {
			read: () => '',
			write: (host, value) => {
				host.querySelector('input')!.value = String(value);
			},
		});
		const root = field(
			'<x-edited-writer data-rui-control><input data-rui-control value="a"></x-edited-writer><x-edited-writer data-rui-control></x-edited-writer>',
		);
		const [first, second] = Array.from(root.querySelectorAll<HTMLElement>('x-edited-writer'));
		const input = first!.querySelector('input') as HTMLInputElement;

		writeControlValue(first!, 'from the store');
		second!.append(input);

		expect(input.value).toBe('from the store');
		expect(readControlEdited(second!)).toBe(false);
		root.remove();
	});

	it('reads a restored form-associated host as edited until the form writes it', () => {
		const root = field('<rui-date-input data-rui-control name="when"></rui-date-input>');
		const host = root.querySelector('rui-date-input') as HTMLElement & {
			formStateRestoreCallback(state: string, mode: 'restore'): void;
		};
		expect(readControlEdited(host)).toBe(false);

		host.formStateRestoreCallback('2026-08-20', 'restore');
		expect(readControlEdited(host)).toBe(true);

		writeControlValue(host, '2026-01-01');
		expect(readControlEdited(host)).toBe(false);
		root.remove();
	});

	it('does not read a control the form wrote as edited, on any field it moves to', () => {
		const root = field('<input data-rui-control value="server">');
		const input = root.querySelector('input') as HTMLInputElement;

		writeControlValue(input, 'from the store');

		expect(readControlEdited(input)).toBe(false);
		root.remove();
	});

	it('reads a host the browser restored after the form wrote it as edited, and one written after the restore as not', () => {
		const root = field('<rui-date-input data-rui-control name="when"></rui-date-input>');
		const host = root.querySelector('rui-date-input') as HTMLElement & {
			formStateRestoreCallback(state: string, mode: 'restore'): void;
		};

		writeControlValue(host, '2026-01-01');
		expect(readControlEdited(host)).toBe(false);

		host.formStateRestoreCallback('2026-08-20', 'restore');
		expect(readControlEdited(host)).toBe(true);

		writeControlValue(host, '2026-08-20');
		expect(readControlEdited(host)).toBe(false);
		root.remove();
	});

	it('does not read the native input of a written Number Field as edited when it moves alone', () => {
		define('rui-number-field');
		const root = field(
			'<rui-number-field data-rui-control name="width"><input data-number-field-input type="number" value="4"></rui-number-field>',
		);
		const host = root.querySelector('rui-number-field') as HTMLElement;
		const input = root.querySelector('input') as HTMLInputElement;

		writeControlValue(host, 8);
		expect(input.value).toBe('8');
		const other = field('');
		other.append(input);
		input.setAttribute('data-rui-control', '');

		expect(readControlEdited(input)).toBe(false);
		root.remove();
		other.remove();
	});
});

describe('the ARIA and focus target of a host that declares one', () => {
	it('is the declared element, not another marked descendant of the host', () => {
		const root = document.createElement('div');
		root.innerHTML =
			'<rui-combobox><input data-combobox-input><div><input data-rui-control id="popup-input"></div></rui-combobox>';
		document.body.append(root);
		const host = root.querySelector('rui-combobox') as HTMLElement;
		const query = root.querySelector('[data-combobox-input]') as HTMLInputElement;

		expect(getAriaControlTarget(host)).toBe(query);
		focusFieldControl(host);
		expect(document.activeElement).toBe(query);
		root.remove();
	});

	it('is the declared selector on its own, before the generic fallback of a Number Field', () => {
		const root = document.createElement('div');
		root.innerHTML =
			'<rui-number-field><input type="hidden" name="x"><input data-number-field-input type="number"></rui-number-field>';
		document.body.append(root);
		const host = root.querySelector('rui-number-field') as HTMLElement;

		expect(getAriaControlTarget(host)).toBe(root.querySelector('[data-number-field-input]'));
		root.remove();
	});
});
