import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import './card.css';
import { RuiCard, RuiCardFooter, RuiCardHeader, RuiCardMedia, RuiCardTitle } from './card';

describe('RuiCard', () => {
	afterEach(() => document.body.replaceChildren());

	function render(view: Parameters<ReturnType<typeof createRoot>['render']>[0]) {
		const container = document.createElement('div');
		container.style.width = '20rem';
		document.body.append(container);
		createRoot(container).render(view);
		return container;
	}

	it('gives a click anywhere on an interactive card to the title link, and keeps its other links', () => {
		const container = render(
			<RuiCard interactive>
				<RuiCardHeader>
					<RuiCardTitle as="h2">
						<a href="#post">Post</a>
					</RuiCardTitle>
				</RuiCardHeader>
				<RuiCardFooter>
					<a href="#tag">Tag</a>
				</RuiCardFooter>
			</RuiCard>,
		);
		const card = container.querySelector('.rui-card')!.getBoundingClientRect();
		const tag = container.querySelector('a[href="#tag"]')!;
		const box = tag.getBoundingClientRect();

		expect(document.elementFromPoint(card.right - 4, card.bottom - 4)?.getAttribute('href')).toBe('#post');
		expect(document.elementFromPoint(box.left + 2, box.top + 2)).toBe(tag);
	});

	it('runs leading media to the top edge and leaves the border', () => {
		const container = render(
			<RuiCard>
				<RuiCardMedia>
					<div style="height: 2rem" />
				</RuiCardMedia>
				<RuiCardHeader>
					<RuiCardTitle>Title</RuiCardTitle>
				</RuiCardHeader>
			</RuiCard>,
		);
		const card = container.querySelector('.rui-card')!.getBoundingClientRect();
		const media = container.querySelector('.rui-card__media')!.getBoundingClientRect();

		expect(media.top - card.top).toBeCloseTo(1, 0);
		expect(card.width - media.width).toBeCloseTo(2, 0);
	});
});
