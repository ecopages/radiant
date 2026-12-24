import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import './scroll-area.css';
import { RuiScrollArea, type RuiScrollAreaOrientation } from './scroll-area';

const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

describe('RuiScrollArea', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(contentSize: number, orientation: RuiScrollAreaOrientation = 'vertical', dir = 'ltr') {
		const container = document.createElement('div');
		container.dir = dir;
		document.body.append(container);
		createRoot(container).render(
			<RuiScrollArea label="Changes" orientation={orientation} style="inline-size: 200px; block-size: 100px">
				<div style={`inline-size: ${contentSize}px; block-size: ${contentSize}px`} />
			</RuiScrollArea>,
		);
		return container.querySelector<HTMLElement>('[role="region"]')!;
	}
	const fade = (area: Element, edge: string) => getComputedStyle(area).getPropertyValue(`--rui-scroll-area-${edge}`);

	it('is a named stop for the Tab key that the arrow keys scroll', async () => {
		const area = mount(400);
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(area);
		expect(area.getAttribute('aria-label')).toBe('Changes');

		await userEvent.keyboard('{End}');
		await expect.poll(() => area.scrollTop).toBe(300);
	});

	it('fades the edges that hide something', async () => {
		const area = mount(400);
		await frame();
		expect([fade(area, 'block-start'), fade(area, 'block-end')]).toEqual(['0px', '32px']);

		area.scrollTop = 150;
		await frame();
		expect([fade(area, 'block-start'), fade(area, 'block-end')]).toEqual(['32px', '32px']);

		area.scrollTop = 300;
		await frame();
		expect([fade(area, 'block-start'), fade(area, 'block-end')]).toEqual(['32px', '0px']);
	});

	it('fades no edge when everything fits', async () => {
		const area = mount(80);
		await frame();
		expect(['block-start', 'block-end', 'inline-start', 'inline-end'].map((edge) => fade(area, edge))).toEqual(
			Array(4).fill('0px'),
		);
	});

	it.each([
		['ltr', 1],
		['rtl', -1],
	])('fades the start and end of a horizontal area in %s', async (dir, sign) => {
		const area = mount(400, 'horizontal', dir);
		await frame();
		expect([fade(area, 'inline-start'), fade(area, 'inline-end')]).toEqual(['0px', '32px']);

		area.scrollLeft = sign * 200;
		await frame();
		expect([fade(area, 'inline-start'), fade(area, 'inline-end')]).toEqual(['32px', '0px']);
	});
});
