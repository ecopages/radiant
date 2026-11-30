import { afterEach, describe, expect, test } from 'vitest';
import { customElement } from '../../src/decorators/custom-element';
import { onUpdated } from '../../src/decorators/on-updated';
import { prop } from '../../src/decorators/prop';
import { FormAssociatedElement, type FormValue } from '../../src/form-associated-element';

@customElement('fae-tone')
class ToneControl extends FormAssociatedElement {
	@prop({ type: String, reflect: true, defaultValue: 'blue' }) value: string;

	paintedDisabled = false;

	@onUpdated(['disabled', 'effectiveDisabled'])
	protected paintDisabled(): void {
		this.paintedDisabled = this.effectiveDisabled;
	}

	protected override formValue(): FormValue {
		return this.value;
	}

	protected override restoreFormState(state: FormValue): void {
		this.value = typeof state === 'string' ? state : '';
	}

	/** A second consumer of the base's internals: native constraint validation. */
	require(message: string): void {
		this.internals?.setValidity(this.value ? {} : { valueMissing: true }, message);
	}
}

@customElement('fae-range')
class RangeControl extends FormAssociatedElement {
	@prop({ type: Number, defaultValue: 25 }) low: number;
	@prop({ type: Number, defaultValue: 75 }) high: number;

	protected override formValue(): FormValue {
		if (!this.name) return null;
		const data = new FormData();
		data.append(this.name, String(this.low));
		data.append(`${this.name}-max`, String(this.high));
		return data;
	}

	protected override formState(): FormValue {
		return `${this.low},${this.high}`;
	}

	protected override restoreFormState(state: FormValue): void {
		const [low, high] = String(state).split(',').map(Number);
		this.low = low;
		this.high = high;
	}
}

@customElement('fae-checked-tone')
class CheckedToneControl extends ToneControl {
	protected override updated(changed: ReadonlySet<string>): void {
		super.updated(changed);
		this.require('Pick a tone');
	}
}

async function mount(html: string): Promise<HTMLFormElement> {
	const form = document.createElement('form');
	form.innerHTML = html;
	document.body.append(form);
	await Promise.resolve();
	for (const host of form.querySelectorAll<FormAssociatedElement>('fae-tone, fae-range, fae-checked-tone')) {
		await host.updateComplete;
	}
	return form;
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('FormAssociatedElement in Chromium', () => {
	test('is form-associated through an inherited static getter', () => {
		expect(Reflect.get(ToneControl, 'formAssociated')).toBe(true);
		expect(document.createElement('fae-tone')).toBeInstanceOf(FormAssociatedElement);
	});

	test('submits a named host once and skips an unnamed one', async () => {
		const form = await mount('<fae-tone name="tone"></fae-tone><fae-tone></fae-tone>');

		expect(new FormData(form).getAll('tone')).toEqual(['blue']);
		expect([...new FormData(form).keys()]).toEqual(['tone']);
	});

	test('reflects name and follows a later rename', async () => {
		const form = await mount('<fae-tone></fae-tone>');
		const host = form.querySelector('fae-tone') as ToneControl;

		host.name = 'color';
		expect(host.getAttribute('name')).toBe('color');
		host.setAttribute('name', 'shade');
		expect(host.name).toBe('shade');
		expect(new FormData(form).get('shade')).toBe('blue');
	});

	test('syncs the submission value after the update cycle', async () => {
		const form = await mount('<fae-tone name="tone"></fae-tone>');
		const host = form.querySelector('fae-tone') as ToneControl;

		host.value = 'green';
		await host.updateComplete;

		expect(new FormData(form).get('tone')).toBe('green');
	});

	test('submits several entries through FormData and restores them from its state', async () => {
		const form = await mount('<fae-range name="price"></fae-range>');
		const host = form.querySelector('fae-range') as RangeControl;

		host.low = 10;
		host.high = 90;
		await host.updateComplete;
		expect(new FormData(form).getAll('price')).toEqual(['10']);
		expect(new FormData(form).get('price-max')).toBe('90');

		form.reset();

		expect([host.low, host.high]).toEqual([25, 75]);
		expect(new FormData(form).get('price')).toBe('25');
		expect(new FormData(form).get('price-max')).toBe('75');
	});

	test('leaves FormData while an ancestor fieldset is disabled', async () => {
		const form = await mount('<fieldset><fae-tone name="tone"></fae-tone></fieldset>');
		const fieldset = form.querySelector('fieldset')!;
		const host = form.querySelector('fae-tone') as ToneControl;

		fieldset.disabled = true;
		await host.updateComplete;

		expect(new FormData(form).get('tone')).toBeNull();
		expect(host.effectiveDisabled).toBe(true);
		expect(host.paintedDisabled).toBe(true);
		expect(host.disabled).toBe(false);
		expect(host.hasAttribute('disabled')).toBe(false);

		fieldset.disabled = false;
		await host.updateComplete;

		expect(host.effectiveDisabled).toBe(false);
		expect(host.paintedDisabled).toBe(false);
		expect(new FormData(form).get('tone')).toBe('blue');
	});

	test('keeps its own disabled attribute effective inside an enabled fieldset', async () => {
		const form = await mount('<fieldset disabled><fae-tone name="tone" disabled></fae-tone></fieldset>');
		const fieldset = form.querySelector('fieldset')!;
		const host = form.querySelector('fae-tone') as ToneControl;

		fieldset.disabled = false;
		await host.updateComplete;

		expect(host.effectiveDisabled).toBe(true);
		expect(new FormData(form).get('tone')).toBeNull();

		host.disabled = false;
		await host.updateComplete;

		expect(host.effectiveDisabled).toBe(false);
		expect(new FormData(form).get('tone')).toBe('blue');
	});

	test('resets to the value it held after its first update cycle', async () => {
		const form = document.createElement('form');
		const host = document.createElement('fae-tone') as ToneControl;
		host.name = 'tone';
		host.setAttribute('value', 'teal');
		form.append(host);
		document.body.append(form);
		host.value = 'navy';
		await host.updateComplete;

		host.value = 'red';
		await host.updateComplete;
		form.reset();

		expect(host.value).toBe('navy');
		expect(new FormData(form).get('tone')).toBe('navy');
	});

	test('does not move the reset value for a later programmatic write, like input.value', async () => {
		const form = await mount('<fae-tone name="tone" value="teal"></fae-tone><input name="text" value="a">');
		const host = form.querySelector('fae-tone') as ToneControl;
		const input = form.querySelector('input')!;

		host.value = 'red';
		input.value = 'b';
		await host.updateComplete;
		form.reset();

		expect(host.value).toBe('teal');
		expect(input.value).toBe('a');
		expect(new FormData(form).get('tone')).toBe('teal');
	});

	test('an immediate reset does not replace the authored reset value before first sync', async () => {
		const form = document.createElement('form');
		form.innerHTML = '<fae-tone name="tone" value="teal"></fae-tone>';
		document.body.append(form);
		const host = form.querySelector('fae-tone') as ToneControl;

		form.reset();
		await host.updateComplete;
		host.value = 'red';
		await host.updateComplete;
		form.reset();

		expect(host.value).toBe('teal');
		expect(new FormData(form).get('tone')).toBe('teal');
	});

	test('exposes its single ElementInternals to subclasses for validity', async () => {
		const form = await mount('<fae-tone name="tone"></fae-tone>');
		const host = form.querySelector('fae-tone') as ToneControl;

		host.value = '';
		host.require('Pick a tone');

		expect(form.checkValidity()).toBe(false);
		expect(host.matches(':invalid')).toBe(true);

		host.value = 'blue';
		host.require('Pick a tone');

		expect(form.checkValidity()).toBe(true);
	});
});

describe('FormAssociatedElement validity', () => {
	test('exposes validity and validationMessage from its internals', async () => {
		const host = document.createElement('fae-tone') as ToneControl;
		document.body.append(host);
		await host.updateComplete;
		expect(host.validity?.valid).toBe(true);

		Reflect.get(host, 'internals').setValidity({ customError: true }, 'Pick a tone');

		expect(host.validity?.valid).toBe(false);
		expect(host.validationMessage).toBe('Pick a tone');
		host.remove();
	});

	test('restores its value from the state it saved when the browser restores or autofills it', async () => {
		const form = await mount('<fae-tone name="tone"></fae-tone>');
		const host = form.querySelector('fae-tone') as ToneControl;
		host.value = 'green';
		await host.updateComplete;

		host.formStateRestoreCallback('red', 'restore');
		expect(host.value).toBe('red');
		expect(new FormData(form).get('tone')).toBe('red');

		host.formStateRestoreCallback('teal', 'autocomplete');
		expect(host.value).toBe('teal');
		expect(new FormData(form).get('tone')).toBe('teal');
	});

	test('marks the host :state(restored) once the browser restores or autofills it, and clears it on reset', async () => {
		const form = await mount('<fae-tone name="tone"></fae-tone><fae-tone name="other"></fae-tone>');
		const [host, untouched] = Array.from(form.querySelectorAll<ToneControl>('fae-tone'));
		expect(host!.matches(':state(restored)')).toBe(false);

		host!.formStateRestoreCallback('red', 'restore');

		expect(host!.matches(':state(restored)')).toBe(true);
		expect(untouched!.matches(':state(restored)')).toBe(false);

		form.reset();

		expect(host!.matches(':state(restored)')).toBe(false);

		host!.formStateRestoreCallback('teal', 'autocomplete');
		expect(host!.matches(':state(restored)')).toBe(true);
	});

	test('does not mark the host restored when the browser saved no state', async () => {
		const form = await mount('<fae-tone name="tone"></fae-tone>');
		const host = form.querySelector('fae-tone') as ToneControl;

		host.formStateRestoreCallback(null, 'restore');

		expect(host.matches(':state(restored)')).toBe(false);
	});

	test('keeps the markup value as the reset value when the browser restores before the first update', async () => {
		const form = document.createElement('form');
		form.innerHTML = '<fae-tone name="tone" value="red"></fae-tone>';
		document.body.append(form);
		const host = form.querySelector('fae-tone') as ToneControl;

		host.formStateRestoreCallback('green', 'restore');
		await host.updateComplete;
		expect(host.value).toBe('green');

		form.reset();

		expect(host.value).toBe('red');
		expect(new FormData(form).get('tone')).toBe('red');
		form.remove();
	});

	test('keeps an attribute set after construction as the reset value when the browser restores before the first update', async () => {
		const form = document.createElement('form');
		document.body.append(form);
		const host = document.createElement('fae-tone') as ToneControl;
		host.setAttribute('name', 'tone');
		host.setAttribute('value', 'red');
		form.append(host);

		host.formStateRestoreCallback('green', 'restore');
		await host.updateComplete;
		expect(host.value).toBe('green');

		form.reset();

		expect(host.value).toBe('red');
		expect(new FormData(form).get('tone')).toBe('red');
		form.remove();
	});

	test('ignores a restore with no saved state', async () => {
		const form = await mount('<fae-tone name="tone"></fae-tone>');
		const host = form.querySelector('fae-tone') as ToneControl;
		host.value = 'green';
		await host.updateComplete;

		host.formStateRestoreCallback(null, 'restore');

		expect(host.value).toBe('green');
	});

	test('runs the host validity again for the restored value', async () => {
		const form = await mount('<fae-checked-tone name="tone" value=""></fae-checked-tone>');
		const host = form.querySelector('fae-checked-tone') as CheckedToneControl;
		await host.updateComplete;
		expect(host.validity?.valueMissing).toBe(true);

		host.formStateRestoreCallback('red', 'restore');
		await host.updateComplete;

		expect(host.value).toBe('red');
		expect(host.validity?.valid).toBe(true);
	});

	test('round-trips a subclass whose state differs from its submission value', async () => {
		const form = await mount('<fae-range name="price"></fae-range>');
		const host = form.querySelector('fae-range') as RangeControl;
		host.low = 10;
		host.high = 90;
		await host.updateComplete;
		const saved = `${host.low},${host.high}`;
		host.low = 40;
		host.high = 60;
		await host.updateComplete;

		host.formStateRestoreCallback(saved, 'restore');

		expect([host.low, host.high]).toEqual([10, 90]);
		expect(new FormData(form).get('price-max')).toBe('90');
	});
});
