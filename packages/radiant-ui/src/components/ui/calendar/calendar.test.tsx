import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { RuiCalendar } from './index';
import './calendar.css';

const START = '2030-05-05';
const END = '2030-05-09';

function dayButton(container: HTMLElement, iso: string): HTMLButtonElement {
	const button = container.querySelector<HTMLButtonElement>(`[data-calendar-day][data-iso="${iso}"]`);
	if (!button) throw new Error(`No day button for ${iso}`);
	return button;
}

function previewedDays(container: HTMLElement): string[] {
	return Array.from(container.querySelectorAll<HTMLElement>('[data-calendar-day][data-range-middle]')).map(
		(day) => day.getAttribute('data-iso') ?? '',
	);
}

const rendered = (container: HTMLElement) =>
	(container.querySelector('rui-calendar') as HTMLElement & { updateComplete: Promise<void> }).updateComplete;

async function mountRangeCalendar(): Promise<HTMLElement> {
	const container = document.createElement('div');
	document.body.append(container);
	createRoot(container).render(<RuiCalendar selectionMode="range" value={`${START}/${START}`} />);
	await rendered(container);
	return container;
}

describe('RuiCalendar range hover preview', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('marks the days between the start and the hovered day as the preview range', async () => {
		const container = await mountRangeCalendar();

		await userEvent.click(dayButton(container, START));
		await userEvent.hover(dayButton(container, END));

		await rendered(container);
		expect(previewedDays(container)).toEqual(['2030-05-06', '2030-05-07', '2030-05-08']);
	});

	it('clears the preview when the pointer leaves the day grid', async () => {
		const container = await mountRangeCalendar();

		await userEvent.click(dayButton(container, START));
		await userEvent.hover(dayButton(container, END));
		await rendered(container);
		expect(previewedDays(container).length).toBeGreaterThan(0);

		await userEvent.hover(document.body);

		await rendered(container);
		expect(previewedDays(container)).toEqual([]);
	});

	it('keeps the hovered and focused day cells in the document while previewing', async () => {
		const container = await mountRangeCalendar();

		await userEvent.click(dayButton(container, START));
		const focused = dayButton(container, START);
		focused.focus();
		const hovered = dayButton(container, END);
		await userEvent.hover(hovered);
		await rendered(container);
		expect(previewedDays(container).length).toBeGreaterThan(0);

		expect(hovered.isConnected).toBe(true);
		expect(document.activeElement).toBe(focused);
	});

	it('commits the range when the hovered day is pressed', async () => {
		const container = await mountRangeCalendar();
		const host = container.querySelector('rui-calendar') as HTMLElement;

		await userEvent.click(dayButton(container, START));
		const end = dayButton(container, END);
		await userEvent.hover(end);
		end.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		end.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
		end.click();

		await rendered(container);
		expect(host.getAttribute('value')).toBe(`${START}/${END}`);
	});
});

describe('RuiCalendar in a right-to-left layout', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('moves to the next day on ArrowLeft and the previous day on ArrowRight', async () => {
		const container = document.createElement('div');
		container.dir = 'rtl';
		document.body.append(container);
		createRoot(container).render(<RuiCalendar value="2030-05-15" />);
		await rendered(container);
		dayButton(container, '2030-05-15').focus();

		await userEvent.keyboard('{ArrowLeft}');
		await rendered(container);
		expect(document.activeElement).toBe(dayButton(container, '2030-05-16'));

		await userEvent.keyboard('{ArrowRight}');
		await userEvent.keyboard('{ArrowRight}');
		await rendered(container);
		expect(document.activeElement).toBe(dayButton(container, '2030-05-14'));
	});
});

describe('RuiCalendar grid', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('holds the weekday headers and the days, and says when several can be selected', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(<RuiCalendar selectionMode="multiple" />);
		await rendered(container);

		const grid = container.querySelector('[role="grid"]')!;
		expect(grid.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
		expect(grid.querySelectorAll('[role="gridcell"]').length).toBeGreaterThanOrEqual(28);
		expect(grid.getAttribute('aria-multiselectable')).toBe('true');
	});

	it('each month grid is named', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(<RuiCalendar visibleMonths={2} value="2030-05-05" locale="en-US" />);
		await rendered(container);

		const [may, june] = container.querySelectorAll<HTMLElement>('[role="grid"]');
		await expect.element(may!).toHaveAccessibleName('May 2030');
		await expect.element(june!).toHaveAccessibleName('June 2030');
	});

	it('gives every month its weekday headers and shows only those of the first', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(<RuiCalendar visibleMonths={2} />);
		await rendered(container);

		const headersByGrid = Array.from(container.querySelectorAll('[role="grid"]'), (grid) =>
			Array.from(grid.querySelectorAll<HTMLElement>('[role="columnheader"]')),
		);
		expect(headersByGrid.map((headers) => headers.length)).toEqual([7, 7]);
		const [first, second] = headersByGrid as [HTMLElement[], HTMLElement[]];
		expect(second.map((header) => header.textContent)).toEqual(first.map((header) => header.textContent));

		const [shown, unseen] = [first, second].map((headers) => headers[0]!.parentElement!.getBoundingClientRect());
		expect(shown!.width).toBeGreaterThan(100);
		expect(unseen!.width).toBeLessThanOrEqual(1);
		expect(unseen!.height).toBeLessThanOrEqual(1);
	});
});
