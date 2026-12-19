import { createRoot } from '@ecopages/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RuiNumberField } from './number-field';
import { RuiNumberFieldDecrementButton, RuiNumberFieldGroup, RuiNumberFieldIncrementButton } from './number-field';
import { RuiNumberFieldInput, RuiNumberFieldSteppers } from './number-field';
import { RuiNumberField as RuiNumberFieldElement } from './number-field.script';
import { readControlValidity } from '@/lib/form/control-protocol';

function tick(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-number-field');
	await Promise.resolve();
	await tick();
}

/** A primary-button mouse event at the centre of `target`, where a real press on it lands. */
function pointerAt(target: Element, type: string, pointer: PointerEventInit = {}): PointerEvent {
	const rect = target.getBoundingClientRect();
	return new PointerEvent(type, {
		bubbles: true,
		pointerId: 1,
		button: 0,
		pointerType: 'mouse',
		clientX: rect.left + rect.width / 2,
		clientY: rect.top + rect.height / 2,
		...pointer,
	});
}

afterEach(() => {
	vi.useRealTimers();
	document.body.innerHTML = '';
});

async function mountHtml(html: string) {
	document.body.innerHTML = html;
	await settled();
	const host = document.querySelector('rui-number-field') as RuiNumberFieldElement;
	const input = host.querySelector<HTMLInputElement>('[data-number-field-input]') as HTMLInputElement;
	return { host, input };
}

describe('RuiNumberField on a native number input', () => {
	it('binds its props to the native input in the browser', async () => {
		const { input } = await mountHtml(`
			<rui-number-field name="qty" min-value="1" max-value="9" step="2" disabled read-only>
				<input data-number-field-input type="number" value="4" />
			</rui-number-field>
		`);

		expect(input.type).toBe('number');
		expect(input.name).toBe('qty');
		expect(input.value).toBe('4');
		expect(input.min).toBe('1');
		expect(input.max).toBe('9');
		expect(input.step).toBe('2');
		expect(input.disabled).toBe(true);
		expect(input.readOnly).toBe(true);
	});

	it('renders the default view with the props on its input', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(<RuiNumberField name="qty" value={4} minValue={1} maxValue={9} step={2} />);
		await settled();

		const input = container.querySelector<HTMLInputElement>('[data-number-field-input]') as HTMLInputElement;
		expect([input.type, input.name, input.value, input.min, input.max, input.step]).toEqual([
			'number',
			'qty',
			'4',
			'1',
			'9',
			'2',
		]);
	});

	it('leaves min and max off an input that has no bounds', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(<RuiNumberField name="qty" value={4} />);
		await settled();

		const input = container.querySelector<HTMLInputElement>('[data-number-field-input]') as HTMLInputElement;
		expect(input.hasAttribute('min')).toBe(false);
		expect(input.hasAttribute('max')).toBe(false);
	});

	it('reads the number its input holds, with no event in between', async () => {
		const { host, input } = await mountHtml(`
			<rui-number-field name="qty"><input data-number-field-input type="number" value="3" /></rui-number-field>
		`);

		expect(host.value).toBe(3);
		input.value = '7.5';
		expect(host.value).toBe(7.5);
		input.value = '';
		expect(host.value).toBeUndefined();
	});

	it('writes a value straight into its input', async () => {
		const { host, input } = await mountHtml(`
			<rui-number-field name="qty"><input data-number-field-input type="number" value="3" /></rui-number-field>
		`);

		host.value = 5;
		expect(input.value).toBe('5');
		host.value = undefined;
		expect(input.value).toBe('');
	});

	it('reads the reset value as soon as a native reset completes', async () => {
		const { host, input } = await mountHtml(`
			<form><rui-number-field name="qty"><input data-number-field-input type="number" value="3" /></rui-number-field></form>
		`);
		input.value = '9';
		input.dispatchEvent(new Event('input', { bubbles: true }));

		(input.form as HTMLFormElement).reset();

		expect(host.value).toBe(3);
	});

	it('reports the validity of its number input, not of another input in its markup', async () => {
		const { host } = await mountHtml(`
			<rui-number-field name="n" min-value="5">
				<input type="hidden" name="other" />
				<input data-number-field-input type="number" value="1" />
			</rui-number-field>
		`);

		expect(readControlValidity(host)).toMatchObject({ type: 'rangeUnderflow' });
	});

	it('adopts a number typed into server markup before the script loaded', async () => {
		document.body.innerHTML = `
			<rui-number-field-late name="qty"><input data-number-field-input type="number" value="3" /></rui-number-field-late>
		`;
		const input = document.querySelector<HTMLInputElement>('[data-number-field-input]') as HTMLInputElement;
		input.value = '7';
		customElements.define('rui-number-field-late', class extends RuiNumberFieldElement {});
		await settled();

		const host = document.querySelector('rui-number-field-late') as RuiNumberFieldElement;
		expect(host.value).toBe(7);
		expect(input.value).toBe('7');
	});

	it('takes an input the visitor cleared before the script loaded', async () => {
		document.body.innerHTML = `
			<rui-number-field-cleared name="qty"><input data-number-field-input type="number" value="3" /></rui-number-field-cleared>
		`;
		const input = document.querySelector<HTMLInputElement>('[data-number-field-input]') as HTMLInputElement;
		input.value = '';
		customElements.define('rui-number-field-cleared', class extends RuiNumberFieldElement {});
		await settled();

		const host = document.querySelector('rui-number-field-cleared') as RuiNumberFieldElement;
		expect(host.value).toBeUndefined();
		expect(input.value).toBe('');
	});

	it('leaves the value attribute as the default, so typing does not move the step base or the reset value', async () => {
		const { input } = await mountHtml(`
			<form><rui-number-field name="n" step="2"><input data-number-field-input type="number" value="2" /></rui-number-field></form>
		`);

		input.value = '3';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		expect(input.getAttribute('value')).toBe('2');
		expect(input.validity.stepMismatch).toBe(true);

		(input.form as HTMLFormElement).reset();
		expect(input.value).toBe('2');
	});

	it('submits the number with its form through the input', async () => {
		await mountHtml(`
			<form><rui-number-field name="qty"><input data-number-field-input type="number" value="3" /></rui-number-field></form>
		`);
		const form = document.querySelector('form') as HTMLFormElement;

		expect(new FormData(form).get('qty')).toBe('3');
	});

	it('leaves validation to the browser: step grid, bounds and a bad entry', async () => {
		const { input } = await mountHtml(`
			<rui-number-field name="n" min-value="0" max-value="10" step="3"><input data-number-field-input type="number" value="9" /></rui-number-field>
		`);

		expect(input.validity.valid).toBe(true);
		input.value = '10';
		expect(input.validity.stepMismatch).toBe(true);
		input.value = '12';
		expect(input.validity.rangeOverflow).toBe(true);
	});

	it('labels the input with the label prop', async () => {
		const { input } = await mountHtml(`
			<rui-number-field name="qty" label="Quantity"><input data-number-field-input type="number" /></rui-number-field>
		`);

		expect(input.getAttribute('aria-label')).toBe('Quantity');
		expect(input.id).not.toBe('');
	});
});

describe('RuiNumberField steppers', () => {
	const markup = (value = '3', attributes = '') => `
		<rui-number-field name="n" min-value="0" max-value="10" step="1" ${attributes}>
			<input data-number-field-input type="number" value="${value}" />
			<button type="button" data-number-field-action="decrement"></button>
			<button type="button" data-number-field-action="increment"></button>
		</rui-number-field>
	`;

	it('step the input and report the change as the input does', async () => {
		const { host, input } = await mountHtml(markup());
		const events: string[] = [];
		host.addEventListener('input', () => events.push('input'));
		host.addEventListener('change', () => events.push('change'));

		(host.querySelector('[data-number-field-action="increment"]') as HTMLButtonElement).click();
		expect(input.value).toBe('4');
		expect(host.value).toBe(4);
		expect(events).toEqual(['input', 'change']);

		(host.querySelector('[data-number-field-action="decrement"]') as HTMLButtonElement).click();
		expect(input.value).toBe('3');
	});

	it('stop at the bound and report nothing when the value does not move', async () => {
		const { host, input } = await mountHtml(markup('10'));
		const events: string[] = [];
		host.addEventListener('change', () => events.push('change'));

		(host.querySelector('[data-number-field-action="increment"]') as HTMLButtonElement).click();

		expect(input.value).toBe('10');
		expect(events).toEqual([]);
	});

	it('repeat while held: increment held for the delay plus three intervals adds four steps, one input each and one change', async () => {
		const { host, input } = await mountHtml(markup('0'));
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const inputs: number[] = [];
		const changes: number[] = [];
		host.addEventListener('input', () => inputs.push(host.value!));
		host.addEventListener('change', () => changes.push(host.value!));
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
		const press = (type: string) => increment.dispatchEvent(pointerAt(increment, type));

		press('pointerdown');
		vi.advanceTimersByTime(500 + 3 * 50);
		press('pointerup');
		increment.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		vi.advanceTimersByTime(1000);

		expect(input.value).toBe('4');
		expect(inputs).toEqual([1, 2, 3, 4]);
		expect(changes).toEqual([4]);
	});

	it('report one change for each of two overlapping key presses', async () => {
		const { host } = await mountHtml(markup('0'));
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const changes: number[] = [];
		host.addEventListener('change', () => changes.push(host.value!));
		const key = (type: string, key: string) =>
			increment.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));

		key('keydown', 'Enter');
		key('keydown', ' ');
		key('keyup', 'Enter');
		key('keyup', ' ');

		expect(changes).toEqual([1, 2]);
	});

	it('report one change for a mouse press and one for a key press made while it is held', async () => {
		const { host } = await mountHtml(markup('0'));
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const changes: number[] = [];
		host.addEventListener('change', () => changes.push(host.value!));
		const key = (type: string) =>
			increment.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

		increment.dispatchEvent(pointerAt(increment, 'pointerdown'));
		key('keydown');
		key('keyup');
		increment.dispatchEvent(pointerAt(increment, 'pointerup'));

		expect(changes).toEqual([1, 2]);
	});

	it('send the change of a held stepper before a key press on the other one, which stops the hold', async () => {
		const { host, input } = await mountHtml(markup('4'));
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const decrement = host.querySelector<HTMLButtonElement>('[data-number-field-action="decrement"]')!;
		const changes: number[] = [];
		host.addEventListener('change', () => changes.push(host.value!));
		const key = (type: string) =>
			decrement.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

		increment.dispatchEvent(pointerAt(increment, 'pointerdown'));
		decrement.focus();
		key('keydown');
		key('keyup');
		expect(changes).toEqual([5, 4]);

		await new Promise((resolve) => setTimeout(resolve, 700));
		increment.dispatchEvent(pointerAt(increment, 'pointerup'));
		expect(input.value).toBe('4');
		expect(changes).toEqual([5, 4]);
	});

	it('send the change of a stepper held with a key before a press on the other one', async () => {
		const { host } = await mountHtml(markup('4'));
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const decrement = host.querySelector<HTMLButtonElement>('[data-number-field-action="decrement"]')!;
		const changes: number[] = [];
		host.addEventListener('change', () => changes.push(host.value!));
		const key = (type: string) =>
			increment.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));

		key('keydown');
		decrement.dispatchEvent(pointerAt(decrement, 'pointerdown'));
		decrement.dispatchEvent(pointerAt(decrement, 'pointerup'));
		key('keyup');

		expect(changes).toEqual([5, 4]);
	});

	it.each(['a key press', 'a second finger'])(
		'drop a touch that has not stepped yet when %s starts on the other one',
		async (press) => {
			const { host, input } = await mountHtml(markup('4'));
			const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
			const decrement = host.querySelector<HTMLButtonElement>('[data-number-field-action="decrement"]')!;
			const changes: number[] = [];
			host.addEventListener('change', () => changes.push(host.value!));
			const first = { pointerType: 'touch', pointerId: 1 };
			const second = { pointerType: 'touch', pointerId: 2 };

			increment.dispatchEvent(pointerAt(increment, 'pointerdown', first));
			if (press === 'a key press') {
				for (const type of ['keydown', 'keyup']) {
					decrement.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));
				}
			} else {
				decrement.dispatchEvent(pointerAt(decrement, 'pointerdown', second));
			}
			increment.dispatchEvent(pointerAt(increment, 'pointerup', first));
			decrement.dispatchEvent(pointerAt(decrement, 'pointerup', second));

			expect(input.value).toBe('3');
			expect(changes).toEqual([3]);
		},
	);

	it('let no click through after a hold that a press on the other one ended', async () => {
		const { host } = await mountHtml(markup('4'));
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const decrement = host.querySelector<HTMLButtonElement>('[data-number-field-action="decrement"]')!;
		const clicked = vi.fn();
		document.body.addEventListener('click', clicked);

		increment.dispatchEvent(pointerAt(increment, 'pointerdown'));
		await new Promise((resolve) => setTimeout(resolve, 700));
		for (const type of ['keydown', 'keyup']) {
			decrement.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true }));
		}
		increment.dispatchEvent(pointerAt(increment, 'pointerup'));
		increment.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		document.body.removeEventListener('click', clicked);

		expect(clicked).not.toHaveBeenCalled();
	});

	it('stop repeating at the bound', async () => {
		const { host, input } = await mountHtml(markup('8'));
		const increment = host.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')!;
		const stepUp = vi.spyOn(input, 'stepUp');
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });

		increment.dispatchEvent(pointerAt(increment, 'pointerdown'));
		vi.advanceTimersByTime(2000);
		increment.dispatchEvent(pointerAt(increment, 'pointerup'));

		expect(input.value).toBe('10');
		expect(stepUp).toHaveBeenCalledTimes(3);
	});

	it('step from every button of an action', async () => {
		const { host, input } = await mountHtml(`
			<rui-number-field name="n" min-value="0" max-value="10">
				<input data-number-field-input type="number" value="3" />
				<button type="button" data-number-field-action="increment"></button>
				<button type="button" data-number-field-action="increment"><span>+</span></button>
			</rui-number-field>
		`);
		const second = host.querySelectorAll('[data-number-field-action="increment"]')[1]!;

		(second as HTMLButtonElement).click();
		second.querySelector('span')!.dispatchEvent(pointerAt(second, 'pointerdown'));
		second.dispatchEvent(pointerAt(second, 'pointerup'));

		expect(input.value).toBe('5');
	});

	it('are disabled with a disabled field', async () => {
		const { host } = await mountHtml(markup('3', 'disabled'));

		expect(
			[...host.querySelectorAll<HTMLButtonElement>('[data-number-field-action]')].map((b) => b.disabled),
		).toEqual([true, true]);
	});

	it('are disabled when the field is read-only and carry their own accessible names', async () => {
		const { host } = await mountHtml(markup('3', 'read-only increment-aria-label="More"'));
		const [decrement, increment] = [...host.querySelectorAll<HTMLButtonElement>('[data-number-field-action]')];

		expect(decrement.disabled).toBe(true);
		expect(increment.disabled).toBe(true);
		expect(increment.getAttribute('aria-label')).toBe('More');
		expect(decrement.getAttribute('aria-label')).toBe('Decrement');
	});

	it('mount in the default view composition', async () => {
		const container = document.createElement('div');
		document.body.append(container);
		createRoot(container).render(
			<RuiNumberField name="qty">
				<RuiNumberFieldGroup>
					<RuiNumberFieldInput value={3} />
					<RuiNumberFieldSteppers>
						<RuiNumberFieldDecrementButton />
						<RuiNumberFieldIncrementButton />
					</RuiNumberFieldSteppers>
				</RuiNumberFieldGroup>
			</RuiNumberField>,
		);
		await settled();

		container.querySelector<HTMLButtonElement>('[data-number-field-action="increment"]')?.click();
		expect(container.querySelector<HTMLInputElement>('[data-number-field-input]')?.value).toBe('4');
	});
});
