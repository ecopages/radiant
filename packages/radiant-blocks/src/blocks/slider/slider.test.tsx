import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../contract/contract.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/scroll-area/styles.css';
import './slider.css';
import '../../lib/arrows';
import { RbSlider, RbSliderItem, RbSliderTrack, type RbSliderPresetProps } from './slider';

const items = Array.from({ length: 6 }, (_, index) => <a href={`#${index}`}>Item {index + 1}</a>);

/** The browser animates a scroll made with the keyboard, and a key pressed during one does not count in full. */
async function settled(track: Element): Promise<void> {
	let before = Number.NaN;
	while (before !== track.scrollLeft) {
		before = track.scrollLeft;
		await new Promise((resolve) => setTimeout(resolve, 150));
	}
}

describe('RbSlider', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(props: Partial<RbSliderPresetProps> = {}, dir = 'ltr') {
		const container = document.createElement('div');
		container.dir = dir;
		container.style.inlineSize = '320px';
		document.body.append(container);
		createRoot(container).render(<RbSlider label="Talks" items={items} {...props} />);
		return {
			track: container.querySelector<HTMLElement>('[role="region"]')!,
			parts: [...container.querySelectorAll<HTMLElement>('.rb-slider__item')],
		};
	}

	/** Scrolls at once, as for a reader who asks for less motion, so a key press never lands in a moving track. */
	function mountStill(props?: Partial<RbSliderPresetProps>, dir?: string) {
		const mounted = mount(props, dir);
		mounted.track.style.scrollBehavior = 'auto';
		return mounted;
	}

	const inView = (item: Element, track: Element) => {
		const { left, right } = item.getBoundingClientRect();
		const around = track.getBoundingClientRect();
		return left >= around.left - 1 && right <= around.right + 1;
	};

	it('shows part of the next item', () => {
		const { track, parts } = mount();
		const edge = track.getBoundingClientRect().right;
		expect(parts[1].getBoundingClientRect().left).toBeLessThan(edge);
		expect(parts[1].getBoundingClientRect().right).toBeGreaterThan(edge);
	});

	it.each([
		['ltr', '{ArrowRight}'],
		['rtl', '{ArrowLeft}'],
	])('is a named stop for the Tab key that the arrow keys move through, in %s', async (dir, onward) => {
		const { track, parts } = mountStill({}, dir);
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(track);
		expect(track.getAttribute('aria-label')).toBe('Talks');

		for (const item of parts.slice(1)) {
			await userEvent.keyboard(onward);
			await settled(track);
			expect(inView(item, track), item.textContent!).toBe(true);
		}
	});

	it('brings every item into view as the Tab key reaches what is in it', async () => {
		const { track, parts } = mountStill();
		await userEvent.keyboard('{Tab}');
		for (const [index, item] of parts.entries()) {
			await userEvent.keyboard('{Tab}');
			expect(document.activeElement?.textContent).toBe(`Item ${index + 1}`);
			await expect.poll(() => inView(item, track), { message: `item ${index + 1}` }).toBe(true);
		}
	});

	it('does not fade over an item that has focus', async () => {
		const { track } = mountStill();
		await userEvent.keyboard('{Tab}{Tab}{Tab}');
		expect(document.activeElement?.textContent).toBe('Item 2');
		expect(getComputedStyle(track).maskImage).toBe('none');
	});

	it.each([
		[{}, false],
		[{ previousLabel: 'Previous' }, false],
		[{ previousLabel: 'Previous', nextLabel: 'Next' }, true],
	])('has buttons only when both have a name: %o', (props, named) => {
		mount(props);
		expect(document.querySelectorAll('.rb-slider__button')).toHaveLength(named ? 2 : 0);
	});

	it('draws its arrows as targets for a finger, pointing the way they scroll', () => {
		mount({ previousLabel: 'Previous', nextLabel: 'Next' }, 'rtl');
		for (const button of document.querySelectorAll<HTMLButtonElement>('.rb-slider__button')) {
			button.parentElement!.hidden = false;
			const { width, height } = button.getBoundingClientRect();
			expect([width, height]).toEqual([44, 44]);
			expect(getComputedStyle(button.querySelector('svg')!).scale).toBe('-1 1');
		}
	});

	it.each(['ltr', 'rtl'])('moves through the items with the buttons, in %s', async (dir) => {
		const { track, parts } = mountStill({ previousLabel: 'Previous', nextLabel: 'Next' }, dir);
		const [previous, next] = document.querySelectorAll<HTMLButtonElement>('.rb-slider__button');
		await expect.poll(() => previous.getAttribute('aria-disabled')).toBe('true');
		expect(previous.checkVisibility()).toBe(true);

		await userEvent.click(next);
		await expect.poll(() => inView(parts[1], track)).toBe(true);
		await expect.poll(() => previous.getAttribute('aria-disabled')).toBe('false');
	});

	it('moves through a composed track with the buttons', async () => {
		const container = document.createElement('div');
		container.style.inlineSize = '320px';
		document.body.append(container);
		createRoot(container).render(
			<RbSlider>
				<RbSliderTrack label="Talks" previousLabel="Previous" nextLabel="Next">
					{items.map((item) => (
						<RbSliderItem>{item}</RbSliderItem>
					))}
				</RbSliderTrack>
			</RbSlider>,
		);
		const [previous, next] = container.querySelectorAll('button');
		await expect.poll(() => previous.getAttribute('aria-disabled')).toBe('true');

		await userEvent.click(next);
		await expect.poll(() => previous.getAttribute('aria-disabled')).toBe('false');
	});

	it('renders nothing without items', () => {
		mount({ items: [] });
		expect(document.querySelector('.rb-slider')).toBeNull();
	});
});
