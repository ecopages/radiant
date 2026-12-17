import { afterEach, describe, expect, it } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
import type {} from '@vitest/browser-playwright';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import '../../../styles/radiant-ui.css';
import './control-toggle.css';
import '../select/select.css';
import '../combobox/combobox.css';
import {
	RuiSelect,
	RuiSelectClear,
	RuiSelectControl,
	RuiSelectTrigger,
	RuiSelectValue,
	RuiSelectToggle,
} from '../select';
import {
	RuiCombobox,
	RuiComboboxClear,
	RuiComboboxControl,
	RuiComboboxInput,
	RuiComboboxListbox,
	RuiComboboxTrigger,
} from '../combobox';
import { RuiListbox, RuiListboxOption } from '../listbox';

const cleanups: Array<() => void> = [];

afterEach(async () => {
	cleanups.splice(0).forEach((cleanup) => cleanup());
	await userEvent.unhover(document.body);
	await cdp().send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
	await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
});

function mount(element: JsxRenderable): HTMLElement {
	const host = document.createElement('div');
	host.style.padding = '24px';
	document.body.appendChild(host);
	const root = createRoot(host);
	root.render(element);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	return host;
}

async function settled(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

/** Waits out the opacity fade so the computed value is the settled one. */
async function opacityOf(element: Element): Promise<string> {
	await Promise.all(element.getAnimations().map((animation) => animation.finished));
	return getComputedStyle(element).opacity;
}

interface Fixture {
	control: HTMLElement;
	clear: HTMLButtonElement;
	toggle: HTMLButtonElement;
	focusTarget: HTMLElement;
}

async function mountSelect(disabled = false): Promise<Fixture> {
	const host = mount(
		<RuiSelect value="cat" placeholder="Animals" disabled={disabled}>
			<RuiSelectControl>
				<RuiSelectTrigger>
					<RuiSelectValue />
				</RuiSelectTrigger>
				<RuiSelectClear />
				<RuiSelectToggle />
			</RuiSelectControl>
		</RuiSelect>,
	);
	await customElements.whenDefined('rui-select');
	await settled();
	return {
		control: host.querySelector('.rui-select__control') as HTMLElement,
		clear: host.querySelector('[data-select-clear]') as HTMLButtonElement,
		toggle: host.querySelector('[data-select-toggle]') as HTMLButtonElement,
		focusTarget: host.querySelector('[data-select-trigger]') as HTMLElement,
	};
}

async function mountCombobox(disabled = false): Promise<Fixture> {
	const host = mount(
		<RuiCombobox value="cat" placeholder="Animals" disabled={disabled}>
			<RuiComboboxControl>
				<RuiComboboxInput />
				<RuiComboboxClear />
				<RuiComboboxTrigger />
			</RuiComboboxControl>
			<RuiComboboxListbox>
				<RuiListbox embedded>
					<RuiListboxOption value="cat" label="Cat">
						Cat
					</RuiListboxOption>
				</RuiListbox>
			</RuiComboboxListbox>
		</RuiCombobox>,
	);
	await customElements.whenDefined('rui-combobox');
	await settled();
	return {
		control: host.querySelector('.rui-combobox__control') as HTMLElement,
		clear: host.querySelector('[data-combobox-clear]') as HTMLButtonElement,
		toggle: host.querySelector('[data-combobox-trigger]') as HTMLButtonElement,
		focusTarget: host.querySelector('[data-combobox-input]') as HTMLElement,
	};
}

const controls: Array<[string, (disabled?: boolean) => Promise<Fixture>]> = [
	['RuiSelect', mountSelect],
	['RuiCombobox', mountCombobox],
];

describe.each(controls)('%s clear button visibility', (_name, mountControl) => {
	it('is hidden at rest and stays focusable and in the accessibility tree', async () => {
		const { clear } = await mountControl();
		expect(clear.hidden).toBe(false);
		expect(await opacityOf(clear)).toBe('0');
		expect(getComputedStyle(clear).display).not.toBe('none');
		expect(getComputedStyle(clear).visibility).toBe('visible');
		expect(clear.tabIndex).toBe(0);
		expect(clear.getAttribute('aria-label')).toBe('Clear selection');
	});

	it('shows while the pointer is over the control, not only over the button', async () => {
		const { control, clear } = await mountControl();
		await userEvent.hover(control);
		expect(await opacityOf(clear)).toBe('1');
		await userEvent.unhover(control);
		expect(await opacityOf(clear)).toBe('0');
	});

	it('shows while focus is inside the control and hides again once it leaves', async () => {
		const { clear, focusTarget } = await mountControl();
		focusTarget.focus();
		expect(await opacityOf(clear)).toBe('1');
		focusTarget.blur();
		expect(await opacityOf(clear)).toBe('0');
	});

	it('shows when keyboard focus lands on the clear button itself', async () => {
		const { clear } = await mountControl();
		await userEvent.keyboard('{Tab}');
		let guard = 0;
		while (document.activeElement !== clear && guard < 5) {
			await userEvent.keyboard('{Tab}');
			guard += 1;
		}
		expect(document.activeElement).toBe(clear);
		expect(clear.matches(':focus-visible')).toBe(true);
		expect(await opacityOf(clear)).toBe('1');
	});

	it('is always shown when the device cannot hover', async () => {
		const { clear } = await mountControl();
		expect(await opacityOf(clear)).toBe('0');
		await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
		await cdp().send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
		expect(matchMedia('(hover: none)').matches).toBe(true);
		expect(await opacityOf(clear)).toBe('1');
	});

	it('keeps a disabled clear button hidden at rest, muted when shown and not-allowed', async () => {
		const { control, clear, toggle } = await mountControl(true);
		expect(clear.disabled).toBe(true);
		expect(await opacityOf(clear)).toBe('0');
		expect(getComputedStyle(clear).cursor).toBe('not-allowed');
		await userEvent.hover(control);
		const muted = await opacityOf(clear);
		expect(muted).toBe(getComputedStyle(toggle).opacity);
		expect(Number(muted)).toBeGreaterThan(0);
		expect(Number(muted)).toBeLessThan(1);
	});
});
