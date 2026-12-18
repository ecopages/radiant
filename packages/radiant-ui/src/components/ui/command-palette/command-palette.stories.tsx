import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';
import { RuiCommandPalette, type CommandPaletteItem, type CommandPaletteSearch } from './index';
import { RuiCommandPalette as RuiCommandPaletteElement } from './command-palette.script';

const PAGES: readonly CommandPaletteItem[] = [
	{ id: 'button', label: 'Button', description: 'Trigger an action', group: 'Actions', href: '/docs/actions/button' },
	{ id: 'toolbar', label: 'Toolbar', description: 'Group related controls', group: 'Actions' },
	{ id: 'dialog', label: 'Dialog', description: 'Interrupt for a decision', group: 'Overlays' },
	{ id: 'popover', label: 'Popover', description: 'Anchored floating content', group: 'Overlays' },
	{ id: 'combobox', label: 'Combobox', description: 'Text input with suggestions', group: 'Forms' },
	{ id: 'select', label: 'Select', description: 'Choose one option', group: 'Forms' },
	{ id: 'tabs', label: 'Tabs', description: 'Switch between panels', group: 'Navigation' },
	{ id: 'home', label: 'Introduction', description: 'Start here' },
];

const tokens = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

/** A static search that answers after `delayMs` and stops waiting when its signal aborts. */
function searchPages(delayMs = 0): CommandPaletteSearch {
	return (query, { signal }) =>
		new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				const wanted = tokens(query);
				resolve(
					PAGES.filter((page) => {
						const text = `${page.label} ${page.description ?? ''}`.toLowerCase();
						return wanted.every((token) => text.includes(token));
					}),
				);
			}, delayMs);
			signal.addEventListener('abort', () => {
				clearTimeout(timer);
				reject(signal.reason);
			});
		});
}

const meta = {
	title: 'Components/CommandPalette',
	component: RuiCommandPalette,
	parameters: {
		radiant: {
			element: RuiCommandPaletteElement,
			cssImports: [
				'../../../styles/primitives.css',
				'../button/button.css',
				'../dialog/dialog.css',
				'../input/input.css',
				'./command-palette.css',
			],
		},
	},
	args: {
		label: 'Search the docs',
		placeholder: 'Search components...',
		search: searchPages(),
	},
} satisfies Meta<typeof RuiCommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

const getPalette = (canvasElement: HTMLElement) =>
	canvasElement.querySelector('rui-command-palette') as RuiCommandPaletteElement | null;
const getInput = () => document.querySelector('rui-command-palette [role="combobox"]') as HTMLInputElement | null;

export const Default: Story = {
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement) || !getPalette(canvasElement)) return;
		const canvas = within(canvasElement);

		await step('opens from the trigger and focuses the input', async () => {
			await userEvent.click(canvas.getByRole('button', { name: /^Search the docs/ }));
			await waitFor(() => expect(getInput()).toBe(document.activeElement));
		});

		await step('lists grouped results and keeps focus in the input', async () => {
			await userEvent.type(getInput() as HTMLInputElement, 'o');
			await waitFor(() => expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(1));
			await userEvent.keyboard('{ArrowDown}');
			expect(getInput()?.getAttribute('aria-activedescendant')).toBeTruthy();
			expect(document.activeElement).toBe(getInput());
		});

		await step('closes on Escape and returns focus to the trigger', async () => {
			await userEvent.keyboard('{Escape}');
			await waitFor(() =>
				expect(canvas.getByRole('button', { name: /^Search the docs/ })).toBe(document.activeElement),
			);
		});
	},
};

/** Recent selections are kept under `recent-storage-key` and listed while the query is shorter than the minimum length. */
export const WithRecents: Story = {
	args: { recentStorageKey: 'rui-command-palette-story', maxRecent: 3 },
};

/** A slow search shows `Searching...`, and a new query aborts the one in flight. */
export const SlowSearch: Story = {
	args: { search: searchPages(900), debounce: 200 },
};

/** A rejected search shows the error and a Retry button. */
export const SearchError: Story = {
	args: {
		search: async () => {
			throw new Error('Search is offline');
		},
	},
};

/** `slash-shortcut` opens the palette on `/`, and `shortcut` is off here so only one binding exists. */
export const SlashShortcut: Story = {
	args: { slashShortcut: true, shortcut: false },
};

/** Texts are properties, so a translated page changes them without touching the markup. */
export const Localized: Story = {
	args: {
		label: 'Cerca nella documentazione',
		placeholder: 'Cerca...',
		searchingText: 'Ricerca in corso...',
		noResultsText: 'Nessun risultato per "{query}"',
		resultCountText: '{count} risultati',
		resultCountOneText: '1 risultato',
		navigateHint: 'Naviga',
		selectHint: 'Seleziona',
		closeHint: 'Chiudi',
		closeText: 'Chiudi',
		recentText: 'Recenti',
	},
};
