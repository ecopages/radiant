import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent, within } from 'storybook/test';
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
	type RuiSelectOptionData,
} from './select';
import { RuiListbox, RuiListboxOption } from '../listbox';
import { RuiSelect as RuiSelectElement } from './select.script';
import { RuiLabel } from '../label';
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

	describe('chips of a multiple selection', () => {
		async function mountChips() {
			const mounted = mount(<RuiSelect selectionMode="multiple" value="cat,dog" options={OPTIONS} />);
			await settled();
			const select = mounted.host.querySelector('rui-select') as RuiSelectElement;
			const removed: string[] = [];
			select.addEventListener('rui-remove', (event) => removed.push((event as CustomEvent).detail.value));
			return { ...mounted, select, removed };
		}

		it('paints the chips without a tag group host and removes one with its button', async () => {
			const { host, select, removed, cleanup } = await mountChips();
			const chips = host.querySelectorAll<HTMLElement>('[data-tag-group] [data-rui-managed-list] [data-tag]');
			expect(host.querySelector('rui-tag-group')).toBeNull();
			expect(Array.from(chips, (chip) => chip.dataset.value)).toEqual(['cat', 'dog']);

			chips[0].querySelector<HTMLElement>('[data-tag-remove]')!.click();
			await settled();

			expect(select.value).toEqual(['dog']);
			expect(removed).toEqual(['cat']);
			expect(host.querySelectorAll('[data-tag-group] [data-rui-managed-list] [data-tag]')).toHaveLength(1);
			expect((host.querySelector('[data-select-listbox]') as HTMLElement).hidden).toBe(true);
			cleanup();
		});

		it('moves between the chips with the arrow keys and removes the focused one with Backspace', async () => {
			const { host, select, cleanup } = await mountChips();
			const [first, second] = Array.from(
				host.querySelectorAll<HTMLElement>('[data-tag-group] [data-rui-managed-list] [data-tag]'),
			);
			first.focus();

			await browserUserEvent.keyboard('{ArrowRight}');
			expect(document.activeElement).toBe(second);
			await browserUserEvent.keyboard('{Backspace}');
			await settled();

			expect(select.value).toEqual(['cat']);
			cleanup();
		});
	});

	describe('chip ids and focus', () => {
		const ANIMALS = [...OPTIONS, { value: 'fox', label: 'Fox' }];
		const chipsOf = (host: ParentNode) =>
			Array.from(host.querySelectorAll<HTMLElement>('[data-tag-group] [data-rui-managed-list] [data-tag]'));

		it('gives the chips of two selects different ids', async () => {
			const { host, cleanup } = mount(
				<>
					<RuiSelect selectionMode="multiple" value="cat,dog" options={ANIMALS} />
					<RuiSelect selectionMode="multiple" value="cat,dog" options={ANIMALS} />
				</>,
			);
			await settled();

			const ids = chipsOf(host).map((chip) => chip.id);
			expect(ids).toHaveLength(4);
			expect(new Set(ids).size).toBe(4);
			cleanup();
		});

		it('moves focus to the next chip, then the previous one, then the trigger when the focused chip is removed', async () => {
			const { host, cleanup } = mount(
				<RuiSelect selectionMode="multiple" value="cat,dog,fox" options={ANIMALS} />,
			);
			await settled();
			const trigger = host.querySelector('[data-select-trigger]') as HTMLElement;

			chipsOf(host)[1].focus();
			await browserUserEvent.keyboard('{Backspace}');
			await settled();
			expect(document.activeElement).toBe(chipsOf(host)[1]);
			expect(chipsOf(host)[1].dataset.value).toBe('fox');

			await browserUserEvent.keyboard('{Backspace}');
			await settled();
			expect(document.activeElement).toBe(chipsOf(host)[0]);
			expect(chipsOf(host)[0].dataset.value).toBe('cat');

			await browserUserEvent.keyboard('{Backspace}');
			await settled();
			expect(chipsOf(host)).toHaveLength(0);
			expect(document.activeElement).toBe(trigger);
			cleanup();
		});
	});

	describe('chip focus after several chips are removed at once', () => {
		it('moves focus to the nearest surviving chip before the removed ones', async () => {
			const options = [...OPTIONS, { value: 'fox', label: 'Fox' }, { value: 'owl', label: 'Owl' }];
			const { host, cleanup } = mount(
				<RuiSelect selectionMode="multiple" value="cat,dog,fox,owl" options={options} />,
			);
			await settled();
			const select = host.querySelector('rui-select') as RuiSelectElement;
			const chips = () =>
				Array.from(host.querySelectorAll<HTMLElement>('[data-tag-group] [data-rui-managed-list] [data-tag]'));
			chips()[3].focus();
			expect(document.activeElement).toBe(chips()[3]);

			select.value = ['cat'];
			await settled();

			expect(chips().map((chip) => chip.dataset.value)).toEqual(['cat']);
			expect(document.activeElement).toBe(chips()[0]);
			cleanup();
		});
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

describe('RuiSelect label outside a field', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('focuses the trigger when a label beside a select outside a field is pressed', async () => {
		const { host, cleanup } = mount(
			<div>
				<RuiLabel>Animal</RuiLabel>
				<RuiSelect options={OPTIONS} />
			</div>,
		);
		await settled();
		const trigger = host.querySelector('[data-select-trigger]') as HTMLElement;

		await browserUserEvent.click(host.querySelector('label') as HTMLElement);

		expect(document.activeElement).toBe(trigger);
		expect(within(host).getByRole('combobox', { name: 'Animal' })).toBe(trigger);
		cleanup();
	});
});

describe('RuiSelect option descriptions', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	const described = [
		{ value: 'free', label: 'Free', description: 'One project' },
		{ value: 'pro', label: 'Pro' },
	];

	it('describes its options and shows only the label of the picked one', async () => {
		const { host, cleanup } = mount(<RuiSelect label="Plan" options={described} />);
		await settled();

		const trigger = host.querySelector('[data-select-trigger]') as HTMLElement;
		trigger.click();
		await settled();
		const [free, pro] = Array.from(host.querySelectorAll<HTMLElement>('[role="option"]'));
		await expect.element(free).toHaveAccessibleName('Free');
		await expect.element(free).toHaveAccessibleDescription('One project');
		expect(pro.hasAttribute('aria-describedby')).toBe(false);

		free.click();
		await settled();

		expect(trigger.textContent?.trim()).toBe('Free');
		cleanup();
	});

	it('shows only the labels on the chips of a multiple selection', async () => {
		const { host, cleanup } = mount(
			<RuiSelect label="Plan" selectionMode="multiple" value={['free']} options={described} />,
		);
		await settled();

		const chips = Array.from(host.querySelectorAll<HTMLElement>('[data-rui-managed-list] [data-tag]'));
		expect(chips.map((chip) => chip.textContent?.trim())).toEqual(['Free']);
		cleanup();
	});

	it('links the descriptions that a later render brings to an open popup', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (options: RuiSelectOptionData[]) => <RuiSelect label="Plan" options={options} />;
		root.render(view([{ value: 'free', label: 'Free' }]));
		await settled();
		(host.querySelector('[data-select-trigger]') as HTMLElement).click();
		await settled();

		root.render(view([{ value: 'free', label: 'Free', description: 'One project' }]));
		await settled();
		const options = () => Array.from(host.querySelectorAll<HTMLElement>('[role="option"]'));
		await expect.element(options()[0]).toHaveAccessibleDescription('One project');

		root.render(
			view([
				{ value: 'free', label: 'Free', description: 'One project' },
				{ value: 'pro', label: 'Pro', description: 'Ten projects' },
			]),
		);
		await settled();
		await expect.element(options()[1]).toHaveAccessibleDescription('Ten projects');
		root.unmount();
	});
});
