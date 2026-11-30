import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { userEvent } from 'storybook/test';
import { RuiSlider } from './slider';
import { RuiSlider as RuiSliderElement } from './slider.script';
import './slider.css';
void RuiSliderElement;

function mount(element: JsxRenderable): { host: HTMLElement; cleanup: () => void } {
	const host = document.createElement('div');
	document.body.appendChild(host);
	const root = createRoot(host);
	root.render(element);
	return {
		host,
		cleanup: () => {
			root.unmount();
			host.remove();
		},
	};
}

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-slider');
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

function press(thumb: Element, key: string): void {
	thumb.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

describe('RuiSlider pointer drag', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(['replaced', 'removed and added back later'])('drags a track that is %s after connect', async (change) => {
		const { host, cleanup } = mount(<RuiSlider value={0} min={0} max={100} />);
		await settled();
		const slider = host.querySelector('rui-slider') as RuiSliderElement;
		const track = slider.querySelector('[data-ref="rangeTrack"]') as HTMLElement;
		const fresh = track.cloneNode(true) as HTMLElement;
		if (change === 'replaced') {
			track.replaceWith(fresh);
		} else {
			const marker = document.createComment('');
			track.replaceWith(marker);
			await settled();
			marker.replaceWith(fresh);
		}

		const rect = fresh.getBoundingClientRect();
		const init = { bubbles: true, pointerId: 1, button: 0, clientY: rect.top + rect.height / 2 };
		fresh.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: rect.left + rect.width * 0.5 }));
		document.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: rect.left + rect.width * 0.5 }));

		expect(slider.value[0]).toBeGreaterThan(30);
		cleanup();
	});

	it('drags a track that arrives after the host connected', async () => {
		const container = document.createElement('div');
		const root = createRoot(container);
		root.render(<RuiSlider value={0} min={0} max={100} />);
		await settled();
		const slider = container.querySelector('rui-slider') as RuiSliderElement;
		const children = [...slider.childNodes];
		slider.replaceChildren();
		document.body.append(slider);
		slider.append(...children);
		await settled();

		const track = slider.querySelector('[data-ref="rangeTrack"]') as HTMLElement;
		const rect = track.getBoundingClientRect();
		const init = { bubbles: true, pointerId: 1, button: 0, clientY: rect.top + rect.height / 2 };
		track.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: rect.left + rect.width * 0.5 }));
		document.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: rect.left + rect.width * 0.5 }));

		expect(slider.value[0]).toBeGreaterThan(30);
		root.unmount();
	});
});

describe('RuiSlider range keyboard', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('stops End on the minimum thumb at minDistance and Home on the maximum thumb', async () => {
		const { host, cleanup } = mount(
			<RuiSlider variant="range" value={[10, 30]} min={0} max={50} step={5} minDistance={7} />,
		);
		await settled();

		const slider = host.querySelector('rui-slider') as RuiSliderElement;
		const minThumb = host.querySelector('[data-thumb="min"]')!;
		const maxThumb = host.querySelector('[data-thumb="max"]')!;

		press(minThumb, 'End');
		expect(slider.value).toEqual([20, 30]);

		press(maxThumb, 'Home');
		expect(slider.value).toEqual([20, 30]);
		cleanup();
	});
});

describe('RuiSlider single thumb keyboard and pointer', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	async function mountSingle(value: number) {
		const { host, cleanup } = mount(<RuiSlider value={value} min={0} max={100} step={2} />);
		await settled();
		const slider = host.querySelector('rui-slider') as RuiSliderElement;
		const thumb = host.querySelector('[data-thumb]') as HTMLElement;
		return { host, slider, thumb, cleanup };
	}

	it('jumps to the bounds with Home and End', async () => {
		const { slider, thumb, cleanup } = await mountSingle(40);

		press(thumb, 'End');
		expect(slider.value).toEqual([100]);
		press(thumb, 'Home');
		expect(slider.value).toEqual([0]);
		cleanup();
	});

	it('moves ten steps with PageUp and PageDown and clamps at the bounds', async () => {
		const { slider, thumb, cleanup } = await mountSingle(40);

		press(thumb, 'PageUp');
		expect(slider.value).toEqual([60]);
		press(thumb, 'PageDown');
		press(thumb, 'PageDown');
		expect(slider.value).toEqual([20]);
		press(thumb, 'PageDown');
		press(thumb, 'PageDown');
		press(thumb, 'PageDown');
		expect(slider.value).toEqual([0]);
		cleanup();
	});

	it.each(['altKey', 'ctrlKey', 'metaKey'] as const)(
		'leaves a key with %s to the browser: the value and the default stay',
		async (modifier) => {
			const { slider, thumb, cleanup } = await mountSingle(40);
			const event = new KeyboardEvent('keydown', {
				key: 'ArrowLeft',
				[modifier]: true,
				bubbles: true,
				cancelable: true,
			});

			thumb.dispatchEvent(event);

			expect(slider.value).toEqual([40]);
			expect(event.defaultPrevented).toBe(false);
			cleanup();
		},
	);

	it('drags the thumb along the track and emits input', async () => {
		const { host, slider, thumb, cleanup } = await mountSingle(10);
		const track = host.querySelector('[data-ref="rangeTrack"]') as HTMLElement;
		const rect = track.getBoundingClientRect();
		const y = rect.top + rect.height / 2;
		const emissions: unknown[] = [];
		slider.addEventListener('input', () => emissions.push([...slider.value]));

		await userEvent.pointer([
			{ keys: '[MouseLeft>]', target: thumb, coords: { clientX: rect.left + rect.width * 0.1, clientY: y } },
			{ coords: { clientX: rect.left + rect.width * 0.8, clientY: y } },
			{ keys: '[/MouseLeft]' },
		]);

		expect(slider.value[0]).toBeGreaterThan(70);
		expect(emissions.length).toBeGreaterThan(0);
		cleanup();
	});

	it('marks the track data-dragging only while a pointer drags', async () => {
		const { host, slider, thumb, cleanup } = await mountSingle(10);
		const track = host.querySelector('[data-ref="rangeTrack"]') as HTMLElement;
		const rect = track.getBoundingClientRect();
		const y = rect.top + rect.height / 2;
		const duringDrag: boolean[] = [];
		slider.addEventListener('input', () => duringDrag.push(track.hasAttribute('data-dragging')));
		expect(track.hasAttribute('data-dragging')).toBe(false);

		await userEvent.pointer([
			{ keys: '[MouseLeft>]', target: thumb, coords: { clientX: rect.left + rect.width * 0.1, clientY: y } },
			{ coords: { clientX: rect.left + rect.width * 0.5, clientY: y } },
			{ keys: '[/MouseLeft]' },
		]);

		expect(duringDrag.length).toBeGreaterThan(0);
		expect(duringDrag.every(Boolean)).toBe(true);
		expect(track.hasAttribute('data-dragging')).toBe(false);
		cleanup();
	});
});

describe('RuiSlider in a right-to-left layout', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	async function mountRtl(value: number, by: 'attribute' | 'style' = 'attribute') {
		const mounted = mount(<RuiSlider value={value} min={0} max={100} step={2} />);
		if (by === 'attribute') mounted.host.dir = 'rtl';
		else mounted.host.style.direction = 'rtl';
		await settled();
		const slider = mounted.host.querySelector('rui-slider') as RuiSliderElement;
		const thumb = mounted.host.querySelector('[data-thumb]') as HTMLElement;
		const track = mounted.host.querySelector('[data-ref="rangeTrack"]') as HTMLElement;
		return { ...mounted, slider, thumb, track };
	}

	it('increases on ArrowLeft and decreases on ArrowRight', async () => {
		const { slider, thumb, cleanup } = await mountRtl(40);

		press(thumb, 'ArrowLeft');
		expect(slider.value).toEqual([42]);
		press(thumb, 'ArrowRight');
		press(thumb, 'ArrowRight');
		expect(slider.value).toEqual([38]);
		cleanup();
	});

	it('fills from the right edge toward the value', async () => {
		const { track, cleanup } = await mountRtl(40);
		const rect = track.getBoundingClientRect();
		const fill = (track.querySelector('[data-ref="rangeFill"]') as HTMLElement).getBoundingClientRect();

		expect(fill.right).toBeCloseTo(rect.right, 0);
		expect(fill.width).toBeCloseTo(rect.width * 0.4, 0);
		cleanup();
	});

	it.each(['attribute', 'style'] as const)(
		'places the thumb from the right edge and reads a drag from it, with direction set by %s',
		async (by) => {
			const { slider, thumb, track, cleanup } = await mountRtl(20, by);
			const rect = track.getBoundingClientRect();
			const thumbRect = thumb.getBoundingClientRect();
			expect(rect.right - (thumbRect.left + thumbRect.width / 2)).toBeCloseTo(rect.width * 0.2, 0);

			const y = rect.top + rect.height / 2;
			await userEvent.pointer([
				{ keys: '[MouseLeft>]', target: thumb, coords: { clientX: rect.right - rect.width * 0.2, clientY: y } },
				{ coords: { clientX: rect.right - rect.width * 0.8, clientY: y } },
				{ keys: '[/MouseLeft]' },
			]);

			expect(slider.value[0]).toBeGreaterThan(70);
			cleanup();
		},
	);
});

describe('RuiSlider legacy range attributes', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('resets to the authored range-min and range-max after a restore before the first update', async () => {
		const form = document.createElement('form');
		document.body.append(form);
		const slider = document.createElement('rui-slider') as RuiSliderElement;
		slider.setAttribute('name', 'budget');
		slider.setAttribute('range-min', '20');
		slider.setAttribute('range-max', '80');
		form.append(slider);

		slider.formStateRestoreCallback('30,60', 'restore');
		await settled();
		expect(slider.value).toEqual([30, 60]);

		form.reset();
		await settled();

		expect(slider.value).toEqual([20, 80]);
	});

	it('ignores an autofilled string for an authored range that is autofilled before the first update', async () => {
		const form = document.createElement('form');
		document.body.append(form);
		const slider = document.createElement('rui-slider') as RuiSliderElement;
		slider.setAttribute('name', 'budget');
		slider.setAttribute('range-min', '20');
		slider.setAttribute('range-max', '80');
		form.append(slider);

		slider.formStateRestoreCallback('40', 'autocomplete');
		await settled();

		expect(slider.value).toEqual([20, 80]);
		expect(slider.hasAttribute('value')).toBe(true);
	});
});
