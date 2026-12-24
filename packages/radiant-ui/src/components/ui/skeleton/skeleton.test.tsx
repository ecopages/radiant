import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import './skeleton.css';
import { RuiSkeleton } from './skeleton';

describe('RuiSkeleton', () => {
	afterEach(() => document.body.replaceChildren());

	it('is as tall as the text it stands for, and hidden from assistive technology', () => {
		const container = document.createElement('div');
		container.style.cssText = 'width: 20rem; font: 16px/24px sans-serif';
		document.body.append(container);
		createRoot(container).render(<RuiSkeleton lines={3} />);
		const skeleton = container.querySelector('.rui-skeleton')!;
		const lines = [...skeleton.children].map((line) => line.getBoundingClientRect().width);

		expect(skeleton.getAttribute('aria-hidden')).toBe('true');
		expect(container.getBoundingClientRect().height).toBeCloseTo(72, 0);
		expect(lines[2]).toBeLessThan(lines[1]);
	});
});
