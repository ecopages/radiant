import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import { powerScale } from '@/lib/value-scale';
import { RuiKnob, type RuiKnobViewProps } from './knob';
import { RuiKnobControl, RuiKnobLabel, RuiKnobValue } from './knob-parts';
import type { RuiKnob as RuiKnobElement } from './knob.script';
import './knob.css';

const cleanups: Array<() => void> = [];

async function mount(props: RuiKnobViewProps) {
	const host = document.createElement('div');
	document.body.append(host);
	const form = document.createElement('form');
	host.append(form);
	const root = createRoot(form);
	root.render(<RuiKnob name="gain" label="Gain" {...props} />);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	await customElements.whenDefined('rui-knob');
	await new Promise((resolve) => setTimeout(resolve, 0));
	const knob = host.querySelector('rui-knob') as RuiKnobElement;
	const control = knob.querySelector('[data-ref="control"]') as HTMLElement;
	const log: string[] = [];
	for (const type of ['input', 'change']) knob.addEventListener(type, () => log.push(type));
	return { knob, control, log, submitted: () => new FormData(form).get('gain') };
}

const pointer = (target: EventTarget, type: string, x: number, y: number, shiftKey = false) =>
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y, shiftKey }),
	);
const move = (x: number, y: number, shiftKey = false) => pointer(document, 'pointermove', x, y, shiftKey);
const key = (target: EventTarget, name: string) => {
	const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event;
};

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) cleanup();
});

describe('rui-knob relative drag', () => {
	it('only takes hold on a press and ignores a tremble', async () => {
		const { knob, control, log } = await mount({ drag: 'relative', value: 40 });

		pointer(control, 'pointerdown', 100, 100);
		move(102, 99);
		pointer(document, 'pointerup', 102, 99);

		expect(knob.value).toBe(40);
		expect(log).toEqual([]);
		expect(document.activeElement).toBe(control);
	});

	it('covers the range in 170px up or right, and a tenth of that with Shift', async () => {
		const { knob, control } = await mount({ drag: 'relative', value: 0 });

		pointer(control, 'pointerdown', 100, 300);
		move(100, 215);
		expect(knob.value).toBe(50);
		move(134, 215);
		expect(knob.value).toBe(70);
		move(134, 130, true);
		expect(knob.value).toBe(75);
		pointer(document, 'pointerup', 134, 130);
	});

	it('gets to the next step by slow moves, however large the step is', async () => {
		const { knob, control } = await mount({ drag: 'relative', value: 0, step: 50 });

		pointer(control, 'pointerdown', 100, 300);
		for (let y = 290; y >= 240; y -= 10) move(100, y);

		expect(knob.value).toBe(50);
		pointer(document, 'pointerup', 100, 240);
	});

	it('restores the value on Escape without closing what surrounds it', async () => {
		const { knob, control, log } = await mount({ drag: 'relative', value: 40 });

		pointer(control, 'pointerdown', 100, 300);
		move(100, 215);
		const escape = key(control, 'Escape');
		move(100, 100);

		expect(escape.defaultPrevented).toBe(true);
		expect(knob.value).toBe(40);
		expect(log).toEqual(['input', 'input']);
		expect(key(control, 'Escape').defaultPrevented).toBe(false);
	});

	it('takes a value set during the drag and goes on from it, but not its own echo', async () => {
		const { knob, control } = await mount({ drag: 'relative', value: 0 });
		knob.addEventListener('input', () => {
			const sent = knob.value;
			knob.value = sent;
		});

		pointer(control, 'pointerdown', 100, 300);
		move(100, 215);
		knob.value = 10;
		move(100, 198);

		expect(knob.value).toBe(20);
		pointer(document, 'pointerup', 100, 198);
	});
});

describe('rui-knob value settings', () => {
	it('writes formatValue to the readout and aria-valuetext', async () => {
		const { knob, control } = await mount({ value: 50, formatValue: (value) => `${value} Hz` });

		expect(control.getAttribute('aria-valuetext')).toBe('50 Hz');
		knob.value = 60;
		await knob.updateComplete;

		expect(control.getAttribute('aria-valuetext')).toBe('60 Hz');
		expect(knob.querySelector('[data-ref="centerValue"]')!.textContent).toBe('60 Hz');
	});

	it('keeps the text on screen when the function goes, until the value changes', async () => {
		const { knob, control } = await mount({ value: 50, formatValue: (value) => `${value} Hz` });

		knob.formatValue = undefined;
		await knob.updateComplete;
		expect(control.getAttribute('aria-valuetext')).toBe('50 Hz');
		knob.value = 60;
		await knob.updateComplete;
		expect(control.getAttribute('aria-valuetext')).toBe('60');
	});

	it('shows and submits a value kept between two steps', async () => {
		const { knob, control, submitted } = await mount({ value: 12.5, snap: 'input' });

		expect(knob.value).toBe(12.5);
		expect(control.getAttribute('aria-valuenow')).toBe('12.5');
		expect(control.getAttribute('aria-valuetext')).toBe('12.5');
		expect(submitted()).toBe('12.5');
		key(control, 'ArrowUp');
		await knob.updateComplete;
		expect(knob.value).toBe(13);
		expect(submitted()).toBe('13');
	});

	it('snaps a given value by default', async () => {
		const { control, submitted } = await mount({ value: 12.4 });

		expect(control.getAttribute('aria-valuenow')).toBe('12');
		expect(submitted()).toBe('12');
	});

	it.each([
		['by name', 'log' as const, 20, 20_000, 632],
		['of its own', powerScale(2), 0, 100, 25],
	])('spreads the arc by a scale %s', async (_, scale, min, max, middle) => {
		const { knob, control } = await mount({ drag: 'relative', scale, min, max, value: min });

		pointer(control, 'pointerdown', 100, 300);
		move(100, 215);
		pointer(document, 'pointerup', 100, 215);

		expect(knob.value).toBe(middle);
	});

	it('moves a key by a hundredth of a scale, at least one step', async () => {
		const { knob, control } = await mount({ scale: 'log', min: 20, max: 20_000, value: 20 });

		key(control, 'ArrowUp');
		expect(knob.value).toBe(21);
		key(control, 'PageUp');
		expect(knob.value).toBe(42);
	});

	it('fills from the origin, clamped to the bounds', async () => {
		const { knob, control } = await mount({ min: -50, max: 50, value: -25, origin: 0 });
		const progress = control.querySelector('[data-ref="progress"]')!;
		const share = () => {
			const radius = Number(progress.getAttribute('r'));
			const arc = 2 * Math.PI * radius * (300 / 360);
			return [
				Number(progress.getAttribute('stroke-dasharray')!.split(' ')[0]) / arc,
				-Number(progress.getAttribute('stroke-dashoffset')) / arc,
			];
		};

		expect(share()[0]).toBeCloseTo(0.25);
		expect(share()[1]).toBeCloseTo(0.25);
		knob.origin = 200;
		await knob.updateComplete;
		expect(share()[1]).toBeCloseTo(0.25);
		expect(share()[0]).toBeCloseTo(0.75);
	});

	it('shows composed parts in their order, with what is between them, and names the knob once', async () => {
		const { knob, control } = await mount({
			value: 20,
			formatValue: (value) => `${value} Hz`,
			children: [<RuiKnobControl indicator disc />, <i>~</i>, <RuiKnobLabel />, <RuiKnobValue />],
		});
		const root = knob.querySelector('[data-ref="root"]')!;
		const value = root.querySelector('[data-ref="value"]')!;

		expect([...root.children].map((child) => child.textContent?.trim())).toEqual(['', '~', 'Gain', '20 Hz']);
		expect(root.children[0]).toBe(control);
		expect(control.getAttribute('aria-label')).toBe('Gain');
		expect(root.querySelectorAll(':scope > span:not([aria-hidden="true"])')).toHaveLength(0);
		key(control, 'ArrowUp');
		await knob.updateComplete;
		expect(value.textContent).toBe('21 Hz');
		expect(control.querySelector('[data-ref="indicator"]')!.getAttribute('transform')).toBe(
			`rotate(${120 + 0.21 * 300} 50 50)`,
		);
		expect(control.querySelector('.rui-knob__disc')).not.toBeNull();
		expect(value.getBoundingClientRect().top).toBeGreaterThanOrEqual(control.getBoundingClientRect().bottom);
	});

	it('keeps room for its value, so that a longer one moves nothing', async () => {
		const { knob, control } = await mount({
			value: 1,
			max: 20_000,
			formatValue: (value) => `${value} Hz`,
			children: [<RuiKnobControl />, <RuiKnobLabel />, <RuiKnobValue />],
		});
		knob.style.setProperty('--rui-knob-value-width', '10ch');
		const value = knob.querySelector('[data-ref="value"]')!;
		const before = [knob.getBoundingClientRect().width, control.getBoundingClientRect().left];
		const height = value.getBoundingClientRect().height;

		knob.value = 20_000;
		await knob.updateComplete;

		expect([knob.getBoundingClientRect().width, control.getBoundingClientRect().left]).toEqual(before);
		expect(value.getBoundingClientRect().height).toBe(height);
	});

	it('follows a drag in a value inside the ring, and keeps a label of its own', async () => {
		const { knob, control } = await mount({
			drag: 'relative',
			value: 0,
			children: [
				<RuiKnobLabel>
					<b>icon</b>
				</RuiKnobLabel>,
				<RuiKnobControl>
					<RuiKnobValue />
				</RuiKnobControl>,
			],
		});

		pointer(control, 'pointerdown', 100, 300);
		move(100, 215);
		pointer(document, 'pointerup', 100, 215);

		expect(control.querySelector('[data-ref="value"]')!.textContent).toBe('50');
		knob.label = 'Other';
		await knob.updateComplete;
		expect(knob.querySelector('.rui-knob__label b')!.textContent).toBe('icon');
	});
});

/** The point of the ring that stands for `share` of the range. */
const onArc = (control: HTMLElement, share: number) => {
	const rect = control.getBoundingClientRect();
	const angle = ((120 + share * 300) * Math.PI) / 180;
	const radius = rect.width * 0.4;
	return [
		rect.left + rect.width / 2 + Math.cos(angle) * radius,
		rect.top + rect.height / 2 + Math.sin(angle) * radius,
	] as const;
};
const tens = (value: number) => Math.round(value / 10) * 10;

describe('rui-knob a listener that rounds the value', () => {
	it('still gets change, and the value of the press as before', async () => {
		const { knob, control, log } = await mount({ value: 0 });
		const ends: number[] = [];
		knob.addEventListener('rui-drag-end', (event) => ends.push((event as CustomEvent).detail.before));
		knob.addEventListener('input', () => {
			knob.value = tens(knob.value);
		});

		pointer(control, 'pointerdown', ...onArc(control, 0));
		move(...onArc(control, 0.47));
		move(...onArc(control, 0.48));
		pointer(document, 'pointerup', ...onArc(control, 0.47));

		expect([knob.value, ends, log.filter((type) => type === 'change')]).toEqual([50, [0], ['change']]);
	});

	it('does not hold a relative drag back', async () => {
		const { knob, control } = await mount({ drag: 'relative', value: 0 });
		knob.addEventListener('input', () => {
			knob.value = tens(knob.value);
		});

		pointer(control, 'pointerdown', 100, 300);
		for (let y = 299; y >= 215; y -= 1) move(100, y);
		pointer(document, 'pointerup', 100, 215);

		expect(knob.value).toBe(50);
		expect(control.getAttribute('aria-valuenow')).toBe('50');
	});
});

describe('rui-knob cut off mid-drag', () => {
	it('leaves no Escape listener when focus removes it', async () => {
		const { knob, control } = await mount({ drag: 'relative', value: 40 });
		control.addEventListener('focus', () => knob.remove());

		pointer(control, 'pointerdown', 100, 300);

		expect(key(document.body, 'Escape').defaultPrevented).toBe(false);
	});

	it.each([
		['disabled', 'absolute'],
		['disabled', 'relative'],
		['readOnly', 'absolute'],
	] as const)('ends the drag when it gets %s in an %s drag, keeping the value', async (state, drag) => {
		const { knob, control, log } = await mount({ drag, value: 0 });
		const reasons: string[] = [];
		knob.addEventListener('rui-drag-end', (event) => reasons.push((event as CustomEvent).detail.reason));

		pointer(control, 'pointerdown', ...onArc(control, 0));
		move(...onArc(control, 0.5));
		const dragged = knob.value;
		knob[state] = true;
		await knob.updateComplete;
		move(...onArc(control, 0.9));
		pointer(document, 'pointerup', ...onArc(control, 0.9));

		expect(dragged).toBeGreaterThan(0);
		expect([knob.value, reasons, log.filter((type) => type === 'change')]).toEqual([
			dragged,
			['release'],
			['change'],
		]);
		expect(control.hasAttribute('data-dragging')).toBe(false);
	});
});

describe('rui-knob readout and keys', () => {
	it('writes no binary noise for a step it keeps', async () => {
		const { knob, control } = await mount({ snap: 'input', step: 0.1, max: 1, value: 0.2 });

		key(control, 'ArrowUp');
		await knob.updateComplete;

		expect(control.getAttribute('aria-valuetext')).toBe('0.3');
	});

	it('writes the digits of the step for a kept value on a step, also at zero', async () => {
		const { knob, control } = await mount({ snap: 'input', min: -0.3, max: 0.3, step: 0.1, value: -0.1 });

		key(control, 'ArrowUp');
		await knob.updateComplete;

		expect(control.getAttribute('aria-valuetext')).toMatch(/^-?0\.0$/);
	});

	it('shows a value outside the bounds clamped, and leaves it until it is moved', async () => {
		const { knob, control, log } = await mount({ value: 50 });

		knob.value = 150;
		await knob.updateComplete;
		key(control, 'ArrowUp');
		pointer(control, 'focusout', 0, 0);
		await knob.updateComplete;

		expect([knob.value, control.getAttribute('aria-valuenow'), log]).toEqual([150, '100', []]);
		key(control, 'ArrowDown');
		expect([knob.value, log]).toEqual([99, ['input', 'change']]);
	});

	it('goes finer on a scale with Shift and an arrow', async () => {
		const { knob, control } = await mount({ drag: 'relative', scale: 'log', min: 20, max: 20_000, value: 1000 });

		control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true }));

		expect(knob.value).toBeGreaterThan(1000);
		expect(knob.value).toBeLessThan(1010);
	});

	it('gives its parts a class of their own', async () => {
		const { knob, control } = await mount({
			children: [<RuiKnobControl class="a" />, <RuiKnobLabel class="b" />, <RuiKnobValue class="c" />],
		});

		expect(control.classList.contains('a')).toBe(true);
		expect(knob.querySelector('.rui-knob__label.b')).not.toBeNull();
		expect(knob.querySelector('.rui-knob__value.c')).not.toBeNull();
	});

	it('goes a step with scale="linear", as without a scale', async () => {
		const { knob, control } = await mount({ scale: 'linear', max: 1000, value: 0 });

		key(control, 'ArrowUp');

		expect(knob.value).toBe(1);
	});

	it('finds parts inside elements', async () => {
		const { knob, control } = await mount({
			value: 20,
			children: (
				<div class="wrapper">
					<RuiKnobControl />
					<span>
						<RuiKnobValue />
					</span>
				</div>
			),
		});

		expect(knob.textContent).not.toContain('[object Object]');
		key(control, 'ArrowUp');
		await knob.updateComplete;
		expect(knob.querySelector('.wrapper [data-ref="value"]')!.textContent).toBe('21');
		expect(knob.querySelector('.wrapper [data-ref="control"]')).toBe(control);
	});
});
