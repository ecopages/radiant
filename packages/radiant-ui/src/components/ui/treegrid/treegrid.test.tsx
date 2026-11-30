import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable, type JsxRoot } from '@ecopages/jsx';
import { RuiTreegrid } from './treegrid';
import './treegrid.css';

function mount(element: JsxRenderable): { host: HTMLElement; cleanup: () => void } {
	const host = document.createElement('div');
	document.body.append(host);
	const root: JsxRoot = createRoot(host);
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
	await Promise.resolve();
	await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

afterEach(() => {
	document.body.replaceChildren();
});

describe('RuiTreegrid rows', () => {
	it('gives a nested row its level, set size and position, with every row owned by the treegrid', async () => {
		const { host, cleanup } = mount(
			<RuiTreegrid
				label="Files"
				columns={['Name']}
				rows={[
					{
						id: 'src',
						cells: ['src'],
						expanded: true,
						children: [
							{ id: 'index', cells: ['index.ts'] },
							{ id: 'app', cells: ['app.ts'] },
							{ id: 'lib', cells: ['lib.ts'] },
						],
					},
					{ id: 'readme', cells: ['README.md'] },
				]}
			/>,
		);

		await settled();

		const app = host.querySelector('[data-row-id="app"]') as HTMLElement;
		expect(app.getAttribute('aria-level')).toBe('2');
		expect(app.getAttribute('aria-setsize')).toBe('3');
		expect(app.getAttribute('aria-posinset')).toBe('2');
		const readme = host.querySelector('[data-row-id="readme"]') as HTMLElement;
		expect([readme.getAttribute('aria-level'), readme.getAttribute('aria-posinset')]).toEqual(['1', '2']);
		const grid = host.querySelector('[role="treegrid"]');
		for (const row of host.querySelectorAll('[role="row"]')) {
			expect(row.parentElement).toBe(grid);
		}

		cleanup();
	});

	it('hides the rows under a collapsed row and shows them when it expands', async () => {
		const { host, cleanup } = mount(
			<RuiTreegrid
				label="Files"
				columns={['Name']}
				rows={[
					{
						id: 'src',
						cells: ['src'],
						children: [
							{ id: 'lib', cells: ['lib'], expanded: true, children: [{ id: 'a', cells: ['a.ts'] }] },
						],
					},
				]}
			/>,
		);

		await settled();

		const row = (id: string) => host.querySelector(`[data-row-id="${id}"]`) as HTMLElement;
		expect([row('lib').hidden, row('a').hidden]).toEqual([true, true]);
		(row('src').querySelector('[role="gridcell"]') as HTMLElement).click();
		expect([row('lib').hidden, row('a').hidden]).toEqual([false, false]);

		cleanup();
	});

	it('derives depth, size and position for authored flat rows from aria-level', async () => {
		const { host, cleanup } = mount(
			<RuiTreegrid label="Files">
				<div role="row" data-row-id="root" aria-expanded="false">
					<div role="gridcell">root</div>
				</div>
				<div role="row" data-row-id="child" aria-level={2}>
					<div role="gridcell">child</div>
				</div>
				<div role="row" data-row-id="grandchild" aria-level={3}>
					<div role="gridcell">grandchild</div>
				</div>
				<div role="row" data-row-id="sibling" aria-level={2}>
					<div role="gridcell">sibling</div>
				</div>
			</RuiTreegrid>,
		);

		await settled();

		const rows = ['root', 'child', 'grandchild', 'sibling'].map(
			(id) => host.querySelector(`[data-row-id="${id}"]`) as HTMLElement,
		);
		expect(rows.map((row) => row.dataset.depth)).toEqual(['0', '1', '2', '1']);
		expect(rows.map((row) => row.style.getPropertyValue('--rui-treegrid-depth'))).toEqual(['0', '1', '2', '1']);
		expect(rows.map((row) => row.getAttribute('aria-posinset'))).toEqual(['1', '1', '1', '2']);
		expect(rows.map((row) => row.getAttribute('aria-setsize'))).toEqual(['1', '2', '1', '2']);
		expect(rows.map((row) => row.hidden)).toEqual([false, true, true, true]);

		cleanup();
	});

	it('places and hides a row added after connecting under a collapsed row', async () => {
		const { host, cleanup } = mount(
			<RuiTreegrid label="Files">
				<div role="row" data-row-id="root" aria-expanded="false">
					<div role="gridcell">root</div>
				</div>
				<div role="row" data-row-id="first" aria-level={2}>
					<div role="gridcell">first</div>
				</div>
			</RuiTreegrid>,
		);
		await settled();

		const added = document.createElement('div');
		added.setAttribute('role', 'row');
		added.setAttribute('data-row-id', 'added');
		added.setAttribute('aria-level', '2');
		added.innerHTML = '<div role="gridcell">added</div>';
		host.querySelector('[role="treegrid"]')!.append(added);
		await settled();

		expect(added.hidden).toBe(true);
		expect([added.getAttribute('aria-posinset'), added.getAttribute('aria-setsize')]).toEqual(['2', '2']);
		expect(host.querySelector('[data-row-id="first"]')!.getAttribute('aria-setsize')).toBe('2');

		cleanup();
	});

	it('expands every branch on *', async () => {
		const { host, cleanup } = mount(
			<RuiTreegrid
				label="Files"
				columns={['Name']}
				rows={[
					{
						id: 'a',
						cells: ['a'],
						children: [{ id: 'a1', cells: ['a1'], children: [{ id: 'a2', cells: ['a2'] }] }],
					},
					{ id: 'b', cells: ['b'], children: [{ id: 'b1', cells: ['b1'] }] },
				]}
			/>,
		);
		await settled();

		const cell = host.querySelector('[data-row-id="a"] [role="gridcell"]') as HTMLElement;
		cell.focus();
		cell.dispatchEvent(new KeyboardEvent('keydown', { key: '*', bubbles: true, cancelable: true }));

		const rows = Array.from(host.querySelectorAll<HTMLElement>('[data-row-id]'));
		expect(rows.map((row) => row.hidden)).toEqual([false, false, false, false, false]);
		expect(
			rows.filter((row) => row.hasAttribute('aria-expanded')).map((row) => row.getAttribute('aria-expanded')),
		).toEqual(['true', 'true', 'true']);

		cleanup();
	});

	it('keeps the tab stop on the focused cell and the authored levels when rows change', async () => {
		const { host, cleanup } = mount(
			<RuiTreegrid label="Files" value="a">
				<div role="row" data-row-id="a">
					<div role="gridcell">a</div>
				</div>
				<div role="row" data-row-id="b" aria-expanded="true">
					<div role="gridcell">b</div>
				</div>
				<div role="row" data-row-id="c" aria-level={3}>
					<div role="gridcell">c</div>
				</div>
			</RuiTreegrid>,
		);
		await settled();

		const cell = (id: string) => host.querySelector(`[data-row-id="${id}"] [role="gridcell"]`) as HTMLElement;
		cell('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		expect(document.activeElement).toBe(cell('b'));
		const grid = host.querySelector('[role="treegrid"]')!;
		grid.append(document.createElement('div'));
		await settled();

		expect(cell('b').tabIndex).toBe(0);
		expect(cell('a').tabIndex).toBe(-1);
		expect(host.querySelector('[data-row-id="c"]')!.getAttribute('aria-level')).toBe('3');

		cleanup();
	});
});
