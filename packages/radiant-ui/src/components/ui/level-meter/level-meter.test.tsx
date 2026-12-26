import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cdp } from 'vitest/browser';
import { RuiLevelMeter, type RuiLevelMeterProps } from './level-meter.script';
import './level-meter.css';

const cleanups: Array<() => void> = [];

const COLORS = [
	'--rui-level-meter-fill-color: rgb(255, 0, 0)',
	'--rui-level-meter-track-color: rgb(0, 0, 255)',
	'--rui-level-meter-peak-color: rgb(0, 255, 0)',
	'--rui-level-meter-length: 200px',
	'--rui-level-meter-warm-color: rgb(255, 255, 0)',
	'--rui-level-meter-hot-color: rgb(255, 0, 255)',
].join(';');
const NAMES: Record<string, string> = {
	'255,0,0': 'fill',
	'0,0,255': 'track',
	'0,255,0': 'peak',
	'255,255,0': 'warm',
	'255,0,255': 'hot',
};

async function mount(props: RuiLevelMeterProps) {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	root.render(<RuiLevelMeter {...props} />);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	await customElements.whenDefined('rui-level-meter');
	await new Promise((resolve) => setTimeout(resolve, 0));
	const meter = host.querySelector('rui-level-meter') as RuiLevelMeter;
	meter.style.cssText = COLORS;
	const canvas = meter.querySelector('canvas')!;
	await new Promise((resolve) => setTimeout(resolve, 100));
	/** What is painted at a share of the way along a channel, counted from the start of the bar. */
	const at = (share: number, channel = 0) => {
		const vertical = meter.orientation === 'vertical';
		const across = vertical ? canvas.width : canvas.height;
		const middle = Math.floor((across / meter.channels) * (channel + 0.5));
		const along = Math.floor(((vertical ? canvas.height : canvas.width) - 1) * (vertical ? 1 - share : share));
		const [x, y] = vertical ? [middle, along] : [along, middle];
		const pixel = canvas.getContext('2d')!.getImageData(x, y, 1, 1).data;
		return NAMES[pixel.slice(0, 3).join(',')] ?? pixel.slice(0, 4).join(',');
	};
	return { meter, canvas, at };
}

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) cleanup();
});

describe('rui-level-meter', () => {
	it('is one image named by its label, with one canvas', async () => {
		const { meter } = await mount({ label: 'Master', channels: 2 });

		expect(meter.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('Master');
		expect(meter.querySelectorAll('canvas')).toHaveLength(1);
	});

	it('draws one level per channel, one pixel for each of the screen', async () => {
		const { meter, canvas, at } = await mount({ channels: 2 });

		expect(meter.showLevels([75, 25], 0)).toBe(true);

		expect([at(0.7), at(0.8), at(0.2, 1), at(0.3, 1)]).toEqual(['fill', 'track', 'fill', 'track']);
		expect(canvas.width).toBe(Math.round(canvas.getBoundingClientRect().width * devicePixelRatio));
		expect(canvas.height).toBe(Math.round(canvas.getBoundingClientRect().height * devicePixelRatio));
	});

	it('colors the zones from their levels and tints them while empty', async () => {
		const { meter, at } = await mount({ warm: 60, hot: 80 });

		meter.showLevels([100], 0);
		expect([at(0.5), at(0.7), at(0.9)]).toEqual(['fill', 'warm', 'hot']);
		meter.showLevels([0], 16);
		expect(at(0.5)).toBe('track');
		expect([at(0.7), at(0.9)]).not.toContain('track');
		meter.hot = 65;
		await meter.updateComplete;
		meter.showLevels([100], 32);
		expect([at(0.62), at(0.7)]).toEqual(['warm', 'hot']);
	});

	it('draws only when a pixel changes', async () => {
		const { meter, canvas } = await mount({ channels: 2 });
		meter.showLevels([75, 25], 0);
		const fill = vi.spyOn(canvas.getContext('2d')!, 'fillRect');

		meter.showLevels([75, 25], 16);
		meter.showLevels([75.01, 25], 32);

		expect(fill).not.toHaveBeenCalled();
	});

	it('holds a peak mark, then lets it fall by the clock, and rests when nothing is up', async () => {
		const { meter, at } = await mount({ peakHold: 1000 });

		meter.showLevels([80], 0);
		meter.showLevels([0], 1000);
		expect(at(0.797)).toBe('peak');
		expect(meter.showLevels([0], 2000)).toBe(true);
		expect([at(0.297), at(0.797)]).toEqual(['peak', 'track']);
		expect(meter.showLevels([0], 3000)).toBe(false);
		expect(at(0)).toBe('track');
	});

	it('spreads levels by its scale and fills a vertical bar from the bottom', async () => {
		const { meter, canvas, at } = await mount({ orientation: 'vertical', min: 1, max: 100, scale: 'log' });

		meter.showLevels([10], 0);

		expect([at(0.45), at(0.55)]).toEqual(['fill', 'track']);
		expect(canvas.getBoundingClientRect().height).toBeGreaterThan(150);
	});

	it('follows a change of the range and of the channels', async () => {
		const { meter, at } = await mount({});
		meter.showLevels([50], 0);

		meter.max = 200;
		meter.channels = 2;
		await meter.updateComplete;
		await new Promise((resolve) => setTimeout(resolve, 100));
		meter.showLevels([50, 200], 16);

		expect([at(0.2), at(0.3), at(0.9, 1)]).toEqual(['fill', 'track', 'fill']);
	});

	it('draws again after a resize and after a change of color', async () => {
		const { meter, canvas, at } = await mount({});
		meter.showLevels([50], 0);
		const width = canvas.width;

		meter.style.setProperty('--rui-level-meter-length', '100px');
		await expect.poll(() => canvas.width).toBe(width / 2);
		expect([at(0.45), at(0.55)]).toEqual(['fill', 'track']);

		meter.style.setProperty('--rui-level-meter-fill-color', 'rgb(0, 255, 0)');
		await expect.poll(() => at(0.25)).toBe('peak');
	});

	it('paints with system colors in forced colors', async () => {
		const { meter, at } = await mount({});
		meter.showLevels([50], 0);
		const forced = (value: string) =>
			cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value }] });

		await forced('active');
		try {
			await expect.poll(() => at(0.25)).not.toBe('fill');
			expect(at(0.25)).not.toBe(at(0.75));
		} finally {
			await forced('none');
		}
	});

	it('works where the box of screen pixels cannot be observed', async () => {
		const observe = ResizeObserver.prototype.observe;
		const stub = vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(function (
			this: ResizeObserver,
			target,
			options,
		) {
			if (options?.box === 'device-pixel-content-box') throw new TypeError('unsupported box');
			observe.call(this, target, options);
		});
		try {
			const { meter, canvas } = await mount({});
			meter.style.setProperty('--rui-level-meter-length', '250px');
			await expect.poll(() => canvas.width).toBe(Math.round(250 * devicePixelRatio));
		} finally {
			stub.mockRestore();
		}
	});

	it('reads no layout while it has no size, and draws once it is shown', async () => {
		const { meter, canvas, at } = await mount({});
		const shown = () => new Promise((resolve) => setTimeout(resolve, 100));
		meter.style.display = 'none';
		await shown();
		const read = vi.spyOn(canvas, 'getBoundingClientRect');
		const draw = vi.spyOn(canvas.getContext('2d')!, 'fillRect');

		meter.showLevels([50], 0);
		meter.showLevels([60], 16);

		expect(read).not.toHaveBeenCalled();
		expect(draw).not.toHaveBeenCalled();
		meter.style.display = '';
		await shown();
		expect([at(0.55), at(0.65)]).toEqual(['fill', 'track']);
	});

	it('draws again once a lost context is restored', async () => {
		const { meter, canvas, at } = await mount({});
		meter.showLevels([50], 0);
		canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);

		canvas.dispatchEvent(new Event('contextrestored'));

		expect([at(0.25), at(0.75)]).toEqual(['fill', 'track']);
	});

	it('shows the empty part of a zone as the rest with a zone opacity of 0', async () => {
		const { meter, at } = await mount({ warm: 60, hot: 80 });
		meter.style.setProperty('--rui-level-meter-zone-opacity', '0');
		await new Promise((resolve) => setTimeout(resolve, 100));

		meter.showLevels([0], 0);

		expect([at(0.7), at(0.9)]).toEqual(['track', 'track']);
	});

	it('keeps its levels when the range changes', async () => {
		const { meter, at } = await mount({});
		meter.showLevels([50], 0);

		meter.max = 200;
		await meter.updateComplete;

		expect([at(0.2), at(0.3)]).toEqual(['fill', 'track']);
	});

	it('leaves a missing channel empty with min above max', async () => {
		const { meter, at } = await mount({ min: 100, max: 0, channels: 2 });

		meter.showLevels([50], 0);

		expect(at(0.5, 1)).toBe('track');
	});

	it('draws nothing while it is disconnected, and draws again once it is back', async () => {
		const { meter, at } = await mount({});
		const parent = meter.parentElement!;
		meter.remove();

		expect(meter.showLevels([100], 0)).toBe(false);
		parent.append(meter);
		await new Promise((resolve) => setTimeout(resolve, 100));
		meter.showLevels([100], 16);

		expect(at(0.9)).toBe('fill');
	});
});
