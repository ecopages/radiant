import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import './item.css';
import { RuiItem, RuiItemActions, RuiItemContent, RuiItemGroup, RuiItemMedia, RuiItemTitle } from './item';

describe('RuiItem', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(width: number) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(
			<RuiItemGroup>
				<RuiItem as="li" interactive>
					<RuiItemMedia>
						<span style="inline-size: 40px; block-size: 40px" />
					</RuiItemMedia>
					<RuiItemContent>
						<RuiItemTitle>
							<a href="#ada">Ada Lovelace</a>
						</RuiItemTitle>
					</RuiItemContent>
					<RuiItemActions>
						<button type="button" style="inline-size: 80px">
							Remove
						</button>
					</RuiItemActions>
				</RuiItem>
			</RuiItemGroup>,
		);
		return container;
	}

	function hit(element: Element): Element | null {
		const { left, top, width, height } = element.getBoundingClientRect();
		return document.elementFromPoint(left + width / 2, top + height / 2);
	}

	it('gives a press on the row to the title link, and a press on an action to the action', () => {
		const root = mount(400);

		expect(hit(root.querySelector('.rui-item__media')!)).toBe(root.querySelector('a'));
		expect(hit(root.querySelector('button')!)).toBe(root.querySelector('button'));
	});

	it('keeps a control outside the actions above the title link, and underlines the current page', () => {
		const container = document.createElement('div');
		container.style.inlineSize = '320px';
		document.body.append(container);
		createRoot(container).render(
			<RuiItem interactive>
				<RuiItemContent>
					<RuiItemTitle>
						<a href="#ada" aria-current="page">
							Ada Lovelace
						</a>
					</RuiItemTitle>
					<a href="#notes">Notes</a>
				</RuiItemContent>
			</RuiItem>,
		);
		const [title, notes] = container.querySelectorAll('a');

		expect(hit(notes)).toBe(notes);
		expect(getComputedStyle(title).textDecorationLine).toBe('underline');
	});

	it('moves the actions under the text when the row is narrow', () => {
		const top = (root: Element, part: string) => root.querySelector(part)!.getBoundingClientRect().top;
		const wide = mount(400);
		expect(top(wide, 'button')).toBeLessThan(top(wide, '.rui-item__media') + 40);
		const narrow = mount(240);
		expect(top(narrow, 'button')).toBeGreaterThanOrEqual(top(narrow, '.rui-item__media') + 40);
	});
});
