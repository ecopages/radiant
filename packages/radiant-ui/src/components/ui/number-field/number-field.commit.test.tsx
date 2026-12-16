import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot } from '@ecopages/jsx';
import '../../../styles/styles.css';
import '../../../styles/themes/default.css';
import {
	RuiNumberField,
	RuiNumberFieldDecrementButton,
	RuiNumberFieldGroup,
	RuiNumberFieldIncrementButton,
	RuiNumberFieldInput,
	RuiNumberFieldSteppers,
} from './number-field';
import type { RuiNumberField as RuiNumberFieldElement } from './number-field.script';
import './number-field.script';

type Mounted = { host: RuiNumberFieldElement; input: HTMLInputElement; container: HTMLElement };

async function mount(props: { minValue?: number; maxValue?: number; step?: number; value?: number }): Promise<Mounted> {
	const container = document.createElement('div');
	container.style.width = '16rem';
	document.body.append(container);
	const { value = 120, ...hostProps } = props;
	createRoot(container).render(
		<RuiNumberField name="bpm" {...hostProps}>
			<RuiNumberFieldGroup>
				<RuiNumberFieldInput value={value} />
				<RuiNumberFieldSteppers>
					<RuiNumberFieldDecrementButton />
					<RuiNumberFieldIncrementButton />
				</RuiNumberFieldSteppers>
			</RuiNumberFieldGroup>
		</RuiNumberField>,
	);
	await customElements.whenDefined('rui-number-field');
	const host = container.querySelector('rui-number-field') as RuiNumberFieldElement;
	await (host as unknown as { updateComplete: Promise<void> }).updateComplete;
	const input = host.querySelector<HTMLInputElement>('[data-number-field-input]') as HTMLInputElement;
	return { host, input, container };
}

/** What a listener on the host reads at each `change`: the input's text and the host's number. */
function recordChanges(host: RuiNumberFieldElement, input: HTMLInputElement) {
	const seen: { onHost: [string, number | undefined][]; onInput: string[] } = { onHost: [], onInput: [] };
	host.addEventListener('change', () => seen.onHost.push([input.value, host.value]));
	input.addEventListener('change', () => seen.onInput.push(input.value));
	return seen;
}

afterEach(() => {
	vi.useRealTimers();
	document.body.replaceChildren();
});

describe('RuiNumberField commits a typed number', () => {
	it('clamps a number above the maximum to the maximum, on Enter', async () => {
		const { host, input } = await mount({ minValue: 20, maxValue: 240 });
		const seen = recordChanges(host, input);

		await userEvent.fill(input, '999');
		await userEvent.keyboard('{Enter}');

		expect(input.value).toBe('240');
		expect(host.value).toBe(240);
		expect(seen.onInput).toEqual(['240']);
		expect(seen.onHost).toEqual([['240', 240]]);
		expect(input.validity.valid).toBe(true);
	});

	it('clamps a number below the minimum to the minimum, on blur', async () => {
		const { host, input } = await mount({ minValue: 20, maxValue: 240 });
		const seen = recordChanges(host, input);

		await userEvent.fill(input, '3');
		await userEvent.tab();

		expect(input.value).toBe('20');
		expect(host.value).toBe(20);
		expect(seen.onHost).toEqual([['20', 20]]);
	});

	it('clamps against the one bound that is set', async () => {
		const { host, input } = await mount({ maxValue: 10, value: 5 });

		await userEvent.fill(input, '-400');
		await userEvent.keyboard('{Enter}');
		expect(host.value).toBe(-400);

		await userEvent.fill(input, '11');
		await userEvent.keyboard('{Enter}');
		expect(host.value).toBe(10);
	});

	it('leaves a number inside the bounds as typed', async () => {
		const { host, input } = await mount({ minValue: 20, maxValue: 240 });

		await userEvent.fill(input, '150');
		await userEvent.keyboard('{Enter}');

		expect(host.value).toBe(150);
	});

	it('does not clamp while the visitor is still typing', async () => {
		const { host, input } = await mount({ minValue: 20, maxValue: 240 });
		const inputs: string[] = [];
		host.addEventListener('input', () => inputs.push(input.value));

		await userEvent.fill(input, '999');

		expect(inputs.at(-1)).toBe('999');
		expect(input.value).toBe('999');
	});

	it('sends one change for a clamped number, not a second when the field loses focus', async () => {
		const { host, input } = await mount({ minValue: 20, maxValue: 240 });
		const seen = recordChanges(host, input);

		await userEvent.fill(input, '999');
		await userEvent.keyboard('{Enter}');
		await userEvent.tab();

		expect(seen.onHost).toEqual([['240', 240]]);
	});

	it('clamps before a capture listener below the field and a bubble listener above it', async () => {
		const { host, input, container } = await mount({ minValue: 20, maxValue: 240 });
		const reads: string[] = [];
		host.addEventListener('change', () => reads.push(`host-capture:${input.value}`), { capture: true });
		container.addEventListener('change', () => reads.push(`ancestor-bubble:${input.value}`));
		input.addEventListener('change', () => reads.push(`input:${input.value}`), { capture: true });

		await userEvent.fill(input, '999');
		await userEvent.keyboard('{Enter}');

		expect(reads).toContain('input:240');
		expect(reads).toContain('ancestor-bubble:240');
	});

	it('treats a bound that is not a number as no bound, and keeps the typed number', async () => {
		const { host, input } = await mount({ minValue: Number.NaN, maxValue: 240 });

		await userEvent.fill(input, '-50');
		await userEvent.keyboard('{Enter}');
		expect(host.value).toBe(-50);

		await userEvent.fill(input, '999');
		await userEvent.keyboard('{Enter}');
		expect(host.value).toBe(240);
	});

	it('keeps a number that is off the step grid, for the browser to report', async () => {
		const { host, input } = await mount({ minValue: 0, maxValue: 10, step: 3, value: 9 });

		await userEvent.fill(input, '7');
		await userEvent.keyboard('{Enter}');

		expect(host.value).toBe(7);
		expect(input.validity.stepMismatch).toBe(true);
	});

	it('clamps a number that is off the step grid and past a bound to the bound, without snapping it', async () => {
		const { host, input } = await mount({ minValue: 0, maxValue: 10, step: 3, value: 9 });

		await userEvent.fill(input, '14');
		await userEvent.keyboard('{Enter}');

		expect(host.value).toBe(10);
		expect(input.validity.stepMismatch).toBe(true);
	});

	it('leaves an empty input empty', async () => {
		const { host, input } = await mount({ minValue: 20, maxValue: 240 });

		await userEvent.fill(input, '');
		await userEvent.keyboard('{Enter}');

		expect(host.value).toBeUndefined();
		expect(input.value).toBe('');
	});

	it('leaves text that is not a number as the browser holds it, an empty value', async () => {
		const { host, input } = await mount({ minValue: 20, maxValue: 240 });

		input.focus();
		await userEvent.keyboard('{Control>}a{/Control}e');
		await userEvent.keyboard('{Enter}');

		expect(host.value).toBeUndefined();
		expect(input.validity.badInput).toBe(true);
	});

	it('clamps nothing on a field with no bounds', async () => {
		const { host, input } = await mount({});

		await userEvent.fill(input, '123456');
		await userEvent.keyboard('{Enter}');

		expect(host.value).toBe(123456);
	});
});

describe('RuiNumberField stepper presses', () => {
	const pointerAt = (target: Element, type: string) => {
		const rect = target.getBoundingClientRect();
		return new PointerEvent(type, {
			bubbles: true,
			pointerId: 1,
			button: 0,
			pointerType: 'mouse',
			clientX: rect.left + rect.width / 2,
			clientY: rect.top + rect.height / 2,
		});
	};

	function count(host: HTMLElement) {
		const events = { input: 0, change: 0, values: [] as number[] };
		host.addEventListener('input', () => events.input++);
		host.addEventListener('change', () => {
			events.change++;
			events.values.push((host as RuiNumberFieldElement).value!);
		});
		return events;
	}

	it('sends one change on release for a held press, and an input for each step', async () => {
		const { host, input } = await mount({ minValue: 0, maxValue: 100, value: 0 });
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const events = count(host);
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });

		increment.dispatchEvent(pointerAt(increment, 'pointerdown'));
		vi.advanceTimersByTime(500 + 3 * 50);

		expect(input.value).toBe('4');
		expect(events.input).toBe(4);
		expect(events.change).toBe(0);

		document.dispatchEvent(pointerAt(increment, 'pointerup'));

		expect(events).toMatchObject({ input: 4, change: 1, values: [4] });
		vi.advanceTimersByTime(1000);
		expect(events.change).toBe(1);
	});

	it('sends one change for a quick press, with its input', async () => {
		const { host, input } = await mount({ minValue: 0, maxValue: 100, value: 5 });
		const decrement = host.querySelector<HTMLButtonElement>('[data-number-field-action="decrement"]')!;
		const events = count(host);

		decrement.dispatchEvent(pointerAt(decrement, 'pointerdown'));
		expect(events.change).toBe(0);
		document.dispatchEvent(pointerAt(decrement, 'pointerup'));

		expect(input.value).toBe('4');
		expect(events).toMatchObject({ input: 1, change: 1, values: [4] });
	});

	it('sends the change when a held press is canceled, since the value moved', async () => {
		const { host, input } = await mount({ minValue: 0, maxValue: 100, value: 0 });
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const events = count(host);
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });

		increment.dispatchEvent(pointerAt(increment, 'pointerdown'));
		vi.advanceTimersByTime(500 + 2 * 50);
		document.dispatchEvent(pointerAt(increment, 'pointercancel'));

		expect(input.value).toBe('3');
		expect(events).toMatchObject({ input: 3, change: 1, values: [3] });
	});

	it('sends one change for a held key on its release', async () => {
		const { host, input } = await mount({ minValue: 0, maxValue: 100, value: 0 });
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const events = count(host);
		const key = (type: string) =>
			increment.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

		key('keydown');
		key('keydown');
		key('keydown');
		expect(events).toMatchObject({ input: 3, change: 0 });
		key('keyup');

		expect(input.value).toBe('3');
		expect(events).toMatchObject({ input: 3, change: 1, values: [3] });
	});

	it('sends the change of a key press whose button loses focus before the key is released', async () => {
		const { host } = await mount({ minValue: 0, maxValue: 100, value: 0 });
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const events = count(host);

		increment.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		increment.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
		expect(events).toMatchObject({ input: 1, change: 1, values: [1] });

		increment.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }));
		expect(events.change).toBe(1);
	});

	it('sends one change for a held press that takes focus from the other stepper', async () => {
		const { host, input } = await mount({ minValue: 0, maxValue: 100, value: 50 });
		const [decrement, increment] = ['decrement', 'increment'].map((action) =>
			host.querySelector<HTMLButtonElement>(`[data-number-field-action="${action}"]`)!,
		);
		await userEvent.click(increment!);
		const events = count(host);

		await userEvent.click(decrement!, { delay: 700 });

		expect(events.input).toBeGreaterThan(1);
		expect(events).toMatchObject({ change: 1, values: [Number(input.value)] });
	});

	it('sends input and one change for a click from no pointer press', async () => {
		const { host } = await mount({ minValue: 0, maxValue: 100, value: 5 });
		const events = count(host);

		host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!.click();

		expect(events).toMatchObject({ input: 1, change: 1, values: [6] });
	});

	it('sends no change for a press at a bound that moves nothing', async () => {
		const { host } = await mount({ minValue: 0, maxValue: 100, value: 100 });
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const events = count(host);

		increment.dispatchEvent(pointerAt(increment, 'pointerdown'));
		document.dispatchEvent(pointerAt(increment, 'pointerup'));

		expect(events).toMatchObject({ input: 0, change: 0 });
	});
});

describe('RuiNumberField stepper layout', () => {
	const mountLayout = async (layout?: 'end' | 'sides') => {
		const container = document.createElement('div');
		container.style.width = '16rem';
		document.body.append(container);
		createRoot(container).render(
			<RuiNumberField name="bpm" stepperLayout={layout}>
				<RuiNumberFieldGroup>
					<RuiNumberFieldInput value={120} />
					<RuiNumberFieldSteppers>
						<RuiNumberFieldDecrementButton />
						<RuiNumberFieldIncrementButton />
					</RuiNumberFieldSteppers>
				</RuiNumberFieldGroup>
			</RuiNumberField>,
		);
		await customElements.whenDefined('rui-number-field');
		await (container.querySelector('rui-number-field') as unknown as { updateComplete: Promise<void> })
			.updateComplete;
		const rect = (selector: string) => container.querySelector(selector)!.getBoundingClientRect();
		return {
			host: container.querySelector('rui-number-field') as RuiNumberFieldElement,
			minus: rect('[data-number-field-action="decrement"]'),
			input: rect('[data-number-field-input]'),
			plus: rect('[data-number-field-action="increment"]'),
		};
	};

	it('puts both steppers after the input by default', async () => {
		const { host, minus, input, plus } = await mountLayout();

		expect(host.stepperLayout).toBe('end');
		expect(input.right).toBeLessThanOrEqual(minus.left + 0.5);
		expect(minus.right).toBeLessThanOrEqual(plus.left + 0.5);
	});

	it('puts the decrement before the input and the increment after it with `sides`', async () => {
		const { host, minus, input, plus } = await mountLayout('sides');

		expect(host.stepperLayout).toBe('sides');
		expect(minus.right).toBeLessThanOrEqual(input.left + 0.5);
		expect(input.right).toBeLessThanOrEqual(plus.left + 0.5);
		expect(Math.abs(minus.top - plus.top)).toBeLessThanOrEqual(0.5);
		expect(Math.abs(minus.top - input.top)).toBeLessThanOrEqual(1.5);
	});

	it('mirrors `sides` in a right-to-left layout', async () => {
		document.documentElement.dir = 'rtl';
		try {
			const { minus, input, plus } = await mountLayout('sides');

			expect(plus.right).toBeLessThanOrEqual(input.left + 0.5);
			expect(input.right).toBeLessThanOrEqual(minus.left + 0.5);
		} finally {
			document.documentElement.removeAttribute('dir');
		}
	});

	it.each(['end', 'sides'] as const)('lets a theme own the stepper border with `%s`', async (layout) => {
		const theme = document.createElement('style');
		theme.textContent =
			'@layer components { :root .rui-number-field__stepper { border: 3px solid rgb(1, 2, 3); } }';
		document.head.append(theme);
		try {
			const { host } = await mountLayout(layout);

			for (const button of host.querySelectorAll('[data-number-field-action]')) {
				const { borderWidth, borderColor } = getComputedStyle(button);
				expect([borderWidth, borderColor]).toEqual(['3px', 'rgb(1, 2, 3)']);
			}
		} finally {
			theme.remove();
		}
	});
});
