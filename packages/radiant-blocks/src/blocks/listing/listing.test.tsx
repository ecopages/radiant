import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/chip/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '../../contract/contract.css';
import { StoryPicture } from '../../lib/story-media';
import './listing.css';
import { RbListing } from './listing';

describe('RbListing', () => {
	afterEach(() => document.body.replaceChildren());

	it.each(['list', 'cards', 'compact'] as const)('leads to the item from anywhere in it, as %s', (arrangement) => {
		const page = document.createElement('main');
		page.style.inlineSize = '600px';
		document.body.append(page);
		createRoot(page).render(
			<RbListing
				arrangement={arrangement}
				items={[
					{
						title: 'A chair',
						href: '#chair',
						summary: 'Three clamps.',
						media: <StoryPicture label="A chair" />,
					},
				]}
			/>,
		);
		const link = page.querySelector('a')!;
		const item = page.querySelector('.rb-listing__item')!;
		for (const part of [item, ...item.querySelectorAll('svg, .rb-listing__summary')]) {
			const { left, top, width, height } = part.getBoundingClientRect();
			if (width === 0) continue;
			expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(link);
		}
	});
});
