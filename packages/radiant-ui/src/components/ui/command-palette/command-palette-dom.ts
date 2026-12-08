import { splitHighlight } from './highlight';
import type { CommandPaletteGroup, CommandPaletteItem } from './command-palette-items';

/** Appends `text` to `parent`, with a `<mark>` around the runs that match `query`. */
export function appendHighlighted(parent: HTMLElement, text: string, query: string): void {
	for (const segment of splitHighlight(text, query)) {
		if (segment.match) {
			const mark = document.createElement('mark');
			mark.textContent = segment.text;
			parent.append(mark);
		} else {
			parent.append(segment.text);
		}
	}
}

/** The option's accessible name: plain text, label then description, so `<mark>` never reaches it. */
export function optionName(item: CommandPaletteItem): string {
	return item.description ? `${item.label}, ${item.description}` : item.label;
}

function createOption(item: CommandPaletteItem, index: number, id: string, query: string): HTMLElement {
	const option = document.createElement('div');
	option.id = id;
	option.className = 'rui-command-palette__option';
	option.setAttribute('role', 'option');
	option.setAttribute('aria-selected', 'false');
	option.setAttribute('aria-label', optionName(item));
	option.dataset.index = String(index);

	const label = document.createElement('span');
	label.className = 'rui-command-palette__option-label';
	appendHighlighted(label, item.label, query);
	option.append(label);

	if (item.description) {
		const description = document.createElement('span');
		description.className = 'rui-command-palette__option-description';
		appendHighlighted(description, item.description, query);
		option.append(description);
	}
	return option;
}

/**
 * The listbox children for `groups`: ungrouped options directly, each group as a `role="group"` named by its visible
 * heading. Option ids come from `uid` and the position in the flat list, so they stay the same across paints.
 */
export function createResultNodes(groups: readonly CommandPaletteGroup[], uid: string, query: string): Node[] {
	const nodes: Node[] = [];
	let index = 0;
	groups.forEach((group, groupIndex) => {
		const options = group.items.map((item) => {
			const position = index++;
			return createOption(item, position, `${uid}-option-${position}`, query);
		});
		if (group.label === null) {
			nodes.push(...options);
			return;
		}
		const wrapper = document.createElement('div');
		wrapper.className = 'rui-command-palette__group';
		wrapper.setAttribute('role', 'group');
		const heading = document.createElement('div');
		heading.id = `${uid}-group-${groupIndex}`;
		heading.className = 'rui-command-palette__group-heading';
		heading.textContent = group.label;
		wrapper.setAttribute('aria-labelledby', heading.id);
		wrapper.append(heading, ...options);
		nodes.push(wrapper);
	});
	return nodes;
}
