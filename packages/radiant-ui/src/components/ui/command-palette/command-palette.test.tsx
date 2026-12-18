import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRoot } from '@ecopages/jsx';
import { RuiCommandPalette, type CommandPaletteItem, type CommandPaletteSearch } from './index';

const ITEMS: CommandPaletteItem[] = [
	{ id: 'button', label: 'Button', description: 'A clickable control', group: 'Actions', href: '/button' },
	{ id: 'dialog', label: 'Dialog', description: 'A modal window', group: 'Overlays', href: '/dialog' },
	{ id: 'popover', label: 'Popover', group: 'Overlays', href: '/popover' },
	{ id: 'home', label: 'Home page', href: '/' },
];

type PaletteProps = Partial<{
	label: string;
	debounce: number;
	minQueryLength: number;
	shortcut: boolean;
	slashShortcut: boolean;
	recentStorageKey: string;
	maxRecent: number;
}>;

type Call = {
	query: string;
	signal: AbortSignal;
	resolve: (items: readonly CommandPaletteItem[]) => void;
	reject: (error: unknown) => void;
};

const roots: JsxRoot[] = [];

async function frames(count = 2): Promise<void> {
	for (let index = 0; index < count; index += 1) {
		await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
	}
}

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-command-palette');
	await Promise.resolve();
	await new Promise((resolve) => setTimeout(resolve, 0));
	await frames();
}

async function mount(
	props: PaletteProps = {},
	search: CommandPaletteSearch = async () => ITEMS,
): Promise<RuiCommandPalette> {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	roots.push(root);
	root.render(<RuiCommandPalette debounce={0} {...props} />);
	await settled();
	const palette = host.querySelector('rui-command-palette') as RuiCommandPalette;
	palette.search = search;
	return palette;
}

/** A `search` that answers only when the test says so, and records each call with its signal. */
function controlledSearch(): { calls: Call[]; search: CommandPaletteSearch } {
	const calls: Call[] = [];
	const search: CommandPaletteSearch = (query, { signal }) =>
		new Promise((resolve, reject) => {
			calls.push({ query, signal, resolve, reject });
		});
	return { calls, search };
}

function input(): HTMLInputElement {
	return document.querySelector('rui-command-palette [role="combobox"]') as HTMLInputElement;
}

function listbox(): HTMLElement {
	return document.querySelector('rui-command-palette [role="listbox"]') as HTMLElement;
}

function options(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('rui-command-palette [role="option"]'));
}

function status(): HTMLElement {
	return document.querySelector('rui-command-palette [role="status"]') as HTMLElement;
}

function errorBlock(): HTMLElement {
	return document.querySelector('rui-command-palette [role="alert"]')?.parentElement as HTMLElement;
}

function trigger(): HTMLButtonElement {
	return document.querySelector('rui-command-palette [data-ref="trigger"]') as HTMLButtonElement;
}

function activeOption(): HTMLElement | null {
	const id = input().getAttribute('aria-activedescendant');
	return id ? document.getElementById(id) : null;
}

function names(): (string | null)[] {
	return options().map((option) => option.getAttribute('aria-label'));
}

async function openAndType(palette: RuiCommandPalette, text: string): Promise<void> {
	palette.open();
	await settled();
	await userEvent.type(input(), text);
	await settled();
}

function press(target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true, ...init });
	target.dispatchEvent(event);
	return event;
}

function selections(palette: RuiCommandPalette): CommandPaletteItem[] {
	const picked: CommandPaletteItem[] = [];
	palette.addEventListener('rui-select', (event) => picked.push((event as CustomEvent).detail.item));
	return picked;
}

afterEach(() => {
	for (const root of roots.splice(0)) {
		root.unmount();
	}
	document.body.replaceChildren();
	localStorage.clear();
	vi.restoreAllMocks();
});

describe('RuiCommandPalette shortcuts', () => {
	it('toggles on Ctrl+K and on Cmd+K and prevents the browser default', async () => {
		const palette = await mount();

		const open = press(document.body, 'k', { ctrlKey: true });
		await settled();
		expect(open.defaultPrevented).toBe(true);
		expect(palette.isOpen).toBe(true);
		expect(document.querySelector('rui-dialog')).not.toBeNull();

		press(document.body, 'K', { metaKey: true });
		await settled();
		expect(palette.isOpen).toBe(false);
		expect(document.querySelector('rui-dialog')).toBeNull();
	});

	it('closes on Ctrl+K typed in its own input', async () => {
		const palette = await mount();
		palette.open();
		await settled();
		expect(document.activeElement).toBe(input());

		await userEvent.keyboard('{Control>}k{/Control}');
		await settled();
		expect(palette.isOpen).toBe(false);
	});

	it('ignores Ctrl+K when it comes from another editable element', async () => {
		const palette = await mount();
		const textarea = document.createElement('textarea');
		const field = document.createElement('input');
		const select = document.createElement('select');
		const editable = document.createElement('div');
		editable.contentEditable = 'true';
		document.body.append(textarea, field, select, editable);

		for (const source of [textarea, field, select, editable]) {
			const event = press(source, 'k', { ctrlKey: true });
			await settled();
			expect(event.defaultPrevented).toBe(false);
			expect(palette.isOpen).toBe(false);
		}
	});

	it('ignores keys while an IME composition is running', async () => {
		const palette = await mount({ slashShortcut: true });

		press(document.body, 'k', { ctrlKey: true, isComposing: true });
		press(document.body, '/', { isComposing: true });
		await settled();
		expect(palette.isOpen).toBe(false);
	});

	it('opens on / only with slash-shortcut, and never from an editable element', async () => {
		const palette = await mount();
		press(document.body, '/');
		await settled();
		expect(palette.isOpen).toBe(false);

		const enabled = await mount({ slashShortcut: true });
		const field = document.createElement('input');
		document.body.append(field);
		expect(press(field, '/').defaultPrevented).toBe(false);
		await settled();
		expect(enabled.isOpen).toBe(false);

		const slash = press(document.body, '/');
		await settled();
		expect(slash.defaultPrevented).toBe(true);
		expect(enabled.isOpen).toBe(true);
	});

	it('reads shortcut and slash-shortcut from authored attributes', async () => {
		const host = document.createElement('div');
		host.innerHTML = '<rui-command-palette shortcut="false" slash-shortcut debounce="0"></rui-command-palette>';
		document.body.append(host);
		await settled();
		const palette = host.firstElementChild as RuiCommandPalette;
		expect(palette.shortcut).toBe(false);
		expect(palette.slashShortcut).toBe(true);

		press(document.body, 'k', { ctrlKey: true });
		await settled();
		expect(palette.isOpen).toBe(false);
		press(document.body, '/');
		await settled();
		expect(palette.isOpen).toBe(true);
	});

	it('leaves Ctrl+K alone when shortcut is off', async () => {
		const palette = await mount({ shortcut: false });

		const event = press(document.body, 'k', { ctrlKey: true });
		await settled();
		expect(event.defaultPrevented).toBe(false);
		expect(palette.isOpen).toBe(false);
	});

	it('keeps one window keydown listener per element across disconnect and reconnect', async () => {
		const add = vi.spyOn(window, 'addEventListener');
		const remove = vi.spyOn(window, 'removeEventListener');
		const palette = await mount();
		const keydown = (calls: { mock: { calls: unknown[][] } }) =>
			calls.mock.calls.filter(([type]) => type === 'keydown').length;
		expect(keydown(add) - keydown(remove)).toBe(1);

		const parent = palette.parentElement as HTMLElement;
		palette.remove();
		expect(keydown(add) - keydown(remove)).toBe(0);

		parent.append(palette);
		await settled();
		expect(keydown(add) - keydown(remove)).toBe(1);

		press(document.body, 'k', { ctrlKey: true });
		await settled();
		expect(palette.isOpen).toBe(true);
		expect(document.querySelectorAll('rui-dialog')).toHaveLength(1);
	});
});

describe('RuiCommandPalette combobox pattern', () => {
	it('keeps focus in a combobox input wired to a listbox and an active descendant', async () => {
		const palette = await mount();
		await openAndType(palette, 'b');

		expect(document.activeElement).toBe(input());
		expect(input().getAttribute('role')).toBe('combobox');
		expect(input().getAttribute('aria-autocomplete')).toBe('list');
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(input().getAttribute('aria-controls')).toBe(listbox().id);
		expect(listbox().getAttribute('role')).toBe('listbox');
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		expect(options().every((option) => option.getAttribute('aria-selected') === 'false')).toBe(true);
		expect(new Set(options().map((option) => option.id)).size).toBe(4);
	});

	it('is collapsed while there is nothing to list', async () => {
		const palette = await mount();
		palette.open();
		await settled();

		expect(input().getAttribute('aria-expanded')).toBe('false');
		expect(listbox().hidden).toBe(true);
	});

	it('moves the active option with the arrow keys, wrapping at both ends, without moving focus', async () => {
		const palette = await mount();
		await openAndType(palette, 'b');
		const all = options();

		await userEvent.keyboard('{ArrowDown}');
		expect(activeOption()).toBe(all[0]);
		expect(all[0].getAttribute('aria-selected')).toBe('true');
		expect(document.activeElement).toBe(input());

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		expect(activeOption()).toBe(all[2]);
		expect(all[0].getAttribute('aria-selected')).toBe('false');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		expect(activeOption()).toBe(all[0]);

		await userEvent.keyboard('{ArrowUp}');
		expect(activeOption()).toBe(all[3]);
		expect(options().filter((option) => option.getAttribute('aria-selected') === 'true')).toEqual([all[3]]);
		expect(document.activeElement).toBe(input());
	});

	it('starts ArrowUp from the last option when none is active', async () => {
		const palette = await mount();
		await openAndType(palette, 'b');

		await userEvent.keyboard('{ArrowUp}');
		expect(activeOption()).toBe(options()[3]);
	});

	it('keeps Home and End for editing the text', async () => {
		const palette = await mount();
		await openAndType(palette, 'abc');

		const home = press(input(), 'Home');
		const end = press(input(), 'End');
		expect(home.defaultPrevented).toBe(false);
		expect(end.defaultPrevented).toBe(false);

		await userEvent.keyboard('{Home}');
		expect(input().selectionStart).toBe(0);
		await userEvent.keyboard('{End}');
		expect(input().selectionStart).toBe(3);
		expect(activeOption()).toBeNull();
	});

	it('lists ungrouped items first, then groups in order of first appearance, each named by its heading', async () => {
		const palette = await mount();
		await openAndType(palette, 'b');

		const children = Array.from(listbox().children);
		expect(children[0].getAttribute('role')).toBe('option');
		expect(children[0].getAttribute('aria-label')).toBe('Home page');
		const groups = children.filter((child) => child.getAttribute('role') === 'group');
		expect(groups).toHaveLength(2);
		const headings = groups.map((group) => {
			const heading = document.getElementById(group.getAttribute('aria-labelledby') ?? '');
			return heading?.textContent;
		});
		expect(headings).toEqual(['Actions', 'Overlays']);
		expect(groups[1].querySelectorAll('[role="option"]')).toHaveLength(2);
	});

	it('names the dialog, the input and the results from label', async () => {
		const palette = await mount({ label: 'Search the docs' });
		palette.open();
		await settled();

		expect(document.querySelector('rui-command-palette [role="dialog"]')?.getAttribute('aria-label')).toBe(
			'Search the docs',
		);
		expect(input().getAttribute('aria-label')).toBe('Search the docs');
		expect(listbox().getAttribute('aria-label')).toBe('Search the docs');
		expect(trigger().getAttribute('aria-label')).toBe(`Search the docs ${trigger().textContent}`);
	});

	it('names an option from plain label then description, whatever the highlight does to its content', async () => {
		const palette = await mount();
		await openAndType(palette, 'dia');

		const dialog = options().find((option) => option.textContent?.includes('Dialog')) as HTMLElement;
		expect(dialog.querySelector('mark')?.textContent).toBe('Dia');
		expect(dialog.getAttribute('aria-label')).toBe('Dialog, A modal window');
		expect(dialog.getAttribute('aria-label')).not.toMatch(/mark|<|>/);
		expect(dialog.textContent).toBe('DialogA modal window');
	});

	it('never re-creates the input while results arrive or the active option moves', async () => {
		const palette = await mount();
		palette.open();
		await settled();
		const field = input();

		await userEvent.type(field, 'ab');
		await settled();
		expect(input()).toBe(field);
		expect(field.value).toBe('ab');
		expect(document.activeElement).toBe(field);

		const before = options();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		expect(input()).toBe(field);
		expect(options()).toEqual(before);
		expect(options().every((option, index) => option === before[index])).toBe(true);
		expect(field.selectionStart).toBe(2);
	});

	it('moves the active option to the one the pointer hovers', async () => {
		const palette = await mount();
		await openAndType(palette, 'b');

		await userEvent.hover(options()[2]);
		expect(activeOption()).toBe(options()[2]);
		expect(document.activeElement).toBe(input());
	});
});

describe('RuiCommandPalette selection', () => {
	it('selects the active option on Enter, emits rui-select, closes and does not navigate', async () => {
		const palette = await mount();
		const picked = selections(palette);
		const bubbled = vi.fn();
		document.body.addEventListener('rui-select', bubbled);
		const before = location.href;
		await openAndType(palette, 'b');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await settled();

		expect(picked).toEqual([ITEMS[0]]);
		expect(bubbled).toHaveBeenCalledOnce();
		expect(palette.isOpen).toBe(false);
		expect(document.querySelector('rui-dialog')).toBeNull();
		expect(location.href).toBe(before);
		document.body.removeEventListener('rui-select', bubbled);
	});

	it('selects the first result on Enter when no option is active', async () => {
		const palette = await mount();
		const picked = selections(palette);
		await openAndType(palette, 'b');

		await userEvent.keyboard('{Enter}');
		await settled();

		expect(picked.map((item) => item.id)).toEqual(['home']);
	});

	it('passes the item with its data back untouched', async () => {
		const data = { command: 'open' };
		const palette = await mount({}, async () => [{ id: 'x', label: 'Open', data }]);
		const picked = selections(palette);
		await openAndType(palette, 'o');

		await userEvent.keyboard('{Enter}');
		expect(picked[0].data).toBe(data);
	});

	it('selects on click and keeps focus in the input on press', async () => {
		const palette = await mount();
		const picked = selections(palette);
		await openAndType(palette, 'b');

		const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
		options()[1].dispatchEvent(press);
		expect(press.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(input());

		await userEvent.click(options()[1]);
		await settled();
		expect(picked.map((item) => item.id)).toEqual(['button']);
		expect(palette.isOpen).toBe(false);
	});

	it('does nothing on Enter while there are no results', async () => {
		const palette = await mount({}, async () => []);
		const picked = selections(palette);
		await openAndType(palette, 'zz');

		await userEvent.keyboard('{Enter}');
		await settled();

		expect(picked).toEqual([]);
		expect(palette.isOpen).toBe(true);
	});

	it('ignores Enter while an IME composition is running', async () => {
		const palette = await mount();
		const picked = selections(palette);
		await openAndType(palette, 'b');

		input().dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }),
		);
		await settled();

		expect(picked).toEqual([]);
		expect(palette.isOpen).toBe(true);
	});

	it('drops a response that arrives while the next query is still debouncing', async () => {
		const { calls, search } = controlledSearch();
		const palette = await mount({ debounce: 400 }, search);
		await openAndType(palette, 'a');
		await vi.waitFor(() => expect(calls).toHaveLength(1), { timeout: 2000 });

		await userEvent.type(input(), 'b');
		expect(calls[0].signal.aborted).toBe(true);
		calls[0].resolve(ITEMS);
		await settled();

		expect(options()).toHaveLength(0);
		expect(status().textContent).not.toContain('results');
		expect(palette.isOpen).toBe(true);
	});

	it('does not select a recent item while a changed query waits for its search', async () => {
		localStorage.setItem('palette-recents-test', JSON.stringify([{ id: 'recent-1', label: 'Recent one' }]));
		const palette = await mount({ debounce: 1500, recentStorageKey: 'palette-recents-test' });
		const picked = selections(palette);
		palette.open();
		await settled();
		expect(options()).toHaveLength(1);

		await userEvent.type(input(), 'b');
		await userEvent.keyboard('{Enter}');

		expect(picked).toEqual([]);
		expect(palette.isOpen).toBe(true);
	});

	it('does not select from results that are not yet for the text in the input', async () => {
		const palette = await mount({ debounce: 1500 });
		const picked = selections(palette);
		await openAndType(palette, 'b');
		await vi.waitFor(() => expect(options().length).toBeGreaterThan(0), { timeout: 4000 });

		await userEvent.type(input(), 'u');
		await userEvent.keyboard('{Enter}');

		expect(picked).toEqual([]);
		expect(palette.isOpen).toBe(true);
	});
});

describe('RuiCommandPalette search lifecycle', () => {
	it('waits for the debounce and searches once for the last text', async () => {
		const calls: string[] = [];
		const palette = await mount({ debounce: 60 }, async (query) => {
			calls.push(query);
			return ITEMS;
		});
		palette.open();
		await settled();

		for (const text of ['a', 'ab', 'abc']) {
			input().value = text;
			input().dispatchEvent(new InputEvent('input', { bubbles: true, data: text.slice(-1) }));
		}
		expect(calls).toEqual([]);
		await vi.waitFor(() => expect(calls).toEqual(['abc']));
	});

	it('does not search a query shorter than min-query-length and clears the results', async () => {
		const calls: string[] = [];
		const palette = await mount({ minQueryLength: 2 }, async (query) => {
			calls.push(query);
			return ITEMS;
		});
		await openAndType(palette, 'a');
		expect(calls).toEqual([]);
		expect(options()).toHaveLength(0);

		await userEvent.type(input(), 'b');
		await settled();
		expect(calls).toEqual(['ab']);
		expect(options()).toHaveLength(4);

		await userEvent.keyboard('{Backspace}');
		await settled();
		expect(options()).toHaveLength(0);
		expect(listbox().hidden).toBe(true);
	});

	it('drops a response that is not for the latest query, whatever order they arrive in', async () => {
		const { calls, search } = controlledSearch();
		const palette = await mount({}, search);
		palette.open();
		await settled();

		await userEvent.type(input(), 'a');
		await vi.waitFor(() => expect(calls).toHaveLength(1));
		await userEvent.type(input(), 'b');
		await vi.waitFor(() => expect(calls).toHaveLength(2));
		expect(calls.map((call) => call.query)).toEqual(['a', 'ab']);

		calls[1].resolve([{ id: 'second', label: 'Second answer' }]);
		await settled();
		calls[0].resolve([{ id: 'first', label: 'First answer' }]);
		await settled();

		expect(names()).toEqual(['Second answer']);
	});

	it('drops a late rejection from a search that was replaced', async () => {
		const { calls, search } = controlledSearch();
		const palette = await mount({}, search);
		palette.open();
		await settled();
		await userEvent.type(input(), 'ab');
		await vi.waitFor(() => expect(calls).toHaveLength(2));

		calls[1].resolve([{ id: 'second', label: 'Second answer' }]);
		await settled();
		calls[0].reject(new DOMException('aborted', 'AbortError'));
		await settled();

		expect(names()).toEqual(['Second answer']);
		expect(errorBlock().hidden).toBe(true);
	});

	it('aborts the previous search when a new query starts, and the last one on close', async () => {
		const { calls, search } = controlledSearch();
		const palette = await mount({}, search);
		palette.open();
		await settled();

		await userEvent.type(input(), 'a');
		await vi.waitFor(() => expect(calls).toHaveLength(1));
		expect(calls[0].signal.aborted).toBe(false);

		await userEvent.type(input(), 'b');
		await vi.waitFor(() => expect(calls).toHaveLength(2));
		expect(calls[0].signal.aborted).toBe(true);
		expect(calls[1].signal.aborted).toBe(false);

		palette.close();
		expect(calls[1].signal.aborted).toBe(true);
	});
});

describe('RuiCommandPalette status', () => {
	it('announces searching, the result count and the empty state in a polite live region', async () => {
		const { calls, search } = controlledSearch();
		const palette = await mount({}, search);
		palette.open();
		await settled();
		expect(status().getAttribute('role')).toBe('status');

		await userEvent.type(input(), 'b');
		await vi.waitFor(() => expect(calls).toHaveLength(1));
		expect(status().textContent).toBe('Searching...');

		calls[0].resolve(ITEMS);
		await vi.waitFor(() => expect(status().textContent).toBe('4 results'));

		await userEvent.type(input(), 'x');
		await vi.waitFor(() => expect(calls).toHaveLength(2));
		calls[1].resolve([ITEMS[3]]);
		await vi.waitFor(() => expect(status().textContent).toBe('1 result'));

		await userEvent.type(input(), 'y');
		await vi.waitFor(() => expect(calls).toHaveLength(3));
		calls[2].resolve([]);
		await vi.waitFor(() => expect(status().textContent).toBe('No results for "bxy"'));
		expect(options()).toHaveLength(0);
	});

	it('shows an error with a Retry button that runs the current query again', async () => {
		let attempts = 0;
		const queries: string[] = [];
		const palette = await mount({}, async (query) => {
			queries.push(query);
			attempts += 1;
			if (attempts === 1) {
				throw new Error('offline');
			}
			return ITEMS;
		});
		await openAndType(palette, 'b');

		const error = errorBlock();
		expect(error.hidden).toBe(false);
		expect(error.textContent).toContain('Search failed.');
		expect(options()).toHaveLength(0);

		const retry = Array.from(error.querySelectorAll('button')).find((button) => button.textContent === 'Retry');
		await userEvent.click(retry as HTMLButtonElement);
		await vi.waitFor(() => expect(options()).toHaveLength(4));
		expect(queries).toEqual(['b', 'b']);
		expect(error.hidden).toBe(true);
	});

	it('does not remember a failure: the next query searches again', async () => {
		let attempts = 0;
		const queries: string[] = [];
		const palette = await mount({}, async (query) => {
			queries.push(query);
			attempts += 1;
			if (attempts === 1) {
				throw new Error('offline');
			}
			return ITEMS;
		});
		await openAndType(palette, 'b');
		await userEvent.type(input(), 'u');
		await vi.waitFor(() => expect(options()).toHaveLength(4));
		expect(queries).toEqual(['b', 'bu']);
	});
});

describe('RuiCommandPalette recents', () => {
	const KEY = 'palette-test-recents';

	async function choose(palette: RuiCommandPalette, text: string, downs = 0): Promise<void> {
		await openAndType(palette, text);
		for (let index = 0; index < downs; index += 1) {
			await userEvent.keyboard('{ArrowDown}');
		}
		await userEvent.keyboard('{Enter}');
		await settled();
	}

	function stored(): unknown {
		return JSON.parse(localStorage.getItem(KEY) ?? 'null');
	}

	it('stores a selection with its JSON data, newest first, once per id', async () => {
		const palette = await mount({ recentStorageKey: KEY }, async () => [
			{ ...ITEMS[0], data: { run: 'open', args: [1, null] } },
			ITEMS[1],
		]);

		await choose(palette, 'b');
		expect(stored()).toEqual([
			{
				id: 'button',
				label: 'Button',
				description: 'A clickable control',
				group: 'Actions',
				href: '/button',
				data: { run: 'open', args: [1, null] },
			},
		]);

		await choose(palette, 'b', 2);
		await choose(palette, 'b', 1);
		expect((stored() as { id: string }[]).map((entry) => entry.id)).toEqual(['button', 'dialog']);
	});

	it('stores the item without data that is not JSON, and still lists it', async () => {
		const palette = await mount({ recentStorageKey: KEY }, async () => [
			{ ...ITEMS[0], data: { run: () => 1 } },
			ITEMS[1],
		]);

		await choose(palette, 'b');
		expect(stored()).toEqual([
			{ id: 'button', label: 'Button', description: 'A clickable control', group: 'Actions', href: '/button' },
		]);
		palette.open();
		await settled();
		expect(names()).toEqual(['Button, A clickable control']);
	});

	it('hands the stored data to rui-select when a recent is selected', async () => {
		localStorage.setItem(
			KEY,
			JSON.stringify([{ id: 'dialog', label: 'Dialog', href: '/dialog', data: { run: 'open', args: [1] } }]),
		);
		const palette = await mount({ recentStorageKey: KEY });
		const picked = selections(palette);
		palette.open();
		await settled();

		await userEvent.keyboard('{Enter}');

		expect(picked).toEqual([{ id: 'dialog', label: 'Dialog', href: '/dialog', data: { run: 'open', args: [1] } }]);
	});

	it('keeps at most max-recent entries', async () => {
		const palette = await mount({ recentStorageKey: KEY, maxRecent: 2 });
		await choose(palette, 'b', 1);
		await choose(palette, 'b', 2);
		await choose(palette, 'b', 3);

		expect((stored() as { id: string }[]).map((entry) => entry.id)).toEqual(['dialog', 'button']);
	});

	it('lists the recents as a Recent group while the query is empty, and selects them', async () => {
		localStorage.setItem(
			KEY,
			JSON.stringify([
				{ id: 'dialog', label: 'Dialog', href: '/dialog' },
				{ id: 'button', label: 'Button' },
			]),
		);
		const palette = await mount({ recentStorageKey: KEY });
		const picked = selections(palette);
		palette.open();
		await settled();

		const group = listbox().querySelector('[role="group"]') as HTMLElement;
		expect(document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Recent');
		expect(names()).toEqual(['Dialog', 'Button']);

		await userEvent.type(input(), 'b');
		await settled();
		expect(names()).toHaveLength(4);
		expect(names()).not.toContain('Dialog');
		await userEvent.keyboard('{Backspace}');
		await settled();
		expect(names()).toEqual(['Dialog', 'Button']);

		await userEvent.keyboard('{Enter}');
		expect(picked).toEqual([{ id: 'dialog', label: 'Dialog', href: '/dialog' }]);
	});

	it('shows no recents when recent-storage-key is not set', async () => {
		localStorage.setItem(KEY, JSON.stringify([{ id: 'dialog', label: 'Dialog' }]));
		const palette = await mount();
		palette.open();
		await settled();

		expect(options()).toHaveLength(0);
		palette.close();
		await settled();
		await choose(palette, 'b');
		expect(localStorage.getItem(KEY)).toBe(JSON.stringify([{ id: 'dialog', label: 'Dialog' }]));
	});

	it('shows the recents again when the query drops below min-query-length', async () => {
		localStorage.setItem(KEY, JSON.stringify([{ id: 'dialog', label: 'Dialog' }]));
		const palette = await mount({ recentStorageKey: KEY, minQueryLength: 2 });
		await openAndType(palette, 'bu');
		expect(names()).toHaveLength(4);

		await userEvent.keyboard('{Backspace}');
		await settled();
		expect(names()).toEqual(['Dialog']);
	});

	it('ignores stored text that is not JSON, not a list or not made of entries', async () => {
		const palette = await mount({ recentStorageKey: KEY });

		for (const value of [
			'not json',
			'{"id":"x"}',
			'null',
			JSON.stringify([1, null, { id: 3, label: 'x' }, { id: 'a' }, { id: 'ok', label: 'Fine', href: 5 }]),
		]) {
			localStorage.setItem(KEY, value);
			palette.open();
			await settled();
			expect(options()).toHaveLength(0);
			palette.close();
			await settled();
		}

		localStorage.setItem(
			KEY,
			JSON.stringify([
				{ id: 'x', label: 1 },
				{ id: 'good', label: 'Good' },
			]),
		);
		palette.open();
		await settled();
		expect(names()).toEqual(['Good']);
	});

	it('still selects and closes when storage throws on read and write', async () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new DOMException('denied', 'SecurityError');
		});
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new DOMException('full', 'QuotaExceededError');
		});
		const palette = await mount({ recentStorageKey: KEY });
		const picked = selections(palette);

		await choose(palette, 'b');

		expect(picked).toHaveLength(1);
		expect(palette.isOpen).toBe(false);
	});
});

describe('RuiCommandPalette dialog', () => {
	it('opens from the trigger, traps focus, and returns focus to the trigger on Escape', async () => {
		const palette = await mount();
		await userEvent.click(trigger());
		await settled();
		expect(palette.isOpen).toBe(true);
		expect(document.activeElement).toBe(input());
		expect(document.querySelector('rui-command-palette [role="dialog"]')?.getAttribute('aria-modal')).toBe('true');

		for (let index = 0; index < 4; index += 1) {
			await userEvent.tab();
			expect(
				document.querySelector('rui-command-palette [role="dialog"]')?.contains(document.activeElement),
			).toBe(true);
		}

		await userEvent.keyboard('{Escape}');
		await settled();
		expect(palette.isOpen).toBe(false);
		expect(document.activeElement).toBe(trigger());
	});

	it('returns focus to the element that had it before opening, and to the trigger when nothing did', async () => {
		const palette = await mount();
		const other = document.createElement('button');
		other.textContent = 'Other';
		document.body.append(other);
		other.focus();
		palette.open();
		await settled();
		palette.close();
		await settled();
		expect(document.activeElement).toBe(other);

		(document.activeElement as HTMLElement).blur();
		palette.open();
		await settled();
		palette.close();
		await settled();
		expect(document.activeElement).toBe(trigger());
	});

	it('closes on the close button, emitting no selection', async () => {
		const palette = await mount();
		const picked = selections(palette);
		palette.open();
		await settled();

		await userEvent.click(document.querySelector('rui-command-palette [data-dialog-close]') as HTMLElement);
		await settled();
		expect(palette.isOpen).toBe(false);
		expect(picked).toEqual([]);
	});

	it('locks page scroll while open and releases it on close', async () => {
		const palette = await mount();
		palette.open();
		await settled();
		expect(document.documentElement.style.overflow).toBe('hidden');

		palette.close();
		await settled();
		expect(document.documentElement.style.overflow).not.toBe('hidden');
	});

	it('starts with an empty query each time it opens', async () => {
		const palette = await mount();
		await openAndType(palette, 'b');
		palette.close();
		await settled();
		palette.open();
		await settled();

		expect(input().value).toBe('');
		expect(options()).toHaveLength(0);
	});
});

describe('RuiCommandPalette connection', () => {
	it('is closed, unlocked and listening once after it is removed open and added again', async () => {
		const { calls, search } = controlledSearch();
		const palette = await mount({}, search);
		await openAndType(palette, 'a');
		await vi.waitFor(() => expect(calls).toHaveLength(1));
		const parent = palette.parentElement as HTMLElement;

		palette.remove();
		expect(calls[0].signal.aborted).toBe(true);
		expect(document.documentElement.style.overflow).not.toBe('hidden');

		parent.append(palette);
		await settled();
		expect(palette.isOpen).toBe(false);
		expect(document.querySelector('rui-dialog')).toBeNull();
		expect(document.documentElement.style.overflow).not.toBe('hidden');
		expect(trigger()).not.toBeNull();

		press(document.body, 'k', { ctrlKey: true });
		await settled();
		expect(palette.isOpen).toBe(true);
		expect(input().value).toBe('');
		expect(document.querySelectorAll('rui-dialog')).toHaveLength(1);
	});
});
