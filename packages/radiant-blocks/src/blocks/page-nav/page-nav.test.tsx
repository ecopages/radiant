import { createRoot } from '@ecopages/jsx/client';
import '../../contract/contract.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/item/styles.css';
import '@ecopages/radiant-ui/pagination/styles.css';
import '@ecopages/radiant-ui/primitives.css';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page as screen, userEvent } from 'vitest/browser';
import type { JsxRenderable } from '@ecopages/jsx';
import './page-nav.css';
import { RbPageNav, RbPageNavNext, RbPageNavPrevious } from './page-nav';

const words = { previousLabel: 'Previous', nextLabel: 'Next' };
const getHref = (page: number) => `#page-${page}`;
const neighbours = {
	previous: { href: '#before', title: 'Before' },
	next: { href: '#after', title: 'After' },
};

describe('RbPageNav', () => {
	/** A wide window, so only the width of the block itself can make it narrow. */
	beforeEach(() => screen.viewport(1280, 800));
	afterEach(() => document.body.replaceChildren());

	function mount(view: JsxRenderable, width = 800) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(view);
		return container;
	}

	const numbers = (page: number, pageCount = 20) => (
		<RbPageNav label="Pages" {...words} page={page} pageCount={pageCount} getHref={getHref} />
	);

	const hrefs = (container: Element, selector: string) =>
		Array.from(container.querySelectorAll(selector), (link) => link.getAttribute('href'));

	it('reaches every page it names by a link, and announces the current one', () => {
		const container = mount(numbers(5));
		expect(hrefs(container, '.rb-page-nav__page')).toEqual([1, 4, 5, 6, 20].map(getHref));
		const current = container.querySelectorAll('[aria-current]');
		expect(current).toHaveLength(1);
		expect(current[0].getAttribute('aria-current')).toBe('page');
		expect(current[0].textContent).toBe('5');
		expect(hrefs(container, '[rel="prev"], [rel="next"]')).toEqual(['#page-4', '#page-6']);
		expect(container.querySelectorAll('button')).toHaveLength(0);
		expect(screen.getByRole('navigation', { name: 'Pages' }).elements()).toHaveLength(1);
	});

	it.each([
		[1, ['#page-2'], 'next'],
		[20, ['#page-19'], 'prev'],
		[99, ['#page-19'], 'prev'],
	])('has no link that leads nowhere on page %i', (page, steps, rel) => {
		const container = mount(numbers(page));
		expect(hrefs(container, '.rb-page-nav__step')).toEqual(steps);
		expect(container.querySelector('.rb-page-nav__step')!.getAttribute('rel')).toBe(rel);
		for (const control of container.querySelectorAll('a, button')) {
			expect(control.getAttribute('href')).toMatch(/^#page-\d+$/);
		}
	});

	it.each([
		['one page', numbers(1, 1)],
		['nothing to go to', <RbPageNav label="Pages" {...words} />],
	])('renders nothing with %s', (_name, view) => {
		expect(mount(view).childElementCount).toBe(0);
	});

	it('names each link after its word and title, and takes a click anywhere on it', () => {
		const container = mount(<RbPageNav label="Posts" {...words} {...neighbours} />, 360);
		for (const name of ['Previous Before', 'Next After']) {
			const link = screen.getByRole('link', { name }).element() as HTMLElement;
			const { left, right, top, height } = link.getBoundingClientRect();
			for (const x of [left + 4, right - 4]) {
				expect(document.elementFromPoint(x, top + height / 2)?.closest('a'), name).toBe(link);
			}
		}
		expect(hrefs(container, 'a')).toEqual(['#before', '#after']);
	});

	it.each([800, 320])('keeps the link back on the start side, written after the link on, at %ipx', (width) => {
		const container = mount(
			<RbPageNav label="Posts">
				<RbPageNavNext href="#after" label="Next">
					After
				</RbPageNavNext>
				<RbPageNavPrevious href="#before" label="Previous">
					Before
				</RbPageNavPrevious>
			</RbPageNav>,
			width,
		);
		const previous = container.querySelector('.rb-page-nav__previous')!.getBoundingClientRect();
		const next = container.querySelector('.rb-page-nav__next')!.getBoundingClientRect();
		if (width === 800) {
			expect(previous.top).toBe(next.top);
			expect(previous.right).toBeLessThan(next.left);
		} else {
			expect(previous.width).toBe(width);
			expect(next.width).toBe(width);
		}
	});

	it('shows the words of the steps where the block is wide, also in a narrow window', async () => {
		await screen.viewport(600, 800);
		const container = mount(numbers(10), 560);
		const words = Array.from(container.querySelectorAll('.rb-page-nav__word'), (word) =>
			Math.round(word.getBoundingClientRect().width),
		);
		expect(words).toHaveLength(2);
		expect(Math.min(...words)).toBeGreaterThan(20);
	});

	it('keeps only the arrows of the steps in a narrow place, with their names, on one row', () => {
		const container = mount(numbers(10), 320);
		for (const name of ['Previous', 'Next']) {
			const link = screen.getByRole('link', { name, exact: true }).element();
			expect(link.getBoundingClientRect().width).toBeLessThanOrEqual(40);
		}
		const tops = Array.from(container.querySelectorAll('li'), (item) => {
			const { top, height } = item.getBoundingClientRect();
			return Math.round(top + height / 2);
		});
		expect(new Set(tops).size).toBe(1);
		expect(container.querySelector('nav')!.scrollWidth).toBeLessThanOrEqual(320);
	});

	it('goes through the links in order with the Tab key', async () => {
		mount(<RbPageNav label="Pages" {...words} page={2} pageCount={3} getHref={getHref} />);
		const reached: (string | null)[] = [];
		for (let stop = 0; stop < 5; stop += 1) {
			await userEvent.tab();
			reached.push(document.activeElement!.textContent);
		}
		expect(reached).toEqual(['Previous', '1', '2', '3', 'Next']);
	});
});
