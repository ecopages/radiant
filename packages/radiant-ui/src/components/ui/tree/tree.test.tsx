import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot } from '@ecopages/jsx';
import { RuiTree } from './tree';
import { RuiTree as RuiTreeElement } from './tree.script';
void RuiTreeElement;

const NODES = [
	{ id: 'es', label: 'Spain' },
	{ id: 'se', label: 'Sweden' },
	{ id: 'ch', label: 'Switzerland' },
];

async function mountTree() {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	root.render(<RuiTree label="Countries" nodes={NODES} />);
	await customElements.whenDefined('rui-tree');
	await new Promise((resolve) => setTimeout(resolve, 0));
	const item = (label: string) =>
		Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]')).find((node) => node.textContent === label);
	item('Spain')?.focus();
	return {
		item,
		cleanup: () => {
			root.unmount();
			host.remove();
		},
	};
}

describe('rui-tree typeahead', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('moves focus to the item a quickly typed prefix matches', async () => {
		const { item, cleanup } = await mountTree();

		await userEvent.keyboard('sw');

		expect(document.activeElement).toBe(item('Sweden'));
		expect(item('Sweden')?.tabIndex).toBe(0);
		cleanup();
	});

	it('cycles through the items starting with one character typed again a second later', async () => {
		const { item, cleanup } = await mountTree();
		vi.useFakeTimers({ toFake: ['Date'] });

		await userEvent.keyboard('s');
		expect(document.activeElement).toBe(item('Sweden'));
		vi.setSystemTime(Date.now() + 1000);
		await userEvent.keyboard('s');

		expect(document.activeElement).toBe(item('Switzerland'));
		cleanup();
	});
});
