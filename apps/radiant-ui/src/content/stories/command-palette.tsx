import {
	RuiCommandPalette,
	type CommandPaletteItem,
	type CommandPaletteSearch,
} from '@ecopages/radiant-ui/command-palette';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

const DOCS_PAGES: readonly CommandPaletteItem[] = [
	{ id: 'button', label: 'Button', description: 'Trigger an action', group: 'Actions', href: '/docs/actions/button' },
	{ id: 'toolbar', label: 'Toolbar', description: 'Group related controls', group: 'Actions' },
	{ id: 'dialog', label: 'Dialog', description: 'Interrupt for a decision', group: 'Overlays' },
	{ id: 'popover', label: 'Popover', description: 'Anchored floating content', group: 'Overlays' },
	{ id: 'combobox', label: 'Combobox', description: 'Text input with suggestions', group: 'Forms' },
	{ id: 'select', label: 'Select', description: 'Choose one option', group: 'Forms' },
	{ id: 'tabs', label: 'Tabs', description: 'Switch between panels', group: 'Navigation' },
	{ id: 'introduction', label: 'Introduction', description: 'Start here' },
];

/**
 * A static search over {@link DOCS_PAGES}: every word of the query must start a word of the label or description.
 *
 * @remarks Stands in for a real engine; the palette only needs a function from a query to items.
 */
export const searchDocsPages: CommandPaletteSearch = async (query, { signal }) => {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	signal.throwIfAborted();
	return DOCS_PAGES.filter((page) => {
		const text = `${page.label} ${page.description ?? ''}`.toLowerCase().split(/\s+/);
		return words.every((word) => text.some((candidate) => candidate.startsWith(word)));
	});
};

export type CommandPaletteArgs = {
	label: string;
	placeholder: string;
	debounce: number;
	minQueryLength: number;
	shortcut: boolean;
	slashShortcut: boolean;
	recentStorageKey: string;
};

export const meta = {
	args: {
		label: 'Search the docs',
		placeholder: 'Search components...',
		debounce: 150,
		minQueryLength: 1,
		shortcut: false,
		slashShortcut: false,
		recentStorageKey: '',
	},
	argTypes: {
		label: { control: { type: 'text' } },
		placeholder: { control: { type: 'text' } },
		debounce: { control: { type: 'number' } },
		minQueryLength: { control: { type: 'number' } },
		shortcut: { control: { type: 'boolean' } },
		slashShortcut: { control: { type: 'boolean' } },
		recentStorageKey: { control: { type: 'text' } },
	},
	render: (args) => (
		<RuiCommandPalette
			label={args.label}
			placeholder={args.placeholder}
			debounce={args.debounce}
			minQueryLength={args.minQueryLength}
			shortcut={args.shortcut}
			slashShortcut={args.slashShortcut}
			recentStorageKey={args.recentStorageKey}
			search={searchDocsPages}
		/>
	),
} satisfies DocsMeta<CommandPaletteArgs>;

type Story = DocsStory<CommandPaletteArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'command-palette/default' } } });

export const WithRecents: Story = docsStory(meta, {
	args: { recentStorageKey: 'rui-docs-command-palette' },
	parameters: { docs: { id: 'command-palette/recents' } },
});

export const Shortcuts: Story = docsStory(meta, {
	args: { shortcut: true, slashShortcut: true },
	parameters: { docs: { id: 'command-palette/shortcuts' } },
});
