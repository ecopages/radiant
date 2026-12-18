import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it } from 'vitest';
import { RuiKnob } from './knob';
import type { RuiKnob as RuiKnobElement, RuiDragEndDetail, RuiDragStartDetail } from './knob.script';

const cleanups: Array<() => void> = [];

async function mountKnob() {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	root.render(<RuiKnob value={0} min={0} max={100} />);
	cleanups.push(() => {
		root.unmount();
		host.remove();
	});
	await customElements.whenDefined('rui-knob');
	await new Promise((resolve) => setTimeout(resolve, 0));
	const knob = host.querySelector('rui-knob') as RuiKnobElement;
	const control = knob.querySelector('[data-ref="control"]') as HTMLElement;
	const rect = control.getBoundingClientRect();
	const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
	return { knob, control, center, radius: rect.width / 2 };
}

const pointer = (target: EventTarget, type: string, x: number, y: number) =>
	target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y }));

describe('rui-knob pointer drag', () => {
	afterEach(() => {
		for (const cleanup of cleanups.splice(0)) cleanup();
	});

	it('follows the pointer while dragging, flags data-dragging and stops on release', async () => {
		const { knob, control, center, radius } = await mountKnob();
		const changes: number[] = [];
		knob.addEventListener('input', () => changes.push(knob.value));

		pointer(control, 'pointerdown', center.x - radius, center.y + radius);
		const afterPress = knob.value;
		expect(control.hasAttribute('data-dragging')).toBe(true);

		pointer(document, 'pointermove', center.x + radius, center.y + radius);
		expect(knob.value).not.toBe(afterPress);

		pointer(document, 'pointerup', center.x + radius, center.y + radius);
		const released = knob.value;
		expect(control.hasAttribute('data-dragging')).toBe(false);

		pointer(document, 'pointermove', center.x, center.y - radius);
		expect(knob.value).toBe(released);
		expect(changes.length).toBeGreaterThan(0);
		expect(changes.at(-1)).toBe(released);
	});

	it('follows a control that arrives after the host connected', async () => {
		const container = document.createElement('div');
		const root = createRoot(container);
		root.render(<RuiKnob value={0} min={0} max={100} />);
		await customElements.whenDefined('rui-knob');
		const knob = container.querySelector('rui-knob') as RuiKnobElement;
		const children = [...knob.childNodes];
		knob.replaceChildren();
		document.body.append(knob);
		knob.append(...children);
		await new Promise((resolve) => setTimeout(resolve, 0));
		cleanups.push(() => root.unmount());

		const control = knob.querySelector('[data-ref="control"]') as HTMLElement;
		const rect = control.getBoundingClientRect();
		const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
		pointer(control, 'pointerdown', center.x + rect.width / 2, center.y);

		expect(control.hasAttribute('data-dragging')).toBe(true);
		pointer(document, 'pointerup', center.x + rect.width / 2, center.y);
	});

	it.each(['replaced', 'removed and added back later'])(
		'drags a control that is %s after connect',
		async (change) => {
			const { knob, control, center, radius } = await mountKnob();
			const fresh = control.cloneNode(true) as HTMLElement;
			if (change === 'replaced') {
				control.replaceWith(fresh);
			} else {
				const marker = document.createComment('');
				control.replaceWith(marker);
				await new Promise((resolve) => setTimeout(resolve, 0));
				marker.replaceWith(fresh);
			}

			pointer(fresh, 'pointerdown', center.x + radius, center.y);
			pointer(document, 'pointerup', center.x + radius, center.y);

			expect(knob.value).toBeGreaterThan(0);
		},
	);

	it('ignores a press while disabled', async () => {
		const { knob, control, center, radius } = await mountKnob();
		knob.disabled = true;
		await knob.updateComplete;

		pointer(control, 'pointerdown', center.x + radius, center.y);

		expect(control.hasAttribute('data-dragging')).toBe(false);
		expect(knob.value).toBe(0);
	});
});

describe('rui-knob drag events', () => {
	afterEach(() => {
		for (const cleanup of cleanups.splice(0)) cleanup();
	});

	type Logged = { type: string; detail: unknown; value: number };

	function record(knob: RuiKnobElement): Logged[] {
		const log: Logged[] = [];
		for (const type of ['rui-drag-start', 'input', 'rui-drag-end', 'change']) {
			knob.addEventListener(type, (event) =>
				log.push({
					type,
					detail: event instanceof CustomEvent ? event.detail : undefined,
					value: knob.value,
				}),
			);
		}
		return log;
	}

	it('fires rui-drag-start before the first input of a press, with the value before the drag', async () => {
		const { knob, control, center, radius } = await mountKnob();
		const log = record(knob);

		pointer(control, 'pointerdown', center.x + radius, center.y);
		pointer(document, 'pointerup', center.x + radius, center.y);

		expect(log.map(({ type }) => type)).toEqual(['rui-drag-start', 'input', 'rui-drag-end', 'change']);
		expect(log[0].detail).toEqual({ pointerId: 1, value: 0 } satisfies RuiDragStartDetail<number>);
		expect(log[0].value).toBe(0);
		expect(log[1].value).toBeGreaterThan(0);
	});

	it('bubbles composed events from the host', async () => {
		const { knob, control, center, radius } = await mountKnob();
		const events: Event[] = [];
		document.addEventListener('rui-drag-start', (event) => events.push(event), { once: true });
		document.addEventListener('rui-drag-end', (event) => events.push(event), { once: true });

		pointer(control, 'pointerdown', center.x + radius, center.y);
		pointer(document, 'pointerup', center.x + radius, center.y);

		expect(events.map((event) => event.target)).toEqual([knob, knob]);
		expect(events.every((event) => event.bubbles && event.composed)).toBe(true);
	});

	it('fires rui-drag-end with release before change, once, with the value before and after', async () => {
		const { knob, control, center, radius } = await mountKnob();
		pointer(control, 'pointerdown', center.x - radius, center.y + radius);
		const log = record(knob);
		const dragged = knob.value;

		pointer(document, 'pointermove', center.x + radius, center.y + radius);
		pointer(document, 'pointerup', center.x + radius, center.y + radius);

		const types = log.map(({ type }) => type);
		expect(types.filter((type) => type === 'rui-drag-end')).toHaveLength(1);
		expect(types.at(-2)).toBe('rui-drag-end');
		expect(types.at(-1)).toBe('change');
		const end = log.find(({ type }) => type === 'rui-drag-end');
		expect(end?.detail).toEqual({
			pointerId: 1,
			reason: 'release',
			before: 0,
			value: knob.value,
		} satisfies RuiDragEndDetail<number>);
		expect(knob.value).not.toBe(dragged);
		pointer(document, 'pointerup', center.x, center.y);
		expect(log.filter(({ type }) => type === 'rui-drag-end')).toHaveLength(1);
	});

	it('fires rui-drag-end with cancel before the restoring input', async () => {
		const { knob, control, center, radius } = await mountKnob();
		pointer(control, 'pointerdown', center.x + radius, center.y);
		const dragged = knob.value;
		expect(dragged).toBeGreaterThan(0);
		const log = record(knob);

		pointer(document, 'pointercancel', center.x + radius, center.y);

		expect(log.map(({ type }) => type)).toEqual(['rui-drag-end', 'input']);
		expect(log[0].detail).toEqual({ pointerId: 1, reason: 'cancel', before: 0, value: dragged });
		expect(log[0].value).toBe(dragged);
		expect(log[1].value).toBe(0);
	});

	it('fires rui-drag-end for a drag that never moved the value', async () => {
		const { knob, control, center, radius } = await mountKnob();
		knob.step = 100;
		await knob.updateComplete;
		const log = record(knob);

		pointer(control, 'pointerdown', center.x - radius, center.y + radius);
		pointer(document, 'pointerup', center.x - radius, center.y + radius);

		expect(log.map(({ type }) => type)).toEqual(['rui-drag-start', 'rui-drag-end']);
		expect(log[1].detail).toEqual({ pointerId: 1, reason: 'release', before: 0, value: 0 });
	});

	it('fires rui-drag-end with destroy and nothing after it when the host disconnects mid-drag', async () => {
		const { knob, control, center, radius } = await mountKnob();
		pointer(control, 'pointerdown', center.x + radius, center.y);
		const log = record(knob);

		knob.remove();

		expect(log.map(({ type }) => type)).toEqual(['rui-drag-end']);
		expect(log[0].detail).toMatchObject({ reason: 'destroy', before: 0 });
		expect(control.hasAttribute('data-dragging')).toBe(false);
	});

	it('skips the press jump when a rui-drag-start listener moves the knob', async () => {
		const { knob, control, center, radius } = await mountKnob();
		const log = record(knob);
		knob.addEventListener('rui-drag-start', () => knob.parentElement!.append(knob), { once: true });

		pointer(control, 'pointerdown', center.x + radius, center.y);

		expect(log.map(({ type }) => type)).toEqual(['rui-drag-start', 'rui-drag-end']);
		expect(knob.value).toBe(0);
	});

	it.each([
		['disabled', { disabled: true }],
		['read-only', { readOnly: true }],
	])('fires neither drag event for a %s press', async (_name, props) => {
		const { knob, control, center, radius } = await mountKnob();
		Object.assign(knob, props);
		await knob.updateComplete;
		const log = record(knob);

		pointer(control, 'pointerdown', center.x + radius, center.y);
		pointer(document, 'pointerup', center.x + radius, center.y);

		expect(log).toEqual([]);
		expect(knob.value).toBe(0);
	});

	it('dispatches input as a native InputEvent and change as a plain Event, for a key and a drag', async () => {
		const { knob, control, center, radius } = await mountKnob();
		const events: Event[] = [];
		knob.addEventListener('input', (event) => events.push(event));
		knob.addEventListener('change', (event) => events.push(event));

		pointer(control, 'pointerdown', center.x + radius, center.y);
		pointer(document, 'pointerup', center.x + radius, center.y);
		control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));

		expect(events.map((event) => event.type)).toEqual(['input', 'change', 'input', 'change']);
		expect(events.filter((event) => event.type === 'input').every((event) => event instanceof InputEvent)).toBe(
			true,
		);
		expect(events.some((event) => event instanceof CustomEvent)).toBe(false);
	});
});
