import { afterEach, describe, expect, it } from 'vitest';
import {
	VirtualizerController,
	createVirtualizerController,
	type VirtualRange,
	type VirtualizerControllerConfig,
} from './virtualizer-controller';

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
const microtask = () => Promise.resolve();

/** Waits for the scroll event the controller reads after a scroll position changes. */
async function scrollTo(scroller: HTMLElement, top: number): Promise<void> {
	const scrolled = new Promise((resolve) => scroller.addEventListener('scroll', resolve, { once: true }));
	scroller.scrollTop = top;
	await scrolled;
}

/**
 * A 100px scroller over `count` rows of 20px estimated size. With `sizeOf`, `onRange` renders the rows at their
 * offsets with that real size and measures them, as a component does.
 */
function mount(
	count: number,
	{ sizeOf, ...config }: Partial<VirtualizerControllerConfig> & { sizeOf?: (index: number) => number } = {},
) {
	const scroller = document.createElement('div');
	scroller.style.cssText = 'height: 100px; width: 100px; overflow: auto;';
	const spacer = document.createElement('div');
	spacer.style.position = 'relative';
	scroller.append(spacer);
	document.body.append(scroller);
	const ranges: VirtualRange[] = [];
	const controller: VirtualizerController = new VirtualizerController({
		getScroller: () => scroller,
		getCount: () => count,
		estimate: () => 20,
		overscan: 2,
		onRange: (range) => {
			ranges.push(range);
			spacer.style.height = `${range.total}px`;
			if (sizeOf) {
				spacer.querySelectorAll('[data-row]').forEach((row) => row.remove());
				for (const item of range.items) {
					const row = document.createElement('div');
					row.dataset.row = String(item.index);
					row.style.cssText = `position: absolute; top: ${item.start}px; height: ${sizeOf(item.index)}px;`;
					spacer.append(row);
					controller.measure(item.index, row);
				}
			}
		},
		...config,
	});
	return { scroller, spacer, ranges, controller, last: () => ranges.at(-1)! };
}

describe('VirtualizerController', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	it('reports the rows in view plus overscan, and follows scrolling', async () => {
		const { scroller, controller, last, ranges } = mount(1000);

		controller.attach();
		expect(last()).toMatchObject({ start: 0, end: 7, total: 20000 });
		expect(last().items[3]).toEqual({ index: 3, start: 60, size: 20 });

		await scrollTo(scroller, 200);
		expect(last()).toMatchObject({ start: 8, end: 17 });
		expect(last().items[0]).toEqual({ index: 8, start: 160, size: 20 });

		await scrollTo(scroller, 205);
		expect(last()).toMatchObject({ start: 8, end: 18 });
		const reported = ranges.length;
		await scrollTo(scroller, 215);
		expect(ranges).toHaveLength(reported);

		controller.destroy();
	});

	it('corrects the offsets with measured sizes', async () => {
		const { controller, last } = mount(1000, { sizeOf: (index) => (index % 2 === 0 ? 40 : 20) });

		controller.attach();
		await microtask();
		expect(last().items.slice(0, 4)).toEqual([
			{ index: 0, start: 0, size: 40 },
			{ index: 1, start: 40, size: 20 },
			{ index: 2, start: 60, size: 40 },
			{ index: 3, start: 100, size: 20 },
		]);
		expect(last().end).toBe(5);
		expect(last().total).toBe(20000 + 20 * 4);

		controller.destroy();
	});

	it('keeps the rows in view in place when rows above them are measured', async () => {
		const { scroller, spacer, controller } = mount(1000, { sizeOf: () => 30 });
		controller.attach();
		await microtask();
		await scrollTo(scroller, 2000);
		await microtask();
		const top = (index: number) =>
			spacer.querySelector<HTMLElement>(`[data-row="${index}"]`)!.getBoundingClientRect().top -
			scroller.getBoundingClientRect().top;
		const visible = Number(
			[...spacer.querySelectorAll<HTMLElement>('[data-row]')].find((row) => top(Number(row.dataset.row)) >= 0)!
				.dataset.row,
		);
		const before = top(visible);

		await scrollTo(scroller, scroller.scrollTop - 30);
		await microtask();
		expect(top(visible)).toBe(before + 30);

		controller.destroy();
	});

	it('scrolls a row to the start, center or end of the viewport', () => {
		const { scroller, controller, last } = mount(1000);
		controller.attach();

		controller.scrollToIndex(50, { align: 'start' });
		expect(scroller.scrollTop).toBe(1000);
		expect(last().items.some((item) => item.index === 50)).toBe(true);
		controller.scrollToIndex(50, { align: 'center' });
		expect(scroller.scrollTop).toBe(960);
		controller.scrollToIndex(50, { align: 'end' });
		expect(scroller.scrollTop).toBe(920);
		controller.scrollToIndex(49);
		expect(scroller.scrollTop).toBe(920);
		controller.scrollToIndex(80);
		expect(scroller.scrollTop).toBe(1520);

		controller.destroy();
	});

	it('keeps a row taller than the viewport at the start after scrolling to it with auto', async () => {
		const { scroller, controller, last } = mount(1000, { sizeOf: (index) => (index === 100 ? 300 : 20) });
		controller.attach();
		await microtask();

		controller.scrollToIndex(100);
		await microtask();
		await microtask();
		const row = last().items.find((item) => item.index === 100)!;
		expect(row.size).toBe(300);
		expect(scroller.scrollTop).toBe(row.start);

		controller.destroy();
	});

	it('keeps a scrolled-to row aligned once the rows around it are measured', async () => {
		const { scroller, controller, last } = mount(1000, { sizeOf: () => 30 });
		controller.attach();
		await microtask();

		controller.scrollToIndex(100, { align: 'end' });
		await microtask();
		await microtask();
		const row = last().items.find((item) => item.index === 100)!;
		expect(row.size).toBe(30);
		expect(scroller.scrollTop + scroller.clientHeight).toBe(row.start + row.size);

		controller.destroy();
	});

	it('reports the range again when the viewport changes size, so rows are measured again', async () => {
		const { scroller, controller, ranges } = mount(1000);
		controller.attach();
		await frame();
		const reported = ranges.length;

		scroller.style.width = '160px';
		await frame();
		expect(ranges).toHaveLength(reported + 1);
		expect(ranges.at(-1)).toMatchObject({ start: 0, end: 7 });

		controller.destroy();
	});

	it('scrolls along the inline axis when horizontal', async () => {
		const { scroller, spacer, controller, last } = mount(1000, { horizontal: true });
		spacer.style.height = '1px';
		controller.attach();
		spacer.style.width = `${last().total}px`;

		controller.scrollToIndex(50, { align: 'start' });
		expect(scroller.scrollLeft).toBe(1000);
		expect(last()).toMatchObject({ start: 48, end: 57 });

		controller.destroy();
	});

	it('renders a stand-in per row for find in page, hidden until found outside the range', async () => {
		const layer = document.createElement('div');
		const { scroller, spacer, controller, last } = mount(1000, {
			findable: { text: (index) => `Row ${index}`, getLayer: () => layer },
		});
		spacer.append(layer);
		controller.attach();
		const standIns = [...layer.children] as HTMLElement[];

		expect(standIns).toHaveLength(1000);
		expect(standIns[500]!.textContent).toBe('Row 500');
		expect(standIns[500]!.getAttribute('hidden')).toBe('until-found');
		expect(standIns[3]!.getAttribute('hidden')).toBe('');

		standIns[500]!.dispatchEvent(new Event('beforematch', { bubbles: true }));
		expect(standIns[500]!.getAttribute('hidden')).toBe('until-found');
		expect(scroller.scrollTop).toBe(500 * 20 + 10 - 50);
		expect(last().items.some((item) => item.index === 500)).toBe(true);
		expect(standIns[500]!.style.insetBlockStart).toBe('10000px');
		expect(standIns[3]!.getAttribute('hidden')).toBe('until-found');

		standIns[500]!.removeAttribute('hidden');
		await frame();
		expect(standIns[500]!.getAttribute('hidden')).toBe('');

		controller.destroy();
		expect(layer.children).toHaveLength(0);
	});

	it('scrolls the inline axis right to left and measures rows by width', async () => {
		const scroller = document.createElement('div');
		scroller.style.cssText = 'width: 100px; height: 40px; overflow: auto; direction: rtl;';
		const spacer = document.createElement('div');
		spacer.style.cssText = 'position: relative; height: 1px;';
		scroller.append(spacer);
		document.body.append(scroller);
		const ranges: VirtualRange[] = [];
		const controller: VirtualizerController = new VirtualizerController({
			getScroller: () => scroller,
			getCount: () => 1000,
			estimate: () => 20,
			horizontal: true,
			onRange: (range) => {
				ranges.push(range);
				spacer.style.width = `${range.total}px`;
				const rows = range.items.map((item) => {
					const row = document.createElement('div');
					row.style.cssText = `position: absolute; inset-inline-start: ${item.start}px; width: 30px; height: 1px;`;
					return row;
				});
				spacer.replaceChildren(...rows);
				rows.forEach((row, position) => controller.measure(range.items[position]!.index, row));
			},
		});

		controller.attach();
		expect(ranges.at(-1)).toMatchObject({ start: 0, end: 9 });
		await microtask();
		expect(ranges.at(-1)!.items[1]).toEqual({ index: 1, start: 30, size: 30 });

		controller.scrollToIndex(50, { align: 'start' });
		await microtask();
		const row = ranges.at(-1)!.items.find((item) => item.index === 50)!;
		expect(scroller.scrollLeft).toBe(-row.start);
		expect(ranges.at(-1)!.start).toBe(46);

		controller.destroy();
	});

	it('keeps the estimate for a row with no layout box, so a list in a hidden panel renders once shown', async () => {
		const panel = document.createElement('div');
		panel.hidden = true;
		document.body.append(panel);
		const { scroller, controller, last } = mount(3, { overscan: 0, sizeOf: () => 30 });
		panel.append(scroller);
		controller.attach();
		await microtask();
		expect(last()).toMatchObject({ start: 0, end: 1, total: 60 });

		panel.hidden = false;
		await frame();
		expect(last()).toMatchObject({ start: 0, end: 3, total: 90 });

		controller.destroy();
	});

	it('aligns a row to the end past the old total once measurements grow it', async () => {
		const { scroller, controller, last } = mount(100, { sizeOf: (index) => (index === 96 ? 80 : 20) });
		controller.attach();

		controller.scrollToIndex(99, { align: 'end' });
		await microtask();
		await microtask();
		expect(last().total).toBe(2060);
		expect(scroller.scrollTop).toBe(1960);

		controller.destroy();
	});

	it('drops a pending alignment on refresh, so a removed row does not move the scroll position', async () => {
		let count = 100;
		const { scroller, controller } = mount(0, { getCount: () => count, sizeOf: () => 30 });
		controller.attach();

		controller.scrollToIndex(99, { align: 'end' });
		count = 80;
		controller.refresh();
		await microtask();
		await microtask();
		expect(Number.isFinite(scroller.scrollTop)).toBe(true);
		expect(scroller.scrollTop).toBeGreaterThan(0);

		controller.destroy();
	});

	it('keeps the viewport inside a row it starts in when that row grows', async () => {
		const { scroller, spacer, controller } = mount(1000);
		controller.attach();
		await scrollTo(scroller, 110);
		const row = document.createElement('div');
		row.style.cssText = 'position: absolute; top: 100px; height: 120px;';
		spacer.append(row);

		controller.measure(5, row);
		await microtask();
		expect(scroller.scrollTop).toBe(110);

		controller.destroy();
	});

	it('cancels a scroll correction when onRange destroys the controller', async () => {
		const scroller = document.createElement('div');
		scroller.style.cssText = 'height: 100px; overflow: auto;';
		const spacer = document.createElement('div');
		spacer.style.position = 'relative';
		scroller.append(spacer);
		document.body.append(scroller);
		let closeOnGrowth = false;
		const controller: VirtualizerController = new VirtualizerController({
			getScroller: () => scroller,
			getCount: () => 100,
			estimate: () => 20,
			onRange: (range) => {
				spacer.style.height = `${range.total}px`;
				if (closeOnGrowth && range.total > 2000) {
					controller.destroy();
					return;
				}
				const rows = range.items.map((item) => {
					const row = document.createElement('div');
					row.style.cssText = `position: absolute; top: ${item.start}px; height: ${item.index === 96 ? 80 : 20}px;`;
					return row;
				});
				spacer.replaceChildren(...rows);
				rows.forEach((row, position) => controller.measure(range.items[position]!.index, row));
			},
		});
		controller.attach();
		closeOnGrowth = true;

		controller.scrollToIndex(99, { align: 'end' });
		await microtask();
		await microtask();
		expect(scroller.scrollTop).toBe(1900);
	});

	it('leaves the matched stand-in until found while the rows it renders are measured', async () => {
		const layer = document.createElement('div');
		const { spacer, controller } = mount(1000, {
			sizeOf: () => 30,
			findable: { text: (index) => `Row ${index}`, getLayer: () => layer },
		});
		spacer.append(layer);
		controller.attach();
		const standIn = layer.children[500]!;

		standIn.dispatchEvent(new Event('beforematch', { bubbles: true }));
		await microtask();
		await microtask();
		expect(standIn.getAttribute('hidden')).toBe('until-found');
		await frame();
		expect(standIn.getAttribute('hidden')).toBe('');

		controller.destroy();
	});

	it('reads the count again on refresh', () => {
		let count = 10;
		const layer = document.createElement('div');
		const { controller, last } = mount(0, {
			getCount: () => count,
			findable: { text: String, getLayer: () => layer },
		});
		controller.attach();
		expect(last()).toMatchObject({ start: 0, end: 7, total: 200 });

		count = 3;
		controller.refresh();
		expect(last()).toMatchObject({ start: 0, end: 3, total: 60 });
		expect(layer.children).toHaveLength(3);
	});

	it('stops reporting after destroy and tolerates repeated calls', async () => {
		const { scroller, controller, ranges } = mount(1000);

		controller.attach();
		controller.attach();
		expect(ranges).toHaveLength(1);

		controller.destroy();
		controller.destroy();
		await scrollTo(scroller, 400);
		expect(ranges).toHaveLength(1);
		expect(() => controller.scrollToIndex(5)).not.toThrow();
		expect(() => controller.measure(5, scroller)).not.toThrow();
		expect(() => controller.refresh()).not.toThrow();
	});

	it('is bound to a host by its factory', () => {
		const scroller = document.createElement('div');
		document.body.append(scroller);
		const connected: Array<() => void> = [];
		const cleanup: Array<() => void> = [];
		const ranges: VirtualRange[] = [];
		const controller = createVirtualizerController(
			{
				registerConnectedCallback: (callback) => connected.push(callback),
				registerCleanupCallback: (callback) => cleanup.push(callback),
			},
			{
				getScroller: () => scroller,
				getCount: () => 5,
				estimate: () => 20,
				onRange: (range) => ranges.push(range),
			},
		);
		expect(ranges).toHaveLength(0);

		connected.forEach((callback) => callback());
		expect(ranges).toHaveLength(1);
		cleanup.forEach((callback) => callback());
		controller.refresh();
		expect(ranges).toHaveLength(1);
	});
});
