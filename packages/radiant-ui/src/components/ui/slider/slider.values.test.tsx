import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
import { RuiSlider, type RuiSliderViewProps } from './slider';
import type { RuiSlider as RuiSliderElement } from './slider.script';
import { powerScale } from '@/lib/value-scale';
import './slider.css';

const cleanups: Array<() => void> = [];

async function mount(props: RuiSliderViewProps, style = 'width:200px') {
	const host = document.createElement('div');
	host.style.cssText = style;
	document.body.append(host);
	const form = document.createElement('form');
	form.style.height = '100%';
	host.append(form);
	const root = createRoot(form);
	const render = (next: RuiSliderViewProps) => root.render(<RuiSlider name="gain" label="Gain" {...next} />);
	render(props);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	await customElements.whenDefined('rui-slider');
	await new Promise((resolve) => setTimeout(resolve, 0));
	const slider = host.querySelector('rui-slider') as RuiSliderElement;
	const track = slider.querySelector('[data-ref="rangeTrack"]') as HTMLElement;
	const thumb = slider.querySelector('[data-thumb]:not([hidden])') as HTMLElement;
	const rect = track.getBoundingClientRect();
	/** A point the given share of the way along a horizontal track. */
	const at = (share: number) => [rect.left + rect.width * share, rect.top + rect.height / 2] as const;
	const log: string[] = [];
	for (const type of ['input', 'change']) slider.addEventListener(type, () => log.push(type));
	return { slider, track, thumb, rect, at, log, submitted: () => new FormData(form).get('gain') };
}

const pointer = (target: EventTarget, type: string, x: number, y: number, shiftKey = false) =>
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y, shiftKey }),
	);
const key = (target: EventTarget, name: string) =>
	target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) cleanup();
});

describe('rui-slider relative drag', () => {
	it('takes hold of the thumb and follows the way of the pointer', async () => {
		const { slider, thumb, rect, at, log } = await mount({ drag: 'relative', value: 20 });
		const [x, y] = at(0.2);

		pointer(thumb, 'pointerdown', x + 8, y);
		pointer(document, 'pointermove', x + 10, y);
		expect(slider.value).toEqual([20]);
		expect(log).toEqual([]);
		pointer(document, 'pointermove', x + 8 + rect.width * 0.3, y);
		expect(slider.value).toEqual([50]);
		pointer(document, 'pointermove', x + 8 + rect.width * 0.5, y, true);
		expect(slider.value).toEqual([52]);
		pointer(document, 'pointerup', x, y);
		expect(log.at(-1)).toBe('change');
	});

	it('goes to a press on the track and drags on from there', async () => {
		const { slider, track, rect, at } = await mount({ drag: 'relative', value: 20 });
		const [x, y] = at(0.6);

		pointer(track, 'pointerdown', x, y);
		expect(slider.value).toEqual([60]);
		pointer(document, 'pointermove', x - rect.width * 0.1, y);
		expect(slider.value).toEqual([50]);
		pointer(document, 'pointerup', x, y);
	});

	it('restores the value on Escape', async () => {
		const { slider, track, at } = await mount({ drag: 'relative', value: 20 });

		pointer(track, 'pointerdown', ...at(0.6));
		key(document, 'Escape');

		expect(slider.value).toEqual([20]);
		expect(track.hasAttribute('data-dragging')).toBe(false);
	});

	it('takes a value set during the drag, shows it and goes on from it', async () => {
		const { slider, thumb, rect, at } = await mount({ drag: 'relative', value: 20 });
		slider.addEventListener('input', () => {
			slider.value = [...slider.value];
		});
		const [x, y] = at(0.2);

		pointer(thumb, 'pointerdown', x, y);
		pointer(document, 'pointermove', x + rect.width * 0.2, y);
		slider.value = [10];
		await slider.updateComplete;
		expect(thumb.getAttribute('aria-valuenow')).toBe('10');
		pointer(document, 'pointermove', x + rect.width * 0.3, y);

		expect(slider.value).toEqual([20]);
		pointer(document, 'pointerup', x, y);
	});
});

describe('rui-slider value settings', () => {
	it('calls formatValue for each thumb of a range', async () => {
		const { slider } = await mount({
			variant: 'range',
			value: [20, 80],
			showValue: true,
			formatValue: (value) => `${value} %`,
		});

		const texts = [...slider.querySelectorAll('[data-thumb]:not([hidden])')].map((thumb) =>
			thumb.getAttribute('aria-valuetext'),
		);
		expect(texts).toEqual(['20 %', '80 %']);
		expect(slider.querySelector('[data-ref="value"]')!.textContent).toBe('20 % – 80 %');
	});

	it('keeps the text on screen when the function goes, until the value changes', async () => {
		const { slider, thumb } = await mount({ value: 50, showValue: true, formatValue: (value) => `${value} dB` });
		const readout = slider.querySelector('[data-ref="value"]')!;

		slider.formatValue = undefined;
		await slider.updateComplete;
		expect([thumb.getAttribute('aria-valuetext'), readout.textContent]).toEqual(['50 dB', '50 dB']);
		slider.value = [60];
		await slider.updateComplete;
		expect([thumb.getAttribute('aria-valuetext'), readout.textContent]).toEqual(['60', '60']);
	});

	it('keeps the fill and thumb apart from the track in forced colors', async () => {
		const { track, thumb } = await mount({ value: 50 });
		const fill = track.querySelector('[data-ref="rangeFill"]')!;
		const forced = (value: string) =>
			cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value }] });

		await forced('active');
		const colors = [getComputedStyle(track).backgroundColor, getComputedStyle(fill).backgroundColor];
		const edge = getComputedStyle(thumb).borderColor;
		await forced('none');

		expect(colors[1]).not.toBe(colors[0]);
		expect(edge).not.toBe(colors[0]);
	});

	it('shows and submits a value kept between two steps', async () => {
		const { slider, thumb, submitted } = await mount({ value: 12.5, snap: 'input', showValue: true });

		expect(slider.value).toEqual([12.5]);
		expect(thumb.getAttribute('aria-valuenow')).toBe('12.5');
		expect(slider.querySelector('[data-ref="value"]')!.textContent).toBe('12.5');
		expect(submitted()).toBe('12.5');
		key(thumb, 'ArrowLeft');
		expect(slider.value).toEqual([12]);
		expect(submitted()).toBe('12');
	});

	it('keeps both ends of a range between steps', async () => {
		const { slider } = await mount({ variant: 'range', value: [1.5, 7.25], snap: 'input' });

		expect(slider.value).toEqual([1.5, 7.25]);
	});

	it('fills from the origin, and not for a range', async () => {
		const { slider, track } = await mount({ min: -50, max: 50, value: -25, origin: 0 });

		expect(track.style.getPropertyValue('--rui-slider-fill-start')).toBe('25%');
		expect(track.style.getPropertyValue('--rui-slider-fill-size')).toBe('25%');
		slider.value = [-25, 25];
		await slider.updateComplete;
		expect(track.style.getPropertyValue('--rui-slider-fill-size')).toBe('50%');
	});

	it('places marks by the scale and follows their changes', async () => {
		const { slider } = await mount({
			min: 20,
			max: 20_000,
			value: 20,
			scale: 'log',
			marks: [20, { value: 20_000, label: 'top' }],
		});
		const marks = () =>
			[...slider.querySelectorAll<HTMLElement>('[data-mark]')].map((mark) => [
				mark.textContent,
				Math.round(Number.parseFloat(mark.style.getPropertyValue('--rui-slider-mark'))),
				mark.closest('[aria-hidden="true"]') !== null,
			]);

		expect(marks()).toEqual([
			['20', 0, true],
			['top', 100, true],
		]);
		slider.formatValue = (value) => `${value} Hz`;
		slider.marks = [20, 200, 2000];
		slider.max = 2000;
		await slider.updateComplete;
		expect(marks()).toEqual([
			['20 Hz', 0, true],
			['200 Hz', 50, true],
			['2000 Hz', 100, true],
		]);
		slider.scale = 'linear';
		slider.marks = [1010];
		await slider.updateComplete;
		expect(marks()).toEqual([['1010 Hz', 50, true]]);
	});

	it('fills the height it is given when the track length is 100%', async () => {
		const { slider, track } = await mount(
			{
				orientation: 'vertical',
				value: 0,
				style: { '--rui-slider-height': '100%', '--rui-slider-track-length': '100%' },
			},
			'height:400px',
		);
		const height = track.getBoundingClientRect().height;

		expect(height).toBeGreaterThan(330);
		expect(height).toBeLessThan(400);
		expect(slider.getBoundingClientRect().height).toBe(400);
	});
});

const tens = (value: number) => Math.round(value / 10) * 10;

describe('rui-slider a listener that rounds the value', () => {
	it('still gets change, and the value of the press as before', async () => {
		const { slider, thumb, at, log } = await mount({ value: 0 });
		const ends: number[][] = [];
		slider.addEventListener('rui-drag-end', (event) => ends.push((event as CustomEvent).detail.before));
		slider.addEventListener('input', () => {
			slider.value = slider.value.map(tens);
		});

		pointer(thumb, 'pointerdown', ...at(0));
		pointer(document, 'pointermove', ...at(0.47));
		await slider.updateComplete;
		pointer(document, 'pointermove', ...at(0.48));
		await slider.updateComplete;
		pointer(document, 'pointerup', ...at(0.47));

		expect([slider.value, ends, log.filter((type) => type === 'change')]).toEqual([[50], [[0]], ['change']]);
	});

	it('does not hold a relative drag back', async () => {
		const { slider, thumb, rect, at } = await mount({ drag: 'relative', value: 0 });
		slider.addEventListener('input', () => {
			slider.value = slider.value.map(tens);
		});
		const [x, y] = at(0);

		pointer(thumb, 'pointerdown', x, y);
		for (let way = 1; way <= rect.width / 2; way += 1) {
			pointer(document, 'pointermove', x + way, y);
			await slider.updateComplete;
		}
		pointer(document, 'pointerup', x, y);

		expect(slider.value).toEqual([50]);
		expect(thumb.getAttribute('aria-valuenow')).toBe('50');
	});
});

describe('rui-slider cut off mid-drag', () => {
	it('leaves no Escape listener when input removes it', async () => {
		const { slider, track, at } = await mount({ drag: 'relative', value: 20 });
		slider.addEventListener('input', () => slider.remove());

		pointer(track, 'pointerdown', ...at(0.6));
		const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		document.body.dispatchEvent(escape);

		expect(escape.defaultPrevented).toBe(false);
	});

	it.each([
		['disabled', 'absolute'],
		['disabled', 'relative'],
		['readOnly', 'absolute'],
	] as const)('ends the drag when it gets %s in an %s drag, keeping the value', async (state, drag) => {
		const { slider, thumb, track, at, log } = await mount({ drag, value: 20 });
		const reasons: string[] = [];
		slider.addEventListener('rui-drag-end', (event) => reasons.push((event as CustomEvent).detail.reason));

		pointer(thumb, 'pointerdown', ...at(0.2));
		pointer(document, 'pointermove', ...at(0.5));
		slider[state] = true;
		await slider.updateComplete;
		pointer(document, 'pointermove', ...at(0.8));
		pointer(document, 'pointerup', ...at(0.8));

		expect([slider.value, reasons, log.filter((type) => type === 'change')]).toEqual([
			[50],
			['release'],
			['change'],
		]);
		expect(track.hasAttribute('data-dragging')).toBe(false);
	});
});

describe('rui-slider a value outside the bounds', () => {
	it('is shown clamped and left as given until it is moved', async () => {
		const { slider, thumb, track, at, log } = await mount({ drag: 'relative', value: 50 });

		slider.value = [150];
		await slider.updateComplete;
		key(thumb, 'ArrowUp');
		pointer(thumb, 'pointerdown', ...at(1));
		pointer(document, 'pointerup', ...at(1));
		await slider.updateComplete;

		expect([slider.value, thumb.getAttribute('aria-valuenow'), log]).toEqual([[150], '100', []]);
		pointer(track, 'pointerdown', ...at(0.5));
		pointer(document, 'pointerup', ...at(0.5));
		expect([slider.value, log]).toEqual([[50], ['input', 'change']]);
	});
});

describe('rui-slider a press between two thumbs', () => {
	it.each([
		['no scale', undefined],
		['a scale', powerScale(1)],
	])('takes the minimum at the exact middle with %s', async (_, scale) => {
		const { slider, track, at } = await mount({ variant: 'range', min: 0, max: 10, value: [1, 3], scale });

		pointer(track, 'pointerdown', ...at(0.2));
		pointer(document, 'pointerup', ...at(0.2));

		expect(slider.value).toEqual([2, 3]);
	});
});

describe('rui-slider range on a scale', () => {
	it('takes the thumb nearest on the track, not in value', async () => {
		const { slider, track, at } = await mount({
			variant: 'range',
			min: 20,
			max: 20_000,
			value: [20, 20_000],
			scale: 'log',
		});

		pointer(track, 'pointerdown', ...at(0.85));
		pointer(document, 'pointerup', ...at(0.85));

		expect(slider.value[0]).toBe(20);
		expect(slider.value[1]).toBeLessThan(20_000);
	});
});
