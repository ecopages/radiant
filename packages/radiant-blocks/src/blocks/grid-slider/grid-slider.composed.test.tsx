import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../contract/contract.css';
import '@ecopages/radiant-ui/scroll-area/styles.css';
import './grid-slider.css';
import '../../lib/arrows';
import { RbGridSlider, RbGridSliderItem, RbGridSliderTrack } from './grid-slider';

describe('RbGridSlider written from its parts', () => {
	afterEach(() => document.body.replaceChildren());

	it('moves through the items with the buttons in a narrow container', async () => {
		const container = document.createElement('div');
		container.style.inlineSize = '360px';
		document.body.append(container);
		createRoot(container).render(
			<RbGridSlider>
				<RbGridSliderTrack label="Posts" previousLabel="Back" nextLabel="On">
					{Array.from({ length: 4 }, (_, index) => (
						<RbGridSliderItem>
							<a href={`#${index}`}>Item {index + 1}</a>
						</RbGridSliderItem>
					))}
				</RbGridSliderTrack>
			</RbGridSlider>,
		);
		const [previous, next] = container.querySelectorAll('button');
		await expect.poll(() => previous.getAttribute('aria-disabled')).toBe('true');

		await userEvent.click(next);
		await expect.poll(() => previous.getAttribute('aria-disabled')).toBe('false');
	});
});
