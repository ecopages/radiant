import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { userEvent } from 'storybook/test';
import { RuiButton } from './button';
import { RuiCombobox, RuiComboboxClear, RuiComboboxInput, RuiComboboxListbox } from './combobox';
import { RuiCombobox as RuiComboboxElement } from './combobox/combobox.script';
import { RuiDateField } from './date-field';
import { RuiDateField as RuiDateFieldElement } from './date-field/date-field.script';
import { RuiDateInput } from './date-input';
import { RuiDateInput as RuiDateInputElement } from './date-input/date-input.script';
import { RuiDateRangePicker } from './date-range-picker';
import { RuiDateRangePicker as RuiDateRangePickerElement } from './date-range-picker/date-range-picker.script';
import { RuiDialog, RuiDialogClose } from './dialog';
import { RuiDialog as RuiDialogElement } from './dialog/dialog.script';
import { RuiMenubar, RuiMenubarMenu, RuiMenubarMenuItem } from './menubar';
import { RuiMenubar as RuiMenubarElement } from './menubar/menubar.script';
import { RuiMenuButton, RuiMenuButtonContent, RuiMenuButtonItem, RuiMenuButtonTrigger } from './menu-button';
import { RuiMenuButton as RuiMenuButtonElement } from './menu-button/menu-button.script';
import { RuiSelect, RuiSelectClear, RuiSelectListbox, RuiSelectTrigger } from './select';
import { RuiSelect as RuiSelectElement } from './select/select.script';
import { RuiToolbar } from './toolbar';
import { RuiToolbar as RuiToolbarElement } from './toolbar/toolbar.script';

void RuiComboboxElement;
void RuiDateFieldElement;
void RuiDateInputElement;
void RuiDateRangePickerElement;
void RuiDialogElement;
void RuiMenuButtonElement;
void RuiMenubarElement;
void RuiSelectElement;
void RuiToolbarElement;

const cleanups: Array<() => void> = [];

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) {
		cleanup();
	}
	document.body.innerHTML = '';
});

async function settle(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

async function mount(content: JsxRenderable): Promise<HTMLDivElement> {
	const container = document.body.appendChild(document.createElement('div'));
	const root = createRoot(container);
	root.render(content);
	cleanups.push(() => root.unmount());
	await settle();
	return container;
}

function query<T extends Element>(selector: string): T {
	const element = document.querySelector<T>(selector);
	if (!element) {
		throw new Error(`missing ${selector}`);
	}
	return element;
}

type CheckboxHandlers = Record<'on:click' | 'on:input' | 'on:change', () => void>;
type HostHandlers = Record<'on:input' | 'on:change', () => void>;

const popups: Array<
	[string, string, (checkbox: CheckboxHandlers, host: HostHandlers, portal: boolean) => JsxRenderable]
> = [
	[
		'select',
		'[data-select-trigger]',
		(checkbox, host, portal) => (
			<RuiSelect portal={portal} {...host}>
				<RuiSelectTrigger>Columns</RuiSelectTrigger>
				<RuiSelectListbox>
					<input type="checkbox" data-app-check {...checkbox} />
				</RuiSelectListbox>
			</RuiSelect>
		),
	],
	[
		'combobox',
		'[data-combobox-input]',
		(checkbox, host, portal) => (
			<RuiCombobox portal={portal} {...host}>
				<RuiComboboxInput />
				<RuiComboboxListbox>
					<div role="listbox">
						<div role="option" data-value="a">
							A
						</div>
					</div>
					<input type="checkbox" data-app-check {...checkbox} />
				</RuiComboboxListbox>
			</RuiCombobox>
		),
	],
];

describe.each(popups)('an app checkbox inside a %s popup', (name, opener, view) => {
	it.each([false, true])('runs its own handlers and none of the host, with portal %s', async (portal) => {
		const checkbox = { 'on:click': vi.fn(), 'on:input': vi.fn(), 'on:change': vi.fn() };
		const host = { 'on:input': vi.fn(), 'on:change': vi.fn() };
		const container = await mount(view(checkbox, host, portal));

		await userEvent.click(query(opener));
		if (name === 'combobox') await userEvent.keyboard('{ArrowDown}');
		await settle();
		const check = query<HTMLInputElement>('[data-app-check]');
		expect(container.contains(check)).toBe(!portal);
		await userEvent.click(check);
		await settle();

		expect(check.checked).toBe(true);
		for (const handler of Object.values(checkbox)) {
			expect(handler).toHaveBeenCalledTimes(1);
		}
		for (const handler of Object.values(host)) {
			expect(handler).not.toHaveBeenCalled();
		}
	});
});

describe('an app click handler on a clear button', () => {
	it.each([
		[
			'select',
			'rui-select',
			'[data-select-clear]',
			(onClick: () => void) => (
				<RuiSelect value="a">
					<RuiSelectTrigger>Columns</RuiSelectTrigger>
					<RuiSelectClear on:click={onClick} />
				</RuiSelect>
			),
		],
		[
			'combobox',
			'rui-combobox',
			'[data-combobox-clear]',
			(onClick: () => void) => (
				<RuiCombobox value="a">
					<RuiComboboxInput />
					<RuiComboboxClear on:click={onClick} />
				</RuiCombobox>
			),
		],
	])('of a %s runs, and the control still clears', async (_name, tag, clear, view) => {
		const onClick = vi.fn();
		await mount(view(onClick));
		const host = query<HTMLElement & { value: string[] }>(tag);
		expect(host.value).toEqual(['a']);

		await userEvent.click(query(clear));
		await settle();

		expect(onClick).toHaveBeenCalledTimes(1);
		expect(host.value).toEqual([]);
	});
});

describe('a date control host hears only its own input and change', () => {
	const typeDate = async (host: HTMLElement) => {
		await userEvent.click(host.querySelector('[role="spinbutton"]')!);
		await userEvent.keyboard('12312026');
	};
	const stepStartDate = async (host: HTMLElement) => {
		await userEvent.click(host.querySelector('[role="spinbutton"]')!);
		await userEvent.keyboard('{ArrowUp}');
		await userEvent.tab();
	};
	type Listeners = Record<'on:input' | 'on:change', (event: Event) => void>;

	it.each([
		[
			'date input',
			'rui-date-input',
			(on: Listeners) => <RuiDateInput name="when" locale="en-US" {...on} />,
			typeDate,
			'2026-12-31',
		],
		[
			'date field',
			'rui-date-field',
			(on: Listeners) => <RuiDateField name="when" locale="en-US" {...on} />,
			typeDate,
			'2026-12-31',
		],
		[
			'date range picker',
			'rui-date-range-picker',
			(on: Listeners) => <RuiDateRangePicker value="2026-08-01/2026-12-14" locale="en-US" {...on} />,
			stepStartDate,
			'2026-09-01/2026-12-14',
		],
	])('%s', async (_name, tag, view, type, expected) => {
		const heard: Array<[string, EventTarget | null]> = [];
		const record = (event: Event) => heard.push([event.type, event.target]);
		await mount(view({ 'on:input': record, 'on:change': record }));
		const host = query<HTMLElement & { value: string }>(tag);

		await type(host);
		await settle();

		expect(heard.map(([type]) => type)).toContain('change');
		expect(heard.every(([, target]) => target === host)).toBe(true);
		expect(host.value).toBe(expected);
	});
});

describe('an app handler that removes the part it was clicked on', () => {
	const removeSelf = vi.fn((event: Event) => (event.currentTarget as Element).remove());

	it('still closes a dialog from its close button', async () => {
		const onClose = vi.fn();
		await mount(
			<RuiDialog open on:rui-close={onClose}>
				<RuiDialogClose on:click={removeSelf}>Cancel</RuiDialogClose>
			</RuiDialog>,
		);

		await userEvent.click(query('[data-dialog-close]'));
		await settle();

		expect(onClose).toHaveBeenCalledTimes(1);
		expect(query<HTMLElement & { open: boolean }>('rui-dialog').open).toBe(false);
	});

	it('still chooses a menu item and closes the menu', async () => {
		const onChange = vi.fn();
		await mount(
			<RuiMenuButton on:rui-change={onChange}>
				<RuiMenuButtonTrigger>Actions</RuiMenuButtonTrigger>
				<RuiMenuButtonContent>
					<RuiMenuButtonItem value="delete" on:click={removeSelf}>
						Delete
					</RuiMenuButtonItem>
				</RuiMenuButtonContent>
			</RuiMenuButton>,
		);
		const host = query<HTMLElement & { open: boolean }>('rui-menu-button');

		await userEvent.click(query('[data-ref="trigger"]'));
		await settle();
		expect(host.open).toBe(true);
		await userEvent.click(query('[role="menuitem"]'));
		await settle();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(host.open).toBe(false);
	});

	it('still chooses a menubar item', async () => {
		const onChange = vi.fn();
		await mount(
			<RuiMenubar label="Main" on:rui-change={onChange}>
				<RuiMenubarMenu label="File">
					<RuiMenubarMenuItem value="delete" on:click={removeSelf}>
						Delete
					</RuiMenubarMenuItem>
				</RuiMenubarMenu>
			</RuiMenubar>,
		);

		await userEvent.click(query('[data-ref="menubar-root"] > [role="menuitem"]'));
		await settle();
		await userEvent.click(query('[role="menu"] > [role="menuitem"]'));
		await settle();

		expect(onChange).toHaveBeenCalledTimes(1);
	});
});

describe('an app click handler on a toolbar toggle', () => {
	it.each([
		[false, ['true', 'true'], ['false', 'true']],
		[true, ['false', 'true'], ['false', 'false']],
	])(
		'runs and sees the new state, which the toolbar keeps, with exclusive toggles %s',
		async (exclusive, afterBoth, afterSecondAgain) => {
			const seen: Array<string | null> = [];
			const record = (event: Event) => seen.push((event.currentTarget as Element).getAttribute('aria-pressed'));
			const container = await mount(
				<RuiToolbar exclusiveToggles={exclusive}>
					<RuiButton toggle on:click={record}>
						Bold
					</RuiButton>
					<RuiButton toggle on:click={record}>
						Italic
					</RuiButton>
				</RuiToolbar>,
			);
			const [bold, italic] = container.querySelectorAll('button');
			const pressed = () => [bold!, italic!].map((button) => button.getAttribute('aria-pressed'));

			await userEvent.click(bold!);
			await userEvent.click(italic!);
			expect(pressed()).toEqual(afterBoth);

			await userEvent.click(exclusive ? italic! : bold!);
			expect(pressed()).toEqual(afterSecondAgain);
			expect(seen).toEqual(['true', 'true', 'false']);
		},
	);
});

describe('a toolbar click event dispatched again', () => {
	it('leaves the other toggles as they are when it is dispatched on a disabled one', async () => {
		const container = await mount(
			<RuiToolbar exclusiveToggles>
				<RuiButton toggle>Bold</RuiButton>
				<RuiButton toggle>Italic</RuiButton>
				<RuiButton toggle disabled>
					Underline
				</RuiButton>
			</RuiToolbar>,
		);
		const [bold, italic, underline] = container.querySelectorAll('button');
		const others = () => [bold!, italic!].map((button) => button.getAttribute('aria-pressed'));
		let first!: Event;
		bold!.addEventListener('click', (event) => (first = event), { once: true });
		await userEvent.click(bold!);
		await userEvent.click(italic!);

		underline!.dispatchEvent(first);

		expect(others()).toEqual(['false', 'true']);
	});
});
