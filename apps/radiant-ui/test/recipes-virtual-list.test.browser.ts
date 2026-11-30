import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, test } from 'vitest';
import '@ecopages/radiant-ui/themes/default';
import '../src/components/primitive-example/primitive-example.css';
import '../src/content/components/recipes/virtual-list.css';
import { syncExamples } from '../src/components/primitive-example/mount-example';
import { LINE_COUNT, lineText } from '../src/content/components/recipes/virtual-list.data';
import { exampleFrameOptions } from '../src/components/recipe-patterns/example-frame';
import { createFrame, mountForm, trackListeners, type Form } from './mount-recipe';
import { once, until, untilFrame } from './until';

const parts = (root: HTMLElement) => ({
	scroller: root.querySelector<HTMLElement>('[data-scroller]')!,
	list: root.querySelector('ul')!,
	layer: root.querySelector<HTMLElement>('[data-findable]')!,
	input: root.querySelector('input')!,
	status: root.querySelector('[data-status]')!,
});
const row = (list: HTMLElement, line: number) => list.querySelector<HTMLElement>(`[aria-posinset="${line}"]`);
const topIn = (scroller: HTMLElement, element: Element) =>
	element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientTop;

afterEach(() => {
	document.body.innerHTML = '';
	syncExamples();
});

describe.each<Form>(['plain', 'radiant'])('virtual list, %s form', (form) => {
	test('puts only the rows in view in the page, each with its position in the whole list', async () => {
		const { list, status } = parts(await mountForm('virtual-list', form));

		const rows = [...list.children];
		expect(rows.length).toBeGreaterThan(5);
		expect(rows.length).toBeLessThan(30);
		expect(rows[0]!.textContent).toBe(lineText(0));
		expect(rows[0]!.getAttribute('aria-posinset')).toBe('1');
		expect(rows[0]!.getAttribute('aria-setsize')).toBe(String(LINE_COUNT));
		expect(status.textContent).toBe(`${rows.length} of 10,000 lines in the page`);
	});

	test('keeps the scroller at its own height, the rows at its edge and the stand-ins findable inside the docs frame', async () => {
		const root = await mountForm('virtual-list', form);
		const frame = createFrame(exampleFrameOptions('stack'), '');
		document.body.append(frame);
		frame.append(root);
		syncExamples();
		const { scroller, list } = parts(root);
		expect(scroller.getBoundingClientRect().height).toBeLessThan(400);
		expect(topIn(scroller, list.firstElementChild!)).toBe(0);
		expect(getComputedStyle(parts(root).layer.children[6000]!).display).not.toBe('none');

		const scrolled = once(scroller, 'scroll');
		scroller.scrollTop = 100;
		await scrolled;
		expect(list.children.length).toBeLessThan(30);
	});

	test('renders the rows that scroll into view, laid out end to end by their measured heights', async () => {
		const { scroller, list } = parts(await mountForm('virtual-list', form));

		const scrolled = once(scroller, 'scroll');
		scroller.scrollTop = 3000;
		await scrolled;
		await untilFrame(() => {
			const rows = [...list.children];
			const visible = rows.filter((item) => {
				const top = topIn(scroller, item);
				return top + item.getBoundingClientRect().height > 0 && top < scroller.clientHeight;
			});
			expect(visible.length).toBeGreaterThan(3);
			for (let index = 1; index < rows.length; index += 1) {
				const gap = rows[index]!.getBoundingClientRect().top - rows[index - 1]!.getBoundingClientRect().bottom;
				expect(Math.abs(gap)).toBeLessThan(0.5);
			}
		});
		const wrapped = [...list.children].find((item) => item.textContent!.includes('1,204 tests'))!;
		expect(wrapped.getBoundingClientRect().height).toBeGreaterThan(
			list.firstElementChild!.getBoundingClientRect().height,
		);
	});

	test('goes to a line by number and shows it at the top', async () => {
		const { scroller, list, input } = parts(await mountForm('virtual-list', form));

		await userEvent.clear(input);
		await userEvent.type(input, '7500{Enter}');
		await untilFrame(() => expect(Math.abs(topIn(scroller, row(list, 7500)!))).toBeLessThan(1));
	});

	test('lets find in page reach a row that is not rendered', async () => {
		const { scroller, list, layer } = parts(await mountForm('virtual-list', form));
		expect(layer.children).toHaveLength(LINE_COUNT);
		const standIn = layer.children[6000]!;
		expect(standIn.textContent).toBe(lineText(6000));
		expect(standIn.getAttribute('hidden')).toBe('until-found');
		expect(row(list, 6001)).toBeNull();

		standIn.dispatchEvent(new Event('beforematch', { bubbles: true }));
		await until(() => expect(row(list, 6001)).not.toBeNull());
		const shown = row(list, 6001)!;
		expect(topIn(scroller, shown)).toBeGreaterThan(0);
		expect(topIn(scroller, shown)).toBeLessThan(scroller.clientHeight);
		await untilFrame(() => expect(standIn.getAttribute('hidden')).toBe(''));
	});

	test('removes every listener and stand-in when the element leaves, and a fresh copy works', async () => {
		const tracker = trackListeners();
		let root: HTMLElement;
		try {
			root = await mountForm('virtual-list', form);
			expect(tracker.live().length).toBeGreaterThan(0);
			root.remove();
			syncExamples();
			expect(tracker.live(document, window)).toEqual([]);
			expect(tracker.live(root, ...root.querySelectorAll('*'))).toEqual([]);
		} finally {
			tracker.stop();
		}
		expect(parts(root).layer.children).toHaveLength(0);

		const fresh = root.cloneNode(true) as HTMLElement;
		document.body.append(fresh);
		syncExamples();
		await until(() => expect(parts(fresh).layer.children).toHaveLength(LINE_COUNT));
		expect(row(parts(fresh).list, 1)).not.toBeNull();
	});
});
