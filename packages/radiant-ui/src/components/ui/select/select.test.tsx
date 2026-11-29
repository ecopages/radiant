import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'storybook/test';
import { userEvent as browserUserEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import {
	RuiSelect,
	RuiSelectClear,
	RuiSelectControl,
	RuiSelectListbox,
	RuiSelectToggle,
	RuiSelectTrigger,
	RuiSelectValue,
} from './select';
import { RuiListbox, RuiListboxOption } from '../listbox';
import { RuiSelect as RuiSelectElement } from './select.script';
void RuiSelectElement;

const OPTIONS = [
	{ value: 'cat', label: 'Cat' },
	{ value: 'dog', label: 'Dog' },
];

function mount(element: JsxRenderable): { host: HTMLElement; cleanup: () => void } {
	const host = document.createElement('div');
	document.body.appendChild(host);
	const root = createRoot(host);
	root.render(element);
	return {
		host,
		cleanup: () => {
			root.unmount();
			host.remove();
		},
	};
}

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-select');
	await customElements.whenDefined('rui-listbox');
	await Promise.resolve();
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

describe('RuiSelect', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('sizes and positions the popup to its trigger again after the element is moved and reconnected', async () => {
		const { host, cleanup } = mount(<RuiSelect options={OPTIONS} placeholder="Animals" />);
		await settled();
		const select = host.querySelector('rui-select') as HTMLElement;

		select.remove();
		host.append(select);
		await settled();

		const trigger = select.querySelector('[data-select-trigger]') as HTMLElement;
		const popup = select.querySelector('[data-select-listbox]') as HTMLElement;
		trigger.click();
		await settled();

		expect(popup.hidden).toBe(false);
		expect(popup.style.width).toBe(`${trigger.offsetWidth}px`);
		cleanup();
	});

	it('closes when focus leaves the select', async () => {
		const { host, cleanup } = mount(
			<>
				<RuiSelect options={OPTIONS} placeholder="Animals" />
				<button type="button">After</button>
			</>,
		);
		await settled();
		const trigger = host.querySelector('[data-select-trigger]') as HTMLElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;
		const after = host.querySelector(':scope > button') as HTMLButtonElement;

		trigger.click();
		await settled();
		trigger.focus();
		expect(popup.hidden).toBe(false);
		after.focus();
		await settled();

		expect(popup.hidden).toBe(true);
		cleanup();
	});

	it('stays open while focus moves into the popup', async () => {
		const { host, cleanup } = mount(<RuiSelect options={OPTIONS} placeholder="Animals" />);
		await settled();
		const trigger = host.querySelector('[data-select-trigger]') as HTMLElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;
		const option = host.querySelector('[data-select-listbox] [role="option"]') as HTMLElement;

		trigger.click();
		await settled();
		trigger.focus();
		option.tabIndex = -1;
		option.focus();
		await settled();

		expect(document.activeElement).toBe(option);
		expect(popup.hidden).toBe(false);
		cleanup();
	});

	it('keeps the popup open in multiple mode unless shouldCloseOnSelect is set', async () => {
		const { host, cleanup } = mount(<RuiSelect selectionMode="multiple" options={OPTIONS} placeholder="Animals" />);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;
		const options = Array.from(host.querySelectorAll('[data-select-listbox] [role="option"]')) as HTMLElement[];

		expect(trigger.tagName).toBe('DIV');
		trigger.click();
		await settled();
		expect(popup.hidden).toBe(false);

		options[0].click();
		await settled();
		expect(popup.hidden).toBe(false);
		expect(host.querySelector('rui-select')?.getAttribute('value')).toBe('cat');
		cleanup();
	});

	it('closes on select in multiple mode when shouldCloseOnSelect is true', async () => {
		const { host, cleanup } = mount(
			<RuiSelect selectionMode="multiple" shouldCloseOnSelect options={OPTIONS} placeholder="Animals" />,
		);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;
		const options = Array.from(host.querySelectorAll('[data-select-listbox] [role="option"]')) as HTMLElement[];

		trigger.click();
		await settled();
		options[0].click();
		await settled();

		expect(popup.hidden).toBe(true);
		expect(document.activeElement).toBe(trigger);
		cleanup();
	});

	it('opens on trigger focus when triggerKind is focus', async () => {
		const { host, cleanup } = mount(<RuiSelect triggerKind="focus" options={OPTIONS} placeholder="Animals" />);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;

		trigger.focus();
		await settled();

		expect(popup.hidden).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(trigger.hasAttribute('aria-activedescendant')).toBe(false);
		cleanup();
	});

	it('opens on click when triggerKind is focus without closing from focus-open', async () => {
		const { host, cleanup } = mount(<RuiSelect triggerKind="focus" options={OPTIONS} placeholder="Animals" />);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;

		await userEvent.click(trigger);
		await settled();

		expect(popup.hidden).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		cleanup();
	});

	it('opens on Tab when triggerKind is focus', async () => {
		const { host, cleanup } = mount(
			<>
				<button type="button">Before</button>
				<RuiSelect triggerKind="focus" options={OPTIONS} placeholder="Animals" />
			</>,
		);
		await settled();

		const before = host.querySelector('button') as HTMLButtonElement;
		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;

		before.focus();
		await userEvent.tab();
		await settled();

		expect(document.activeElement).toBe(trigger);
		expect(popup.hidden).toBe(false);
		cleanup();
	});

	it('does not open on trigger focus when triggerKind is manual', async () => {
		const { host, cleanup } = mount(<RuiSelect options={OPTIONS} placeholder="Animals" />);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;

		trigger.focus();
		await settled();

		expect(popup.hidden).toBe(true);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		cleanup();
	});

	it('opens on the next Tab after a focused click closes the listbox', async () => {
		const { host, cleanup } = mount(
			<>
				<button type="button">Before</button>
				<RuiSelect triggerKind="focus" options={OPTIONS} />
			</>,
		);
		await settled();

		const before = host.querySelector('button') as HTMLButtonElement;
		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;

		trigger.focus();
		await settled();
		await userEvent.click(trigger);
		await settled();
		expect(popup.hidden).toBe(true);

		before.focus();
		await userEvent.tab();
		await settled();
		expect(document.activeElement).toBe(trigger);
		expect(popup.hidden).toBe(false);
		cleanup();
	});

	it('does not suppress focus after an aborted pointer interaction', async () => {
		const { host, cleanup } = mount(<RuiSelect triggerKind="focus" options={OPTIONS} />);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;
		trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
		trigger.focus();
		await settled();

		expect(popup.hidden).toBe(false);
		cleanup();
	});

	it('opens once and stays open on a real pointer click when triggerKind is focus', async () => {
		const { host, cleanup } = mount(<RuiSelect triggerKind="focus" options={OPTIONS} placeholder="Animals" />);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const popup = host.querySelector('[data-select-listbox]') as HTMLElement;
		expect(customElements.get('rui-select')).toBe(RuiSelectElement);
		expect(trigger).not.toBeNull();
		expect(popup).not.toBeNull();

		await browserUserEvent.click(trigger);
		await settled();

		expect(document.activeElement).toBe(trigger);
		expect(popup.hidden).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		cleanup();
	});

	it('hides clear until a value exists, then restores the trigger on clear', async () => {
		const { host, cleanup } = mount(
			<RuiSelect value="cat" placeholder="Animals">
				<RuiSelectControl>
					<RuiSelectTrigger>
						<RuiSelectValue />
					</RuiSelectTrigger>
					<RuiSelectClear />
					<RuiSelectToggle />
				</RuiSelectControl>
				<RuiSelectListbox>
					<RuiListbox embedded>
						<RuiListboxOption value="cat">Cat</RuiListboxOption>
						<RuiListboxOption value="dog">Dog</RuiListboxOption>
					</RuiListbox>
				</RuiSelectListbox>
			</RuiSelect>,
		);
		await settled();

		const select = host.querySelector('rui-select') as RuiSelectElement;
		const trigger = host.querySelector('[data-select-trigger]') as HTMLDivElement;
		const clear = host.querySelector('[data-select-clear]') as HTMLButtonElement;

		expect(select.value).toEqual(['cat']);
		expect(clear.hidden).toBe(false);

		clear.click();
		await settled();

		expect(select.value).toEqual([]);
		expect(clear.hidden).toBe(true);
		expect(document.activeElement).toBe(trigger);
		cleanup();
	});

	it('wires the popup when its children are added after the element connects', async () => {
		const { host: source, cleanup: cleanupSource } = mount(<RuiSelect options={OPTIONS} label="Pets" />);
		await settled();
		const markup = (source.querySelector('rui-select') as RuiSelectElement).innerHTML;
		cleanupSource();

		const select = document.createElement('rui-select') as RuiSelectElement;
		document.body.append(select);
		select.innerHTML = markup;
		await settled();

		(select.querySelector('[data-select-trigger]') as HTMLElement).click();
		await settled();
		(select.querySelector('[role="option"][data-value="dog"]') as HTMLElement).click();
		await settled();

		expect(select.value).toEqual(['dog']);
	});

	describe('Tab in an open popup with an active option', () => {
		async function openWithKeyboard(element: JsxRenderable) {
			const mounted = mount(
				<>
					{element}
					<button type="button" data-after>
						After
					</button>
				</>,
			);
			await settled();
			const trigger = mounted.host.querySelector('[data-select-trigger]') as HTMLElement;
			const popup = mounted.host.querySelector('[data-select-listbox]') as HTMLElement;
			const select = mounted.host.querySelector('rui-select') as RuiSelectElement;
			trigger.focus();
			await browserUserEvent.keyboard('{ArrowDown}');
			await settled();
			expect(popup.hidden).toBe(false);
			return { ...mounted, popup, select, after: mounted.host.querySelector('[data-after]') };
		}

		it('keeps every pick in a multiple select that closes on select', async () => {
			const { select, popup, cleanup } = await openWithKeyboard(
				<RuiSelect selectionMode="multiple" shouldCloseOnSelect value="cat,dog" options={OPTIONS} />,
			);

			await browserUserEvent.tab();
			await settled();

			expect(select.value).toEqual(['cat', 'dog']);
			expect(popup.hidden).toBe(true);
			expect(document.activeElement?.closest('[data-tag]')).not.toBeNull();
			cleanup();
		});

		it('picks the active option in a single select that stays open on select, then closes', async () => {
			const { select, popup, after, cleanup } = await openWithKeyboard(
				<RuiSelect shouldCloseOnSelect={false} options={OPTIONS} />,
			);

			await browserUserEvent.tab();
			await settled();

			expect(select.value).toEqual(['cat']);
			expect(popup.hidden).toBe(true);
			expect(document.activeElement).toBe(after);
			cleanup();
		});

		it('picks the active option in a single select', async () => {
			const { select, popup, after, cleanup } = await openWithKeyboard(<RuiSelect options={OPTIONS} />);

			await browserUserEvent.tab();
			await settled();

			expect(select.value).toEqual(['cat']);
			expect(popup.hidden).toBe(true);
			expect(document.activeElement).toBe(after);
			cleanup();
		});
	});
});

describe('RuiSelect typeahead', () => {
	const COUNTRIES = [
		{ value: 'es', label: 'Spain' },
		{ value: 'se', label: 'Sweden' },
		{ value: 'ch', label: 'Switzerland' },
	];

	afterEach(() => {
		vi.useRealTimers();
		document.body.innerHTML = '';
	});

	async function openOnSpain() {
		const mounted = mount(<RuiSelect options={COUNTRIES} placeholder="Country" />);
		await settled();
		const trigger = mounted.host.querySelector('[data-select-trigger]') as HTMLElement;
		trigger.focus();
		await browserUserEvent.keyboard('{ArrowDown}');
		await settled();
		const active = () => document.getElementById(trigger.getAttribute('aria-activedescendant') ?? '')?.textContent;
		expect(active()).toBe('Spain');
		return { ...mounted, trigger, active };
	}

	it('moves the active option to the one a quickly typed prefix matches', async () => {
		const { active, cleanup } = await openOnSpain();

		await browserUserEvent.keyboard('sw');

		expect(active()).toBe('Sweden');
		cleanup();
	});

	it('cycles through the options starting with one character typed again a second later', async () => {
		const { active, cleanup } = await openOnSpain();
		vi.useFakeTimers({ toFake: ['Date'] });

		await browserUserEvent.keyboard('s');
		expect(active()).toBe('Sweden');
		vi.setSystemTime(Date.now() + 1000);
		await browserUserEvent.keyboard('s');

		expect(active()).toBe('Switzerland');
		cleanup();
	});

	it('opens a closed select on the option a typed character finds', async () => {
		const mounted = mount(<RuiSelect options={COUNTRIES} placeholder="Country" />);
		await settled();
		const trigger = mounted.host.querySelector('[data-select-trigger]') as HTMLElement;
		trigger.focus();
		vi.useFakeTimers({ toFake: ['Date'] });

		await browserUserEvent.keyboard('x');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		vi.setSystemTime(Date.now() + 1000);
		await browserUserEvent.keyboard('{Shift>}S{/Shift}');

		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(document.getElementById(trigger.getAttribute('aria-activedescendant') ?? '')?.textContent).toBe('Spain');
		mounted.cleanup();
	});
});
