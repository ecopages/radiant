import axe from 'axe-core';
import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import type { JsxRenderable } from '@ecopages/jsx';
import './contract.css';
import { blockCases } from './block-stories';

/** `scrolled` marks a box in a track that scrolls sideways, where part of it is out of sight until scrolled to. */
type Box = { rect: DOMRect; item?: Element; scrolled: boolean };

const NARROW = 320;
const WIDE = 1100;

describe('the contract every block follows, in a page', () => {
	afterEach(() => {
		document.body.replaceChildren();
		document.documentElement.removeAttribute('dir');
	});

	function mount(view: JsxRenderable, { width = WIDE, dark = false } = {}) {
		const page = document.createElement('main');
		page.style.inlineSize = `${width}px`;
		page.className = dark ? 'dark' : 'light';
		page.style.background = 'var(--background)';
		document.body.append(page);
		createRoot(page).render(view);
		return { page, root: page.firstElementChild as HTMLElement };
	}

	/** Boxes of the lines of text, pictures and drawn glyphs a reader sees, and the item of a list each is in. */
	function visibleBoxes(root: HTMLElement): Box[] {
		const boxes: Box[] = [];
		const add = (part: Element, rects: Iterable<DOMRect>) => {
			const item = part.closest('[class$="__item"], [class*="__item "]') ?? undefined;
			const scrolled = isScrolled(part, root);
			for (const rect of rects) {
				if (rect.width > 0) boxes.push({ rect, item, scrolled });
			}
		};
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		while (walker.nextNode()) {
			const range = document.createRange();
			range.selectNodeContents(walker.currentNode);
			add(walker.currentNode.parentElement!, range.getClientRects());
		}
		for (const picture of root.querySelectorAll('img, svg')) add(picture, [picture.getBoundingClientRect()]);
		for (const glyph of root.querySelectorAll(':empty')) {
			if (!['none', 'normal', '""'].includes(getComputedStyle(glyph, '::before').content)) {
				add(glyph, [glyph.getBoundingClientRect()]);
			}
		}
		return boxes;
	}

	it.each(blockCases)('$block $name: is one element that adds no space around itself', ({ render }) => {
		const { page, root } = mount(render());
		expect(page.childElementCount).toBe(1);
		expect(getComputedStyle(root).margin).toBe('0px');
		expect(root.getBoundingClientRect().width).toBe(WIDE);
	});

	it.each(blockCases)('$block $name: is accessible, light and dark', async ({ render }) => {
		for (const dark of [false, true]) {
			const { page } = mount(render(), { dark });
			const { violations } = await axe.run(page, {
				rules: { region: { enabled: false }, 'page-has-heading-one': { enabled: false } },
			});
			const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' ')}`);
			expect(found, dark ? 'dark' : 'light').toEqual([]);
			page.remove();
		}
	});

	it.each(blockCases)('$block $name: fits a narrow container, both ways', ({ render }) => {
		for (const dir of ['ltr', 'rtl']) {
			document.documentElement.dir = dir;
			const { page, root } = mount(render(), { width: NARROW });
			const { left, right } = page.getBoundingClientRect();
			expect(root.scrollWidth, dir).toBeLessThanOrEqual(NARROW);
			for (const { rect: box, item, scrolled } of visibleBoxes(root)) {
				const around = scrolled ? item!.getBoundingClientRect() : { left, right };
				expect(box.left, dir).toBeGreaterThanOrEqual(around.left - 1);
				expect(box.right, dir).toBeLessThanOrEqual(around.right + 1);
				expect(around.right - around.left, dir).toBeLessThanOrEqual(NARROW);
			}
			page.remove();
		}
	});

	it.each(blockCases)('$block $name: mirrors from right to left', ({ render }) => {
		const offsets = (dir: string) => {
			document.documentElement.dir = dir;
			const { page, root } = mount(render());
			const { left, right } = page.getBoundingClientRect();
			const boxes = Array.from(root.querySelectorAll('[class*="rb-"]'))
				.filter((part) => part.getClientRects().length > 0)
				.map((part) => part.getBoundingClientRect());
			const starts = boxes.map((box) => Math.round(dir === 'rtl' ? right - box.right : box.left - left));
			page.remove();
			return starts;
		};
		const ltr = offsets('ltr');
		const rtl = offsets('rtl');
		for (const [index, start] of ltr.entries()) {
			expect(Math.abs(rtl[index] - start)).toBeLessThanOrEqual(1);
		}
	});

	it.each(blockCases.filter(({ alignable }) => alignable))(
		'$block $name: lines every part up on the side it is told',
		({ render }) => {
			const centered = mount(render({ align: 'center' }), { width: NARROW });
			const page = centered.page.getBoundingClientRect();
			const boxes = visibleBoxes(centered.root);
			const items = new Set(boxes.flatMap(({ item }) => item ?? []));
			const still = new Set(boxes.flatMap(({ item, scrolled }) => (scrolled ? [] : (item ?? []))));
			const loose = boxes.filter(({ item }) => !item).map(({ rect }) => rect);
			expectCentered([...loose, ...Array.from(still, (item) => item.getBoundingClientRect())], page);
			for (const item of items) {
				const inItem = boxes.filter((box) => box.item === item).map(({ rect }) => rect);
				expectCentered(inItem, item.getBoundingClientRect());
			}
			centered.page.remove();

			const start = mount(render({ align: 'start' }), { width: NARROW });
			const [text, ...rest] = visibleBoxes(start.root);
			expect(text.rect.left).toBeLessThanOrEqual(Math.min(...rest.map(({ rect }) => rect.left)) + 2);
		},
	);
});

/** Whether something between a part and the root scrolls sideways. A row there starts at the start, however aligned. */
function isScrolled(part: Element, root: Element): boolean {
	for (let box: Element | null = part; box && box !== root; box = box.parentElement) {
		if (box.scrollWidth > box.clientWidth && ['auto', 'scroll'].includes(getComputedStyle(box).overflowX))
			return true;
	}
	return false;
}

/** Expects every line of boxes in the middle of `around`. Boxes side by side are centered as a whole, not each. */
function expectCentered(boxes: DOMRect[], around: DOMRect): void {
	const middle = (rect: DOMRect) => rect.left + rect.width / 2;
	for (const line of lines(boxes)) {
		expect(Math.abs(middle(line) - middle(around))).toBeLessThanOrEqual(2);
	}
}

function lines(boxes: DOMRect[]): DOMRect[] {
	const joined: DOMRect[] = [];
	for (const box of boxes) {
		const index = joined.findIndex((line) => line.top < box.bottom - 2 && box.top < line.bottom - 2);
		if (index === -1) joined.push(box);
		else joined[index] = union(joined[index], box);
	}
	return joined;
}

function union(one: DOMRect, other: DOMRect): DOMRect {
	const left = Math.min(one.left, other.left);
	const top = Math.min(one.top, other.top);
	const right = Math.max(one.right, other.right);
	const bottom = Math.max(one.bottom, other.bottom);
	return new DOMRect(left, top, right - left, bottom - top);
}
