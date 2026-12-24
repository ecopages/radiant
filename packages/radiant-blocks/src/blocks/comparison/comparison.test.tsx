import { createRoot } from '@ecopages/jsx/client';
import '../../contract/contract.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/table/styles.css';
import { afterEach, describe, expect, it } from 'vitest';
import { page as screen } from 'vitest/browser';
import type { JsxRenderable } from '@ecopages/jsx';
import './comparison.css';
import { RbComparison, type RbComparisonGroupData } from './comparison';

const columns = ['Visitor', 'Member', 'Resident', 'Unbreakablylongcolumnnamewithnospace'];
const groups: RbComparisonGroupData[] = [
	{
		title: 'Studio',
		rows: [
			{ label: 'Open hours', values: ['4', '20', 'Any time', 'Unbreakablylongvaluewithnospace'] },
			{ label: 'A shelf', values: [false, true, true, true] },
		],
	},
];
const labels = { tableLabel: 'Memberships compared', featureLabel: 'Feature', yesLabel: 'Yes', noLabel: 'No' };

describe('RbComparison', () => {
	afterEach(() => {
		document.body.replaceChildren();
		window.scrollTo(0, 0);
	});

	function mount(view: JsxRenderable, width = 900) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(view);
		return container;
	}

	const box = (element: Element) => element.getBoundingClientRect();
	const text = (element: Element) => element.textContent!.trim();

	it('is a named table with a header for each column and each feature', () => {
		const container = mount(<RbComparison {...labels} columns={columns} groups={groups} />);
		const table = screen.getByRole('table', { name: 'Memberships compared' }).element();

		expect(Array.from(table.querySelectorAll('th[scope="col"]'), text)).toEqual(['Feature', ...columns]);
		expect(Array.from(table.querySelectorAll('th[scope="row"]'), text)).toEqual(['Open hours', 'A shelf']);
		expect(Array.from(table.querySelectorAll('th[scope="rowgroup"]'), text)).toEqual(['Studio']);
		expect(container.querySelector('button, [tabindex], rui-table')).toBeNull();
	});

	it('says yes and no in words, and hides the glyphs from a screen reader', () => {
		const container = mount(<RbComparison {...labels} columns={columns} groups={groups} />);
		const cells = Array.from(container.querySelectorAll('tbody tr:last-child td'));

		expect(cells.map(text)).toEqual(['No', 'Yes', 'Yes', 'Yes']);
		for (const cell of cells) {
			expect(cell.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
		}
	});

	it('leaves a cell empty for a value that is missing, so the next stays in its column', () => {
		const container = mount(
			<RbComparison
				{...labels}
				columns={['One', 'Two']}
				groups={[{ rows: [{ label: 'Weeks', values: ['4'] }] }]}
			/>,
		);
		expect(Array.from(container.querySelectorAll('td'), text)).toEqual(['4', '']);
	});

	it.each([320, 900])('keeps every value under its column and beside or under its feature at %ipx', (width) => {
		const container = mount(<RbComparison {...labels} columns={columns} groups={groups} />, width);
		const headers = Array.from(container.querySelectorAll('.rb-comparison__column'), box);

		for (const row of container.querySelectorAll('.rb-comparison__row')) {
			const name = box(row.querySelector('th')!);
			const cells = Array.from(row.querySelectorAll('td'), box);
			cells.forEach((cell, index) => {
				expect(Math.abs(cell.left - headers[index].left)).toBeLessThanOrEqual(1);
				expect(Math.abs(cell.width - headers[index].width)).toBeLessThanOrEqual(1);
			});
			if (width === 320) expect(name.bottom).toBeLessThanOrEqual(cells[0].top + 1);
			else expect(Math.abs(name.top - cells[0].top)).toBeLessThanOrEqual(1);
		}
		const root = container.querySelector('section')!;
		expect(root.scrollWidth).toBeLessThanOrEqual(width);
		expect(root.querySelector('.rb-comparison__frame')!.scrollWidth).toBeLessThanOrEqual(width);
	});

	it('draws no line between a feature and its values in a narrow place', () => {
		const container = mount(
			<RbComparison
				{...labels}
				columns={columns}
				groups={[...groups, { title: 'More', rows: groups[0].rows }]}
			/>,
			320,
		);
		for (const name of container.querySelectorAll('.rb-comparison__name')) {
			expect(getComputedStyle(name).borderBottomWidth, name.textContent!).toBe('0px');
		}
	});

	it('keeps the column headers in view while the page scrolls', () => {
		const rows = Array.from({ length: 40 }, (_, index) => ({ label: `Feature ${index}`, values: [true, false] }));
		const container = mount(<RbComparison {...labels} columns={['One', 'Two']} groups={[{ rows }]} />);
		const head = container.querySelector('thead')!;

		window.scrollTo(0, box(head).top + window.scrollY + 300);

		expect(window.scrollY).toBeGreaterThan(0);
		expect(Math.abs(box(head).top)).toBeLessThanOrEqual(1);
	});

	it('draws no heading or group title that it is not given', () => {
		const container = mount(
			<RbComparison {...labels} columns={['One']} groups={[{ rows: [{ label: 'Weeks', values: ['4'] }] }]} />,
		);
		expect(container.querySelector('h2, [scope="rowgroup"]')).toBeNull();
		expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
		const root = container.querySelector('section')!;
		expect(box(container.querySelector('.rb-comparison__frame')!).top).toBe(box(root).top);
	});

	it('renders nothing with nothing to compare', () => {
		expect(mount(<RbComparison {...labels} columns={[]} groups={groups} />).childElementCount).toBe(0);
		expect(mount(<RbComparison {...labels} columns={columns} groups={[{ rows: [] }]} />).childElementCount).toBe(0);
	});
});
