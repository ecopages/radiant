import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import { RuiSlider } from '../slider';
import { RuiSlider as RuiSliderElement } from '../slider/slider.script';
import type { RuiValueScaleOption } from '@/lib/value-scale';
import { powerScale } from '@/lib/value-scale';
import { RuiLevelMeter } from './level-meter.script';
import '../../../styles/tailwind.css';
import '../slider/slider.css';
import './level-meter.css';

const cleanups: Array<() => void> = [];
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));
const MARKS = [-60, -12, 6];
const DECIBELS = { min: -60, max: 6 };

async function mount(scale: RuiValueScaleOption, value: number, { min, max } = DECIBELS) {
	const host = document.createElement('div');
	host.style.cssText = 'display:flex;gap:8px;block-size:300px;--rui-slider-header-display:none';
	document.body.append(host);
	const root = createRoot(host);
	root.render(
		<>
			<RuiSlider
				orientation="vertical"
				label="Level"
				min={min}
				max={max}
				value={value}
				scale={scale}
				marks={MARKS.map((mark) => ({ value: mark, label: `${mark} decibels` }))}
				style={{ '--rui-slider-height': '100%', '--rui-slider-track-length': '100%' }}
			/>
			<RuiLevelMeter
				orientation="vertical"
				label="Peak"
				min={min}
				max={max}
				scale={scale}
				style={{ '--rui-level-meter-length': '300px', '--rui-level-meter-fill-color': 'rgb(255, 0, 0)' }}
			/>
		</>,
	);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	await customElements.whenDefined('rui-level-meter');
	await settle();
	const slider = host.querySelector('rui-slider') as RuiSliderElement;
	const meter = host.querySelector('rui-level-meter') as RuiLevelMeter;
	const canvas = meter.querySelector('canvas')!;
	const center = (element: Element) => {
		const rect = element.getBoundingClientRect();
		return rect.top + rect.height / 2;
	};
	/** The height at which the meter's fill ends, read from its pixels. */
	const levelTop = () => {
		const column = canvas.getContext('2d')!.getImageData(Math.floor(canvas.width / 2), 0, 1, canvas.height).data;
		let row = 0;
		while (row < canvas.height && !(column[row * 4] === 255 && column[row * 4 + 2] === 0)) row += 1;
		const rect = canvas.getBoundingClientRect();
		return rect.top + (row / canvas.height) * rect.height;
	};
	return { slider, meter, center, levelTop };
}

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) cleanup();
});

describe('a fader beside a level meter', () => {
	it.each([
		['linear', 'linear' as const, DECIBELS, [-40, -12, 6]],
		['power', powerScale(0.5), DECIBELS, [-40, -12, 6]],
		['log', 'log' as const, { min: 20, max: 20_000 }, [200, 2000, 20_000]],
	])('puts a value at the same height on both, on a %s scale', async (_, scale, range, values) => {
		for (const value of values) {
			const { slider, meter, center, levelTop } = await mount(scale, value, range);

			meter.showLevels([value], 0);

			expect(Math.abs(levelTop() - center(slider.querySelector('[data-thumb="value"]')!))).toBeLessThanOrEqual(1);
			for (const cleanup of cleanups.splice(0)) cleanup();
		}
	});

	it('keeps the bar of a labelled meter as long as the track', async () => {
		const { slider, meter } = await mount('linear', 0);
		const length = (element: Element) => element.getBoundingClientRect().height;
		expect(meter.querySelector('.rui-level-meter__label')!.textContent).toBe('Peak');

		expect(
			Math.abs(length(meter.querySelector('canvas')!) - length(slider.querySelector('[data-ref="rangeTrack"]')!)),
		).toBeLessThanOrEqual(1);
	});

	it('places the marks by the same heights and keeps them clear of the meter', async () => {
		const { slider, meter, center, levelTop } = await mount('linear', 0);
		const marks = [...slider.querySelectorAll('[data-mark]')];

		for (const [index, value] of MARKS.entries()) {
			meter.showLevels([value], index);
			if (value > -60) {
				expect(Math.abs(levelTop() - center(marks[index]))).toBeLessThanOrEqual(1);
			}
			expect(marks[index].getBoundingClientRect().right).toBeLessThanOrEqual(meter.getBoundingClientRect().left);
		}
	});
});
