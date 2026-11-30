import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot } from '@ecopages/jsx';
import { RuiTree, type RuiTreeNode } from './tree';
import { RuiTree as RuiTreeElement } from './tree.script';
void RuiTreeElement;

const NODES = [
	{ id: 'es', label: 'Spain' },
	{ id: 'se', label: 'Sweden' },
	{ id: 'ch', label: 'Switzerland' },
];

async function mountTree(nodes: RuiTreeNode[] = NODES, dir = 'ltr') {
	const host = document.createElement('div');
	host.dir = dir;
	document.body.append(host);
	const root = createRoot(host);
	root.render(<RuiTree label="Countries" nodes={nodes} />);
	await customElements.whenDefined('rui-tree');
	await new Promise((resolve) => setTimeout(resolve, 0));
	const item = (label: string) =>
		Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]')).find((node) => node.textContent === label);
	item(nodes[0].label as string)?.focus();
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

describe('rui-tree in a right-to-left layout', () => {
	it('expands on ArrowLeft and collapses on ArrowRight', async () => {
		const { item, cleanup } = await mountTree(
			[{ id: 'eu', label: 'Europe', children: [{ id: 'es', label: 'Spain' }] }],
			'rtl',
		);
		const branch = item('Europe');

		await userEvent.keyboard('{ArrowLeft}');
		expect(branch?.getAttribute('aria-expanded')).toBe('true');
		await userEvent.keyboard('{ArrowRight}');
		expect(branch?.getAttribute('aria-expanded')).toBe('false');
		cleanup();
	});
});
