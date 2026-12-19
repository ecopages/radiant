import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import {
	RuiCombobox,
	RuiComboboxControl,
	RuiComboboxInput,
	RuiComboboxListbox,
	RuiComboboxTrigger,
	type RuiComboboxOptionData,
} from './combobox';
import { RuiAutocomplete, RuiAutocompleteCollection } from '../autocomplete/autocomplete';
import { RuiListbox } from '../listbox/listbox';
import { RuiEmbeddedTagGroup } from './index';
import { RuiCombobox as RuiComboboxElement } from './combobox.script';
void RuiComboboxElement;

const OPTIONS = [
	{ value: 'de', label: 'Germany' },
	{ value: 'it', label: 'Italy' },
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
	await customElements.whenDefined('rui-combobox');
	await customElements.whenDefined('rui-listbox');
	await Promise.resolve();
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

const chipsOf = (host: ParentNode) =>
	Array.from(host.querySelectorAll<HTMLElement>('[data-tag-group] [data-rui-managed-list] [data-tag]'));

/**
 * The code that paints the chips loads on demand, so a test waits for them before it uses them.
 *
 * @remarks The first test of a run fetches that module, which can outlast the default wait under the full suite.
 */
async function paintedChips(host: ParentNode, count: number): Promise<HTMLElement[]> {
	await vi.waitFor(() => expect(chipsOf(host)).toHaveLength(count), { timeout: 4000 });
	return chipsOf(host);
}

describe('RuiCombobox', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('leaves its query input unmarked, so the field never reads it as the control before the host upgrades', async () => {
		const { host, cleanup } = mount(<RuiCombobox value="de" options={OPTIONS} placeholder="Country" />);
		await settled();

		expect(host.querySelector('[data-combobox-input]')?.hasAttribute('data-rui-control')).toBe(false);
		cleanup();
	});

	it('resolves the input from option values rather than raw data-value only', async () => {
		const { host, cleanup } = mount(<RuiCombobox value="de" options={OPTIONS} placeholder="Country" />);
		await settled();

		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		expect(input.value).toBe('Germany');
		cleanup();
	});

	it('keeps the popup open while toggling multiple values', async () => {
		const { host, cleanup } = mount(
			<RuiCombobox selectionMode="multiple" options={OPTIONS} placeholder="Countries" />,
		);
		await settled();

		const trigger = host.querySelector('[data-combobox-trigger]') as HTMLButtonElement;
		const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;
		const options = Array.from(host.querySelectorAll('[data-combobox-listbox] [role="option"]')) as HTMLElement[];
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;

		trigger.click();
		await settled();
		options[0].click();
		await settled();
		options[1].click();
		await settled();

		expect(popup.hidden).toBe(false);
		expect(combobox.value).toEqual(['de', 'it']);
		cleanup();
	});

	it('shows every option again after a native form reset clears the typed filter', async () => {
		const { host, cleanup } = mount(
			<form>
				<RuiCombobox options={OPTIONS} placeholder="Country" />
			</form>,
		);
		await settled();

		const form = host.querySelector('form') as HTMLFormElement;
		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const options = Array.from(host.querySelectorAll('[data-combobox-listbox] [role="option"]')) as HTMLElement[];

		await userEvent.type(input, 'ita');
		await settled();
		expect(options.filter((option) => !option.hidden)).toHaveLength(1);

		form.reset();
		await settled();

		expect(input.value).toBe('');
		expect(options.every((option) => !option.hidden)).toBe(true);
		cleanup();
	});

	it('keeps the typed filter of a multiple selection when the selection is set programmatically', async () => {
		const { host, cleanup } = mount(<RuiCombobox selectionMode="multiple" options={OPTIONS} value="de" />);
		await settled();

		const combobox = host.querySelector('rui-combobox') as HTMLElement & { value: string[] };
		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		await userEvent.type(input, 'ita');
		await settled();

		combobox.value = ['de'];
		await settled();

		expect(input.value).toBe('ita');
		combobox.value = ['it'];
		await settled();
		expect(input.value).toBe('ita');
		cleanup();
	});

	it('opens on the next Tab after selecting closes the listbox with the input focused', async () => {
		const { host, cleanup } = mount(
			<>
				<button type="button">Before</button>
				<RuiCombobox triggerKind="focus" options={OPTIONS} placeholder="Country" />
			</>,
		);
		await settled();

		const before = host.querySelector('button') as HTMLButtonElement;
		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;
		const options = Array.from(host.querySelectorAll('[data-combobox-listbox] [role="option"]')) as HTMLElement[];

		await userEvent.click(input);
		await settled();
		expect(popup.hidden).toBe(false);

		await userEvent.click(options[0]);
		await settled();
		expect(popup.hidden).toBe(true);
		expect(document.activeElement).toBe(input);

		before.focus();
		await userEvent.tab();
		await settled();
		expect(document.activeElement).toBe(input);
		expect(popup.hidden).toBe(false);
		cleanup();
	});

	it('points the input and trigger aria-controls at the listbox id', async () => {
		const { host, cleanup } = mount(<RuiCombobox options={OPTIONS} placeholder="Country" />);
		await settled();

		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const trigger = host.querySelector('[data-combobox-trigger]') as HTMLButtonElement;
		const listbox = host.querySelector('[role="listbox"]') as HTMLElement;
		expect(listbox.id).not.toBe('');
		listbox.id = 'preset-listbox-id';
		trigger.click();
		await settled();
		(host.querySelector('[role="option"]') as HTMLElement).click();
		await settled();
		expect(input.getAttribute('aria-controls')).toBe(listbox.id);
		expect(trigger.getAttribute('aria-controls')).toBe(listbox.id);
		expect(document.getElementById(input.getAttribute('aria-controls') as string)).toBe(listbox);
		cleanup();
	});

	it('clears the value on Escape when the closed input text was erased', async () => {
		const { host, cleanup } = mount(<RuiCombobox value="de" options={OPTIONS} placeholder="Country" />);
		await settled();

		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		const changes: unknown[] = [];
		combobox.addEventListener('change', (event) => {
			if (event.target === combobox) changes.push(combobox.value);
		});

		await userEvent.click(input);
		await userEvent.clear(input);
		await settled();
		for (let i = 0; i < 3 && !popup.hidden; i++) {
			await userEvent.keyboard('{Escape}');
			await settled();
		}
		expect(popup.hidden).toBe(true);
		expect(input.value).toBe('');
		expect(combobox.value).toEqual(['de']);

		await userEvent.keyboard('{Escape}');
		await settled();
		expect(combobox.value).toEqual([]);
		expect(changes.at(-1)).toEqual([]);
		cleanup();
	});

	describe('chips of a multiple selection', () => {
		async function mountChips(props: { disabled?: boolean } = {}) {
			const mounted = mount(
				<form>
					<RuiCombobox
						name="countries"
						selectionMode="multiple"
						value="de,it"
						options={OPTIONS}
						placeholder="Countries"
						disabled={props.disabled}
					/>
				</form>,
			);
			await settled();
			const combobox = mounted.host.querySelector('rui-combobox') as RuiComboboxElement;
			const removed: string[] = [];
			combobox.addEventListener('rui-remove', (event) => removed.push((event as CustomEvent).detail.value));
			await paintedChips(mounted.host, 2);
			const chips = () => chipsOf(mounted.host);
			return { ...mounted, combobox, removed, chips };
		}

		it.each(['click', 'Enter', ' '])(
			'keeps the popup closed on %j from a chip that cannot remove yet',
			async (press) => {
				const { host, cleanup } = mount(
					<RuiCombobox selectionMode="multiple" value="de,it" options={OPTIONS} />,
				);

				expect(chipsOf(host)).toHaveLength(0);
				const remove = host.querySelector<HTMLElement>('[data-tag-group] [data-tag-remove]')!;
				if (press === 'click') {
					remove.click();
				} else {
					remove.dispatchEvent(new KeyboardEvent('keydown', { key: press, bubbles: true, cancelable: true }));
				}

				expect(host.querySelector('[data-combobox-input]')!.getAttribute('aria-expanded')).not.toBe('true');
				await paintedChips(host, 2);
				cleanup();
			},
		);

		it('paints the chips without a tag group or listbox host, so only the combobox is in the form', async () => {
			const { host, chips, cleanup } = await mountChips();
			const form = host.querySelector('form') as HTMLFormElement;

			expect(host.querySelector('rui-tag-group, rui-listbox')).toBeNull();
			expect(chips().map((chip) => chip.dataset.value)).toEqual(['de', 'it']);
			expect(chips().map((chip) => chip.getAttribute('role'))).toEqual(['listitem', 'listitem']);
			expect(host.querySelector('[data-rui-managed-list]')?.getAttribute('role')).toBe('list');
			expect(
				Array.from(form.elements, (element) => element.localName).filter((name) => name.includes('-')),
			).toEqual(['rui-combobox']);
			expect(new FormData(form).getAll('countries')).toEqual(['de', 'it']);
			cleanup();
		});

		it('removes a chip with its button and announces it with rui-remove', async () => {
			const { host, combobox, removed, chips, cleanup } = await mountChips();

			chips()[0].querySelector<HTMLElement>('[data-tag-remove]')!.click();
			await settled();

			expect(combobox.value).toEqual(['it']);
			expect(removed).toEqual(['de']);
			expect(chips().map((chip) => chip.dataset.value)).toEqual(['it']);
			expect(new FormData(host.querySelector('form') as HTMLFormElement).getAll('countries')).toEqual(['it']);
			cleanup();
		});

		it('gives the chips of two comboboxes different ids', async () => {
			const { host, cleanup } = mount(
				<>
					<RuiCombobox selectionMode="multiple" value="de,it" options={OPTIONS} />
					<RuiCombobox selectionMode="multiple" value="de,it" options={OPTIONS} />
				</>,
			);
			await settled();

			const ids = (await paintedChips(host, 4)).map((chip) => chip.id);
			expect(new Set(ids).size).toBe(4);
			cleanup();
		});

		it('moves focus to the next chip, then the previous one, then the input when the focused chip is removed', async () => {
			const { host, chips, cleanup } = await mountChips();
			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;

			chips()[0].focus();
			await userEvent.keyboard('{Delete}');
			await settled();
			expect(chips().map((chip) => chip.dataset.value)).toEqual(['it']);
			expect(document.activeElement).toBe(chips()[0]);

			await userEvent.keyboard('{Delete}');
			await settled();
			expect(chips()).toHaveLength(0);
			expect(document.activeElement).toBe(input);
			cleanup();
		});

		it('moves between the chips with the arrow keys and removes the focused one with Delete', async () => {
			const { combobox, removed, chips, cleanup } = await mountChips();
			const [first, second] = chips();
			first.focus();

			await userEvent.keyboard('{ArrowRight}');
			expect(document.activeElement).toBe(second);
			await userEvent.keyboard('{Delete}');
			await settled();

			expect(combobox.value).toEqual(['de']);
			expect(removed).toEqual(['it']);
			cleanup();
		});

		it('keeps the chips of a disabled combobox out of the tab order and does not remove one', async () => {
			const { combobox, removed, chips, cleanup } = await mountChips({ disabled: true });
			const [first] = chips();

			expect(chips().map((chip) => chip.tabIndex)).toEqual([-1, -1]);
			expect(first.querySelector<HTMLButtonElement>('[data-tag-remove]')!.disabled).toBe(true);
			first.focus();
			await userEvent.keyboard('{Backspace}');
			await settled();

			expect(combobox.value).toEqual(['de', 'it']);
			expect(removed).toEqual([]);
			cleanup();
		});
	});

	it('keeps chips when Escape runs on a closed multiple-mode combobox with empty text', async () => {
		const { host, cleanup } = mount(
			<RuiCombobox selectionMode="multiple" value="de,it" options={OPTIONS} placeholder="Countries" />,
		);
		await settled();

		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		const before = [...combobox.value];
		expect(before.length).toBeGreaterThan(0);
		input.focus();
		await userEvent.keyboard('{Escape}');
		await settled();
		expect(combobox.value).toEqual(before);
		cleanup();
	});

	it('keeps every pick when Tab leaves an open multiple-mode combobox with an active option', async () => {
		const { host, cleanup } = mount(
			<>
				<RuiCombobox selectionMode="multiple" value="de,it" options={OPTIONS} placeholder="Countries" />
				<button type="button" data-after>
					After
				</button>
			</>,
		);
		await settled();

		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		input.focus();
		await userEvent.keyboard('{ArrowDown}');
		await settled();
		expect(popup.hidden).toBe(false);
		expect(input.getAttribute('aria-activedescendant')).toBeTruthy();

		await userEvent.tab();
		await settled();

		expect(combobox.value).toEqual(['de', 'it']);
		expect(popup.hidden).toBe(true);
		expect(document.activeElement).toBe(host.querySelector('[data-after]'));
		cleanup();
	});

	it('picks the active option when Tab leaves an open single-mode combobox', async () => {
		const { host, cleanup } = mount(
			<>
				<RuiCombobox options={OPTIONS} placeholder="Country" />
				<button type="button" data-after>
					After
				</button>
			</>,
		);
		await settled();

		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		input.focus();
		await userEvent.keyboard('{ArrowDown}');
		await settled();
		expect(popup.hidden).toBe(false);

		await userEvent.tab();
		await settled();

		expect(combobox.value).toEqual(['de']);
		expect(popup.hidden).toBe(true);
		expect(document.activeElement).toBe(host.querySelector('[data-after]'));
		cleanup();
	});

	it('wires the popup when its children are added after the element connects', async () => {
		const { host: source, cleanup: cleanupSource } = mount(<RuiCombobox options={OPTIONS} placeholder="Country" />);
		await settled();
		const markup = (source.querySelector('rui-combobox') as RuiComboboxElement).innerHTML;
		cleanupSource();

		const combobox = document.createElement('rui-combobox') as RuiComboboxElement;
		document.body.append(combobox);
		combobox.innerHTML = markup;
		await settled();

		(combobox.querySelector('[data-combobox-trigger]') as HTMLElement).click();
		await settled();
		(combobox.querySelector('[role="option"][data-value="it"]') as HTMLElement).click();
		await settled();

		expect(combobox.value).toEqual(['it']);
	});

	describe('options that arrive after the input event', () => {
		function addOptions(host: HTMLElement, labels: string[]): void {
			const listbox = host.querySelector('[role="listbox"]') as HTMLElement;
			for (const label of labels) {
				const option = document.createElement('div');
				option.setAttribute('role', 'option');
				option.setAttribute('data-value', label.toLowerCase());
				option.textContent = label;
				listbox.append(option);
			}
		}

		it('opens the listbox when suggestions load after the visitor typed', async () => {
			const { host, cleanup } = mount(<RuiCombobox options={[]} placeholder="Search" />);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;

			await userEvent.type(input, 'chair');
			await settled();
			expect(popup.hidden).toBe(true);

			addOptions(host, ['Chair', 'Table', 'Armchair']);
			await settled();

			expect(popup.hidden).toBe(false);
			expect(input.getAttribute('aria-expanded')).toBe('true');
			const visible = Array.from(host.querySelectorAll<HTMLElement>('[role="option"]')).filter(
				(option) => !option.hidden,
			);
			expect(visible.map((option) => option.textContent)).toEqual(['Chair', 'Armchair']);
			cleanup();
		});

		it('stays closed while none of the arriving options matches the typed text', async () => {
			const { host, cleanup } = mount(<RuiCombobox options={[]} placeholder="Search" />);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;

			await userEvent.type(input, 'chair');
			addOptions(host, ['Table']);
			await settled();
			expect(popup.hidden).toBe(true);

			addOptions(host, ['Chair']);
			await settled();
			expect(popup.hidden).toBe(false);
			cleanup();
		});

		it('keeps the listbox closed after the visitor dismissed it', async () => {
			const { host, cleanup } = mount(<RuiCombobox options={[]} placeholder="Search" />);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;

			await userEvent.type(input, 'chair');
			addOptions(host, ['Chair']);
			await settled();
			expect(popup.hidden).toBe(false);

			await userEvent.keyboard('{Escape}');
			addOptions(host, ['Armchair']);
			await settled();

			expect(popup.hidden).toBe(true);
			cleanup();
		});

		it('keeps the listbox closed for options that arrive after a selection', async () => {
			const { host, cleanup } = mount(<RuiCombobox options={OPTIONS} placeholder="Search" />);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;

			await userEvent.type(input, 'ita');
			await settled();
			expect(popup.hidden).toBe(false);
			await userEvent.click(host.querySelector('[role="option"][data-value="it"]') as HTMLElement);
			await settled();
			expect(popup.hidden).toBe(true);

			addOptions(host, ['Italian']);
			await settled();

			expect(popup.hidden).toBe(true);
			cleanup();
		});

		it('does not open for options added while the input is empty', async () => {
			const { host, cleanup } = mount(<RuiCombobox options={[]} placeholder="Search" />);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;

			input.focus();
			addOptions(host, ['Chair']);
			await settled();

			expect(popup.hidden).toBe(true);
			cleanup();
		});

		it('does not open for options added while the input is not focused', async () => {
			const { host, cleanup } = mount(<RuiCombobox options={[]} placeholder="Search" />);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;

			await userEvent.type(input, 'chair');
			input.blur();
			addOptions(host, ['Chair']);
			await settled();

			expect(popup.hidden).toBe(true);
			cleanup();
		});

		it('stays closed for a manual trigger kind', async () => {
			const { host, cleanup } = mount(<RuiCombobox options={[]} triggerKind="manual" placeholder="Search" />);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const popup = host.querySelector('[data-combobox-listbox]') as HTMLElement;

			await userEvent.type(input, 'chair');
			addOptions(host, ['Chair']);
			await settled();

			expect(popup.hidden).toBe(true);
			cleanup();
		});
	});

	describe('text typed before the script loads', () => {
		it('opens the filtered listbox for a focused input when the script loads after the visitor typed', async () => {
			const { host: source, cleanup: cleanupSource } = mount(
				<RuiCombobox options={[...OPTIONS, { value: 'oak', label: 'Oak table' }]} placeholder="Search" />,
			);
			await settled();
			const markup = (source.querySelector('rui-combobox') as RuiComboboxElement).innerHTML;
			cleanupSource();

			const tag = 'rui-combobox-late';
			const stage = document.createElement('div');
			document.body.append(stage);
			stage.innerHTML = `<${tag}>${markup}</${tag}>`;
			const input = stage.querySelector('[data-combobox-input]') as HTMLInputElement;
			input.focus();
			input.value = 'oak';
			expect(stage.querySelector(tag)).not.toBeInstanceOf(RuiComboboxElement);

			customElements.define(tag, class extends RuiComboboxElement {});
			await settled();

			const popup = stage.querySelector('[data-combobox-listbox]') as HTMLElement;
			expect(stage.querySelector(tag)).toBeInstanceOf(RuiComboboxElement);
			expect(stage.querySelector('[data-combobox-input]')).toBe(input);
			expect(document.activeElement).toBe(input);
			expect(input.value).toBe('oak');
			expect(popup.hidden).toBe(false);
			const visible = Array.from(stage.querySelectorAll<HTMLElement>('[role="option"]')).filter(
				(option) => !option.hidden,
			);
			expect(visible.map((option) => option.textContent?.trim())).toEqual(['Oak table']);
		});

		it('shows every option when a selected label replaces typed text that had already filtered', async () => {
			const { host: source, cleanup: cleanupSource } = mount(<RuiCombobox options={OPTIONS} />);
			await settled();
			const markup = (source.querySelector('rui-combobox') as RuiComboboxElement).innerHTML;
			cleanupSource();

			const tag = 'rui-combobox-late-selected';
			const stage = document.createElement('div');
			document.body.append(stage);
			stage.innerHTML = `<${tag} value="it">${markup}</${tag}>`;
			const input = stage.querySelector('[data-combobox-input]') as HTMLInputElement;
			await userEvent.type(input, 'ger');

			customElements.define(tag, class extends RuiComboboxElement {});
			await settled();

			expect(input.value).toBe('Italy');
			const hidden = Array.from(stage.querySelectorAll<HTMLElement>('[role="option"]')).filter(
				(option) => option.hidden,
			);
			expect(hidden).toEqual([]);
		});

		it('opens for suggestions that arrive after a late upgrade kept the typed text', async () => {
			const tag = 'rui-combobox-late-empty';
			const stage = document.createElement('div');
			document.body.append(stage);
			stage.innerHTML = `<${tag}><div data-ref="root"><input data-combobox-input /><div data-combobox-listbox hidden><div role="listbox"></div></div></div></${tag}>`;
			const input = stage.querySelector('[data-combobox-input]') as HTMLInputElement;
			input.focus();
			input.value = 'chair';

			customElements.define(tag, class extends RuiComboboxElement {});
			await settled();
			const popup = stage.querySelector('[data-combobox-listbox]') as HTMLElement;
			expect(popup.hidden).toBe(true);

			const option = document.createElement('div');
			option.setAttribute('role', 'option');
			option.setAttribute('data-value', 'chair');
			option.textContent = 'Chair';
			(stage.querySelector('[role="listbox"]') as HTMLElement).append(option);
			await settled();

			expect(input.value).toBe('chair');
			expect(popup.hidden).toBe(false);
		});
	});
});

describe('RuiCombobox option descriptions', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each([
		['text', 'Free', 'Pro'],
		['composed', <strong>Free</strong>, <strong>Pro</strong>],
	])(
		'filters %s labels without matching descriptions and puts only the label in the input',
		async (_kind, freeLabel, proLabel) => {
			const { host, cleanup } = mount(
				<RuiCombobox
					label="Plan"
					options={[
						{ value: 'free', label: freeLabel, description: 'One project' },
						{ value: 'pro', label: proLabel, description: 'Ten projects, free support' },
					]}
				/>,
			);
			await settled();

			const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
			const [free, pro] = Array.from(host.querySelectorAll<HTMLElement>('[role="option"]'));
			await userEvent.type(input, 'free');
			await settled();

			expect([free.hidden, pro.hidden]).toEqual([false, true]);
			await expect.element(free).toHaveAccessibleName('Free');
			await expect.element(free).toHaveAccessibleDescription('One project');

			free.click();
			await settled();

			expect(input.value).toBe('Free');
			cleanup();
		},
	);

	it('links the descriptions that a later render brings to an open popup', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (options: RuiComboboxOptionData[]) => <RuiCombobox label="Plan" options={options} />;
		root.render(view([{ value: 'free', label: 'Free' }]));
		await settled();
		(host.querySelector('[data-combobox-trigger]') as HTMLElement).click();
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

	it('names the chip list with `selectedOptionsLabel`, also after it changes', async () => {
		const view = (label: string) => (
			<RuiCombobox selectionMode="multiple" value="de" options={OPTIONS} selectedOptionsLabel={label} />
		);
		const listName = () => host.querySelector('[data-rui-managed-list]')?.getAttribute('aria-label');
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		root.render(view('Choix'));
		await settled();
		await paintedChips(host, 1);
		expect(listName()).toBe('Choix');

		root.render(view('Auswahl'));

		await vi.waitFor(() => expect(listName()).toBe('Auswahl'));
		root.unmount();
	});
});

const FRUITS = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
];

const composed = (wrap: (list: JsxRenderable) => JsxRenderable) => (
	<RuiCombobox value="banana">
		<RuiComboboxControl>
			<RuiComboboxInput />
			<RuiComboboxTrigger />
		</RuiComboboxControl>
		<RuiComboboxListbox>{wrap(<RuiListbox embedded options={FRUITS} value={['banana']} />)}</RuiComboboxListbox>
	</RuiCombobox>
);

describe.each([
	['options API', () => <RuiCombobox options={FRUITS} value="banana" />],
	[
		'composed rui-autocomplete',
		() =>
			composed((list) => (
				<RuiAutocomplete>
					<RuiAutocompleteCollection>{list}</RuiAutocompleteCollection>
				</RuiAutocomplete>
			)),
	],
	['composed listbox', () => composed((list) => list)],
])('RuiCombobox with a selection, %s', (_path, view) => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	async function setup() {
		const { host } = mount(view());
		await settled();
		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const trigger = host.querySelector('[data-combobox-trigger]') as HTMLButtonElement;
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		const options = () => Array.from(host.querySelectorAll<HTMLElement>('[role="option"]'));
		const shown = () =>
			options()
				.filter((option) => !option.hidden)
				.map((option) => option.dataset.value);
		const marked = () =>
			options()
				.filter((option) => option.getAttribute('aria-selected') === 'true')
				.map((option) => option.dataset.value);
		const active = () => document.getElementById(input.getAttribute('aria-activedescendant') ?? '')?.dataset.value;
		return { input, trigger, combobox, options, shown, marked, active };
	}

	it('shows every option, with the selected one marked, when the trigger opens it', async () => {
		const { input, trigger, shown, marked } = await setup();
		expect(input.value).toBe('Banana');

		trigger.click();
		await settled();

		expect(shown()).toEqual(['apple', 'banana', 'cherry']);
		expect(marked()).toEqual(['banana']);
	});

	it('shows every option when ArrowDown opens it, and starts on the selected one', async () => {
		const { input, shown, active, combobox } = await setup();
		input.focus();

		await userEvent.keyboard('{ArrowDown}');
		await settled();

		expect(shown()).toEqual(['apple', 'banana', 'cherry']);
		expect(active()).toBe('banana');
		await userEvent.keyboard('{Tab}');
		expect(combobox.value).toEqual(['banana']);
	});

	it('moves to the selected option on the first ArrowDown after the trigger opened it', async () => {
		const { trigger, active } = await setup();
		trigger.click();
		await settled();

		await userEvent.keyboard('{ArrowDown}');
		expect(active()).toBe('banana');
		await userEvent.keyboard('{ArrowDown}');
		expect(active()).toBe('cherry');
	});

	it('shows every option again after a selection from a filtered list', async () => {
		const { input, trigger, options, shown, marked } = await setup();
		await userEvent.fill(input, 'che');
		await settled();
		expect(shown()).toEqual(['cherry']);

		options()[2].click();
		await settled();
		trigger.click();
		await settled();

		expect(input.value).toBe('Cherry');
		expect(shown()).toEqual(['apple', 'banana', 'cherry']);
		expect(marked()).toEqual(['cherry']);
	});

	it('shows every option after the value is set from code', async () => {
		const { input, trigger, combobox, shown } = await setup();

		combobox.value = ['apple'];
		await settled();
		trigger.click();
		await settled();

		expect(input.value).toBe('Apple');
		expect(shown()).toEqual(['apple', 'banana', 'cherry']);
	});

	it('filters by the text once it is edited, also after a reopen', async () => {
		const { input, trigger, shown } = await setup();
		await userEvent.fill(input, 'an');
		await settled();
		expect(shown()).toEqual(['banana']);

		trigger.click();
		await settled();
		trigger.click();
		await settled();

		expect(shown()).toEqual(['banana']);
	});

	it('filters when the edited text is the selected label again', async () => {
		const { input, shown } = await setup();
		await userEvent.fill(input, 'Banan');
		await userEvent.type(input, 'a');
		await settled();

		expect(shown()).toEqual(['banana']);
	});
});

describe('RuiCombobox that stays open on a single selection', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('moves on from the picked option after the list unfilters', async () => {
		const { host } = mount(<RuiCombobox options={FRUITS} shouldCloseOnSelect={false} />);
		await settled();
		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;

		await userEvent.type(input, 'ban');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await settled();
		await userEvent.keyboard('{ArrowDown}');

		const activeId = input.getAttribute('aria-activedescendant') ?? '';
		expect(document.getElementById(activeId)?.dataset.value).toBe('cherry');
	});
});

describe('RuiCombobox when its options change', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	const one = [{ value: '1', label: 'One' }];
	const uno = [{ value: '1', label: 'Uno' }];

	async function setup(options: RuiComboboxOptionData[]) {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (next: RuiComboboxOptionData[]) => <RuiCombobox label="Number" value="1" options={next} />;
		root.render(view(options));
		await settled();
		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		const render = async (next: RuiComboboxOptionData[]) => {
			root.render(view(next));
			await settled();
		};
		return { host, input, render };
	}

	it('shows the new label of the selected value', async () => {
		const { input, render } = await setup(one);

		await render(uno);

		expect(input.value).toBe('Uno');
	});

	it('shows the label once the options of a preset value arrive', async () => {
		const { input, render } = await setup([]);

		await render(one);

		expect(input.value).toBe('One');
	});

	it('follows a label changed in place', async () => {
		const { host, input } = await setup(one);
		const option = host.querySelector('[role="option"]')!;
		option.removeAttribute('data-label');
		const walker = document.createTreeWalker(option, NodeFilter.SHOW_TEXT);
		let text = walker.nextNode() as Text;
		while (text.data !== 'One') text = walker.nextNode() as Text;

		text.data = 'Uno';

		await vi.waitFor(() => expect(input.value).toBe('Uno'));
	});

	it('keeps the text the visitor is typing', async () => {
		const { input, render } = await setup(one);
		await userEvent.fill(input, 'Tw');

		await render(uno);

		expect(input.value).toBe('Tw');
	});

	it('keeps the label when the selected option leaves the list', async () => {
		const { input, render } = await setup(one);

		await render([{ value: '2', label: 'Two' }]);

		expect(input.value).toBe('One');
	});

	it('keeps the picked label when `change` empties the results', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (options: RuiComboboxOptionData[], value?: string[]) => (
			<RuiCombobox label="Number" value={value} options={options} />
		);
		root.render(view(one));
		await settled();
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		const input = host.querySelector('[data-combobox-input]') as HTMLInputElement;
		combobox.addEventListener('change', () => root.render(view([], combobox.value)));

		await userEvent.fill(input, 'On');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await settled();

		expect(input.value).toBe('One');
	});

	it('shows the picked label in an input that `change` replaces', async () => {
		const { host, input } = await setup([...one, { value: '2', label: 'Two' }]);
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		const replaceInput = () => {
			const next = input.cloneNode() as HTMLInputElement;
			next.value = '';
			input.replaceWith(next);
		};
		// Removing the focused input fires `change` again, from inside this listener.
		combobox.addEventListener('change', replaceInput, { once: true });

		await userEvent.clear(input);
		await userEvent.type(input, 'Tw');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await settled();

		expect(host.querySelector<HTMLInputElement>('[data-combobox-input]')!.value).toBe('Two');
	});

	it('marks the option that takes the selected value', async () => {
		const { host } = await setup([{ value: '2', label: 'Two' }]);
		const option = host.querySelector('[role="option"]')!;

		option.setAttribute('data-value', '1');

		await vi.waitFor(() => expect(option.getAttribute('aria-selected')).toBe('true'));
	});

	it('shows the label of a selected option that starts without one', async () => {
		const { input, render } = await setup([{ value: '1', label: '' }]);

		await render(one);

		expect(input.value).toBe('One');
	});

	it('relabels the chips of a multiple selection', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (options: RuiComboboxOptionData[]) => (
			<RuiCombobox label="Number" selectionMode="multiple" value="1" options={options} />
		);
		root.render(view(one));
		await paintedChips(host, 1);

		root.render(view(uno));

		await vi.waitFor(() => expect(chipsOf(host)[0].textContent?.trim()).toBe('Uno'));
	});
});

describe('RuiCombobox with composed chips and no `tags`', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('keeps focus on a chip when the parent renders again after a removal', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const view = (value: string[]) => (
			<RuiCombobox selectionMode="multiple" value={value} label="Countries">
				<RuiComboboxControl>
					<div data-combobox-value>
						<RuiEmbeddedTagGroup />
					</div>
					<RuiComboboxInput />
				</RuiComboboxControl>
				<RuiComboboxListbox>
					<RuiListbox embedded selectionMode="multiple" options={OPTIONS} />
				</RuiComboboxListbox>
			</RuiCombobox>
		);
		root.render(view(['de', 'it']));
		const [first] = await paintedChips(host, 2);
		const combobox = host.querySelector('rui-combobox') as RuiComboboxElement;
		combobox.addEventListener('change', () => root.render(view(combobox.value)));
		first.querySelector<HTMLElement>('[data-tag-remove]')!.focus();

		await userEvent.keyboard('{Enter}');
		await settled();

		const [remaining] = await paintedChips(host, 1);
		expect(document.activeElement).toBe(remaining);
	});
});
