import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { SelectionMode } from '@/lib/selection';
import { SelectionController, type SelectionChangeReason } from './selection-controller';

function setup(mode: SelectionMode = 'multiple', initial: string[] = []) {
	const host = document.createElement('div');
	host.innerHTML = ['a', 'b', 'c', 'd', 'e']
		.map(
			(value) =>
				`<div tabindex="-1" data-value="${value}"${value === 'c' ? ' aria-disabled="true"' : ''}>${value}</div>`,
		)
		.join('');
	document.body.append(host);
	let value = initial;
	const reasons: SelectionChangeReason[] = [];
	const controller = new SelectionController({
		getItems: () => Array.from(host.querySelectorAll<HTMLElement>('[data-value]')),
		getValue: () => value,
		getMode: () => mode,
		getValueOf: (item) => item.dataset.value ?? '',
		isSelectable: (item) => item.getAttribute('aria-disabled') !== 'true',
		getTarget: () => host,
		onChange: (next, { reason }) => {
			value = next;
			reasons.push(reason);
		},
	});
	controller.attach();
	const item = (key: string) => host.querySelector<HTMLElement>(`[data-value="${key}"]`)!;
	return {
		controller,
		item,
		reasons,
		value: () => value,
		setValue: (next: string[]) => {
			value = next;
		},
		cleanup: () => {
			controller.destroy();
			host.remove();
		},
	};
}

const click = (shiftKey = false) => new MouseEvent('click', { shiftKey });
const key = (name: string, shiftKey = true) => new KeyboardEvent('keydown', { key: name, shiftKey });

afterEach(() => {
	document.body.replaceChildren();
});

describe('SelectionController', () => {
	it('toggles on click in multiple mode and chooses in single mode', () => {
		const multiple = setup();
		multiple.controller.click(multiple.item('a'), click());
		multiple.controller.click(multiple.item('b'), click());
		multiple.controller.click(multiple.item('a'), click());
		expect(multiple.value()).toEqual(['b']);
		multiple.cleanup();

		const single = setup('single');
		single.controller.click(single.item('a'), click());
		single.controller.click(single.item('b'), click(true));
		expect(single.value()).toEqual(['b']);
		expect(single.reasons).toEqual(['choose', 'choose']);
		single.cleanup();
	});

	it('extends from the anchor on Shift+click, skipping disabled items, and shrinks when moving back', () => {
		const { controller, item, value, reasons, cleanup } = setup();
		controller.click(item('a'), click());
		controller.click(item('e'), click(true));
		expect(value()).toEqual(['a', 'b', 'd', 'e']);
		controller.click(item('b'), click(true));
		expect(value()).toEqual(['a', 'b']);
		expect(controller.getAnchor()).toBe('a');
		expect(reasons).toEqual(['toggle', 'extend', 'extend']);
		cleanup();
	});

	it('keeps what was selected when the anchor was set', () => {
		const { controller, item, value, cleanup } = setup('multiple', ['e']);
		controller.toggle(item('a'));
		controller.move(item('b'), key('ArrowDown'));
		expect(value()).toEqual(['e', 'a', 'b']);
		cleanup();
	});

	it('extends on Shift with a navigation key only, so a capital typed for typeahead does not', () => {
		const { controller, item, value, cleanup } = setup();
		controller.toggle(item('a'));
		controller.move(item('b'), key('B'));
		controller.move(item('b'), key('ArrowDown', false));
		expect(value()).toEqual(['a']);
		controller.move(item('b'), key('ArrowDown'));
		expect(value()).toEqual(['a', 'b']);
		cleanup();
	});

	it('takes a value set elsewhere as the new base', () => {
		const { controller, item, value, setValue, cleanup } = setup();
		controller.toggle(item('a'));
		setValue(['e']);
		controller.extend(item('b'));
		expect(value()).toEqual(['e', 'a', 'b']);
		cleanup();
	});

	it('selects every enabled item on Ctrl+A pressed on an item, in multiple mode only', async () => {
		const multiple = setup('multiple', ['c']);
		multiple.item('a').focus();
		await userEvent.keyboard('{Control>}a{/Control}');
		expect(multiple.value()).toEqual(['c', 'a', 'b', 'd', 'e']);
		multiple.controller.clear();
		expect(multiple.value()).toEqual(['c']);
		multiple.cleanup();

		const single = setup('single');
		single.item('a').focus();
		await userEvent.keyboard('{Control>}a{/Control}');
		single.controller.selectAll();
		single.controller.extend(single.item('b'));
		expect(single.value()).toEqual([]);
		single.cleanup();
	});

	it('starts the next range from the result of select all or clear', () => {
		const { controller, item, value, cleanup } = setup();
		controller.toggle(item('a'));
		controller.toggle(item('b'));
		controller.selectAll();
		controller.clear();
		controller.extend(item('d'));
		expect(value()).toEqual(['b', 'd']);
		cleanup();
	});

	it('keeps a selected item that became disabled when a range shrinks', () => {
		const { controller, item, value, cleanup } = setup();
		item('c').removeAttribute('aria-disabled');
		controller.toggle(item('a'));
		controller.extend(item('d'));
		expect(value()).toEqual(['a', 'b', 'c', 'd']);
		item('c').setAttribute('aria-disabled', 'true');
		controller.extend(item('b'));
		expect(value()).toEqual(['a', 'c', 'b']);
		cleanup();
	});

	it('selects every item on select all even when values repeat', () => {
		const { controller, item, value, cleanup } = setup();
		item('e').setAttribute('aria-disabled', 'true');
		item('e').dataset.value = 'a';
		controller.selectAll();
		expect(value()).toEqual(['a', 'b', 'd']);
		cleanup();
	});

	it('ignores input while disabled and never selects a disabled item', () => {
		let enabled = false;
		const host = setup();
		const controller = new SelectionController({
			getItems: () => [host.item('a'), host.item('c')],
			getValue: () => host.value(),
			getMode: () => 'multiple',
			getValueOf: (item) => item.dataset.value ?? '',
			isSelectable: (item) => item.getAttribute('aria-disabled') !== 'true',
			getEnabled: () => enabled,
			onChange: (next) => host.setValue(next),
		});
		controller.toggle(host.item('a'));
		expect(host.value()).toEqual([]);
		enabled = true;
		controller.toggle(host.item('c'));
		controller.choose(host.item('c'));
		expect(host.value()).toEqual([]);
		host.cleanup();
	});
});
