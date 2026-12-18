import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { userEvent } from 'storybook/test';
import { RuiSlider } from './slider';
import { RuiSlider as RuiSliderElement, type RuiDragEndDetail, type RuiDragStartDetail } from './slider.script';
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

describe('RuiSlider drag events', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	type Logged = { type: string; detail: unknown; value: number[]; dragging: boolean };

	async function mountDrag(element: JsxRenderable) {
		const { host, cleanup } = mount(element);
		await settled();
		const slider = host.querySelector('rui-slider') as RuiSliderElement;
		const track = host.querySelector('[data-ref="rangeTrack"]') as HTMLElement;
		const rect = track.getBoundingClientRect();
		const log: Logged[] = [];
		for (const type of ['rui-drag-start', 'input', 'rui-drag-end', 'change']) {
			slider.addEventListener(type, (event) =>
				log.push({
					type,
					detail: event instanceof CustomEvent ? event.detail : undefined,
					value: [...slider.value],
					dragging: track.hasAttribute('data-dragging'),
				}),
			);
		}
		const at = (ratio: number) => ({
			clientX: rect.left + rect.width * ratio,
			clientY: rect.top + rect.height / 2,
		});
		const fire = (target: EventTarget, type: string, ratio: number) =>
			target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, button: 0, ...at(ratio) }));
		return { host, slider, track, log, fire, cleanup };
	}

	const types = (log: Logged[]) => log.map(({ type }) => type);

	it('fires rui-drag-start before the first input of a track press, with the value before the drag', async () => {
		const { slider, track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);

		fire(track, 'pointerdown', 0.8);
		fire(document, 'pointerup', 0.8);

		expect(types(log)).toEqual(['rui-drag-start', 'input', 'rui-drag-end', 'change']);
		expect(log[0].detail).toEqual({ pointerId: 7, value: [10] } satisfies RuiDragStartDetail<number[]>);
		expect(log[0].value).toEqual([10]);
		expect(log[1].value[0]).toBeGreaterThan(70);
		expect(slider.value[0]).toBeGreaterThan(70);
	});

	it('sets data-dragging on a track press as the rui-drag-start fires, and clears it before rui-drag-end', async () => {
		const { track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);

		fire(track, 'pointerdown', 0.8);
		expect(track.hasAttribute('data-dragging')).toBe(true);
		fire(document, 'pointerup', 0.8);

		expect(track.hasAttribute('data-dragging')).toBe(false);
		expect(log.map(({ type, dragging }) => [type, dragging])).toEqual([
			['rui-drag-start', true],
			['input', true],
			['rui-drag-end', false],
			['change', false],
		]);
	});

	it('fires rui-drag-start for a thumb press, which moves nothing', async () => {
		const { host, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);
		const thumb = host.querySelector('[data-thumb]') as HTMLElement;

		fire(thumb, 'pointerdown', 0.1);
		fire(document, 'pointerup', 0.1);

		expect(types(log)).toEqual(['rui-drag-start', 'rui-drag-end']);
		expect(log[1].detail).toEqual({ pointerId: 7, reason: 'release', before: [10], value: [10] });
	});

	it('fires rui-drag-end with release before change, once, with the value before and after', async () => {
		const { track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);

		fire(track, 'pointerdown', 0.5);
		fire(document, 'pointermove', 0.9);
		fire(document, 'pointerup', 0.9);
		fire(document, 'pointerup', 0.9);

		expect(types(log).filter((type) => type === 'rui-drag-end')).toHaveLength(1);
		expect(types(log).slice(-2)).toEqual(['rui-drag-end', 'change']);
		const end = log.find(({ type }) => type === 'rui-drag-end');
		const expected: RuiDragEndDetail<number[]> = {
			pointerId: 7,
			reason: 'release',
			before: [10],
			value: end?.value ?? [],
		};
		expect(end?.detail).toEqual(expected);
		expect(end?.value[0]).toBeGreaterThan(80);
	});

	it('fires rui-drag-end with cancel before the restoring input', async () => {
		const { slider, track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);

		fire(track, 'pointerdown', 0.8);
		const dragged = [...slider.value];
		log.length = 0;
		fire(document, 'pointercancel', 0.8);

		expect(types(log)).toEqual(['rui-drag-end', 'input']);
		expect(log[0].detail).toEqual({ pointerId: 7, reason: 'cancel', before: [10], value: dragged });
		expect(log[0].value).toEqual(dragged);
		expect(log[1].value).toEqual([10]);
		expect(track.hasAttribute('data-dragging')).toBe(false);
	});

	it('reports the range value of a range slider', async () => {
		const { track, log, fire } = await mountDrag(<RuiSlider variant="range" value={[20, 60]} min={0} max={100} />);

		fire(track, 'pointerdown', 0.9);
		fire(document, 'pointerup', 0.9);

		expect(log[0].detail).toEqual({ pointerId: 7, value: [20, 60] });
		expect(log[2].detail).toEqual({ pointerId: 7, reason: 'release', before: [20, 60], value: [20, 90] });
	});

	it('fires rui-drag-end with destroy and nothing after it when the host disconnects mid-drag', async () => {
		const { slider, track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);

		fire(track, 'pointerdown', 0.8);
		log.length = 0;
		slider.remove();

		expect(types(log)).toEqual(['rui-drag-end']);
		expect(log[0].detail).toMatchObject({ reason: 'destroy', before: [10] });
	});

	it.each([
		['disabled', { disabled: true }],
		['read-only', { readOnly: true }],
	])('fires neither drag event for a %s press, on the track or a thumb', async (_name, props) => {
		const { host, slider, track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);
		Object.assign(slider, props);
		await slider.updateComplete;

		fire(track, 'pointerdown', 0.8);
		fire(document, 'pointerup', 0.8);
		fire(host.querySelector('[data-thumb]') as HTMLElement, 'pointerdown', 0.1);
		fire(document, 'pointerup', 0.1);

		expect(log).toEqual([]);
		expect(slider.value).toEqual([10]);
		expect(track.hasAttribute('data-dragging')).toBe(false);
	});

	it('keeps the drag running when a key is pressed during it', async () => {
		const { host, slider, track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);
		const thumb = host.querySelector('[data-thumb]') as HTMLElement;

		fire(track, 'pointerdown', 0.5);
		press(thumb, 'ArrowRight');
		expect(track.hasAttribute('data-dragging')).toBe(true);
		fire(document, 'pointermove', 0.9);
		expect(slider.value[0]).toBeGreaterThan(80);
		fire(document, 'pointerup', 0.9);

		expect(types(log).filter((type) => type === 'rui-drag-end')).toHaveLength(1);
		expect(log.find(({ type }) => type === 'rui-drag-end')?.detail).toMatchObject({
			reason: 'release',
			before: [10],
		});
	});

	it('keeps the dragged thumb under the pointer when a key moves the other thumb of a range', async () => {
		const { host, slider, track, fire } = await mountDrag(
			<RuiSlider variant="range" value={[20, 60]} min={0} max={100} />,
		);
		const max = host.querySelector('[data-thumb="max"]') as HTMLElement;

		fire(track, 'pointerdown', 0.1);
		press(max, 'ArrowRight');
		expect(slider.value).toEqual([10, 61]);
		fire(document, 'pointermove', 0.3);
		fire(document, 'pointerup', 0.3);

		expect(slider.value).toEqual([30, 61]);
	});

	it('reports copies, so a listener that mutates a detail cannot change the value a cancel restores', async () => {
		const { slider, track, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);
		slider.addEventListener('rui-drag-start', (event) => {
			(event as CustomEvent<RuiDragStartDetail<number[]>>).detail.value[0] = 50;
		});
		slider.addEventListener('rui-drag-end', (event) => {
			(event as CustomEvent<RuiDragEndDetail<number[]>>).detail.before[0] = 60;
		});

		fire(track, 'pointerdown', 0.8);
		fire(document, 'pointercancel', 0.8);

		expect(slider.value).toEqual([10]);
	});

	it('lets a rui-drag-end listener mutate detail.value without changing whether change fires', async () => {
		const { track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);
		track.closest('rui-slider')!.addEventListener('rui-drag-end', (event) => {
			(event as CustomEvent<RuiDragEndDetail<number[]>>).detail.value[0] = 10;
		});

		fire(track, 'pointerdown', 0.8);
		fire(document, 'pointerup', 0.8);

		expect(types(log).at(-1)).toBe('change');
	});

	it('skips the press jump when a rui-drag-start listener removes the slider', async () => {
		const { slider, track, log, fire } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);
		slider.addEventListener('rui-drag-start', () => slider.remove(), { once: true });

		fire(track, 'pointerdown', 0.8);

		expect(types(log)).toEqual(['rui-drag-start', 'rui-drag-end']);
		expect(slider.value).toEqual([10]);
	});

	it('syncs a prop changed during a drag once the drag ends', async () => {
		const { host, slider, track, fire } = await mountDrag(
			<RuiSlider value={10} min={0} max={100} step={2} label="Gain" />,
		);
		const thumb = host.querySelector('[data-thumb="value"]') as HTMLElement;

		fire(track, 'pointerdown', 0.5);
		slider.label = 'Volume';
		await slider.updateComplete;
		fire(document, 'pointerup', 0.5);

		expect(thumb.getAttribute('aria-label')).toBe('Volume');
	});

	it('fires a keyboard input as a native InputEvent and no drag events', async () => {
		const { host, slider, log } = await mountDrag(<RuiSlider value={10} min={0} max={100} step={2} />);
		const events: Event[] = [];
		slider.addEventListener('input', (event) => events.push(event));
		slider.addEventListener('change', (event) => events.push(event));
		press(host.querySelector('[data-thumb]') as HTMLElement, 'ArrowRight');

		expect(log.map(({ type }) => type)).toEqual(['input', 'change']);
		expect(events.map((event) => event instanceof InputEvent)).toEqual([true, false]);
		expect(events.some((event) => event instanceof CustomEvent)).toBe(false);
	});
});
