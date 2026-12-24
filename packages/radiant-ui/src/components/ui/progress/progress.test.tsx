import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import './progress.css';
import { RuiProgress, type RuiProgressProps } from './progress';

describe('RuiProgress', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(props: RuiProgressProps) {
		const container = document.createElement('div');
		container.style.cssText = 'width: 200px; --duration-normal: 0ms';
		document.body.append(container);
		const root = createRoot(container);
		const show = (next: RuiProgressProps) => {
			root.render(<RuiProgress {...next} />);
			return container.querySelector<HTMLElement>('[role="progressbar"]')!;
		};
		return { bar: show(props), show };
	}
	const fillWidth = (bar: HTMLElement) => bar.querySelector('.rui-progress__fill')!.getBoundingClientRect().width;

	it('fills the share that is done, and moves when it renders again', () => {
		const { bar, show } = mount({ value: 2, max: 8, label: 'Uploading', valueText: '2 of 8 files' });

		expect(bar.getAttribute('aria-label')).toBe('Uploading');
		expect(bar.getAttribute('aria-valuenow')).toBe('2');
		expect(bar.getAttribute('aria-valuemax')).toBe('8');
		expect(bar.getAttribute('aria-valuetext')).toBe('2 of 8 files');
		expect(fillWidth(bar)).toBeCloseTo(50, 0);

		expect(fillWidth(show({ value: 6, max: 8 }))).toBeCloseTo(150, 0);
	});

	it('keeps the value inside the range', () => {
		const { bar, show } = mount({ value: 140 });
		expect(bar.getAttribute('aria-valuenow')).toBe('100');
		expect(show({ value: -5 }).getAttribute('aria-valuenow')).toBe('0');
	});

	it.each(['linear', 'circular'] as const)('has no current value while a %s one is indeterminate', (shape) => {
		const { bar } = mount({ shape, label: 'Loading' });
		expect(bar.hasAttribute('aria-valuenow')).toBe(false);
		expect(bar.getAnimations({ subtree: true })).toHaveLength(1);
	});

	it('draws the ring inside its box', () => {
		const { bar } = mount({ shape: 'circular', value: 50 });
		const box = bar.getBoundingClientRect();
		const track = bar.querySelector<SVGCircleElement>('.rui-progress__track')!;
		const stroke = Number.parseFloat(getComputedStyle(track).strokeWidth);

		expect(track.getBoundingClientRect().width + stroke).toBeCloseTo(box.width, 0);
	});
});
