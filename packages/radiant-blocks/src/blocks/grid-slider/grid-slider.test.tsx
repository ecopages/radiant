import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../contract/contract.css';
import '@ecopages/radiant-ui/scroll-area/styles.css';
import './grid-slider.css';
import { RbGridSlider } from './grid-slider';

const items = Array.from({ length: 4 }, (_, index) => <a href={`#${index}`}>Item {index + 1}</a>);

describe('RbGridSlider', () => {
	afterEach(() => document.body.replaceChildren());

	/** The window stays the same, so only the width of the container can change the layout. */
	function mount(width: number) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(<RbGridSlider label="Posts" previousLabel="Back" nextLabel="On" items={items} />);
		const tops = [...container.querySelectorAll('.rb-grid-slider__item')].map(
			(item) => item.getBoundingClientRect().top,
		);
		return { track: container.querySelector<HTMLElement>('[role="region"]')!, rows: new Set(tops).size };
	}

	it('is one row that takes focus in a narrow container', async () => {
		const { track, rows } = mount(360);
		expect(rows).toBe(1);
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(track);
	});

	it('is a grid with nothing to stop on but the items in a wide container', async () => {
		const { rows } = mount(700);
		expect(rows).toBe(2);
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement?.textContent).toBe('Item 1');
	});
});
