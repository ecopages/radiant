import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onEvent, onUpdated, prop } from '@ecopages/radiant';
import { nonEmpty } from '@/lib/non-empty';
import { uniqueId } from '@/lib/unique-id';
import { syncFieldLabel } from '../shared/field-label';
import { isResetBy } from '../shared/form-owner';
import { announceControlConnect } from '@/lib/form/control-protocol';
import { createEventListenerController } from '../../../controllers/event-listener-controller';

export type RuiNumberFieldProps = {
	value?: number;
	minValue?: number;
	maxValue?: number;
	step?: number;
	disabled?: boolean;
	readOnly?: boolean;
	/** Accessible name when there is no visible `RuiLabel` associated with the input. */
	label?: string;
	name?: string;
	incrementAriaLabel?: string;
	decrementAriaLabel?: string;
};

function numberAttribute(value: number | undefined): string | undefined {
	return value !== undefined && Number.isFinite(value) ? String(value) : undefined;
}

/**
 * `<rui-number-field>` — a native `<input type="number">` with optional stepper buttons.
 *
 * The custom element is a behavior host: it does not render number-field markup.
 * Import the script and place light-DOM children that match the contract below,
 * or use `RuiNumberField` and its helpers, which stamp the same targets.
 *
 * The browser owns the number: entry, `min`, `max` and `step` validation, the step base, the spin buttons, the
 * keyboard and locale display, and the input submits itself with its form. The host binds its props to the input on
 * the server and in the browser, keeps `value` in step with what the visitor types, and names the input.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-number-field-input]` — native `<input type="number">`. Author its `value` attribute: it is the input's
 *   default and its step base when there is no `min`, as in HTML. Host sets `id`, `name`, `min`, `max`, `step`,
 *   `disabled` and `readonly`, and writes the live value as the input's `value` property.
 *
 * Optional:
 * - `[data-number-field-action="decrement"]` — stepper button. Host sets `disabled` and `aria-label`, and a click
 *   calls `stepDown()` on the input.
 * - `[data-number-field-action="increment"]` — stepper button. Host sets `disabled` and `aria-label`, and a click
 *   calls `stepUp()` on the input.
 * - `[data-number-field-group]` — presentation wrapper; not queried by the host.
 *
 * Author `disabled` and `readOnly` on the host, not on the input.
 *
 * Nested hosts: none.
 *
 * @element rui-number-field
 *
 * @attr {number} value - Current value. Reflects to markup. Default: `undefined`.
 * @attr {number} min-value - Lower bound and step base, as the input's `min`. Default: `-Infinity` (none).
 * @attr {number} max-value - Upper bound, as the input's `max`. Default: `Infinity` (none).
 * @attr {number} step - Step, as the input's `step`. Default: `1`.
 * @attr {boolean} disabled - Disables input and steppers. Default: `false`.
 * @attr {boolean} read-only - Blocks editing. Default: `false`.
 * @attr {string} label - Accessible name when there is no visible `RuiLabel`. Default: `''`.
 * @attr {string} name - Form field name on the input. Default: `''`.
 * @attr {string} increment-aria-label - Accessible name for the increment stepper. Default: `Increment`.
 * @attr {string} decrement-aria-label - Accessible name for the decrement stepper. Default: `Decrement`.
 *
 * @fires input - The input's own `input`, which bubbles through the host. A stepper click dispatches it on the input
 *   after it steps the value.
 * @fires change - The input's own `change`, which bubbles through the host, and a stepper click's.
 *
 * @remarks
 * Minimum tree: `[data-number-field-input]` with optional `[data-number-field-action]` buttons. BEM classes live on
 * the view; the host never queries them.
 */
@customElement('rui-number-field')
export class RuiNumberField extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiNumberFieldProps;

	@prop({ type: Number, reflect: true, defaultValue: undefined })
	value: number | undefined;

	@prop({ type: Number, attribute: 'min-value', defaultValue: Number.NEGATIVE_INFINITY })
	@bindTo({ selector: '[data-number-field-input]', attr: 'min', map: numberAttribute })
	minValue: number;

	@prop({ type: Number, attribute: 'max-value', defaultValue: Number.POSITIVE_INFINITY })
	@bindTo({ selector: '[data-number-field-input]', attr: 'max', map: numberAttribute })
	maxValue: number;

	@prop({ type: Number, defaultValue: 1 })
	@bindTo({ selector: '[data-number-field-input]', attr: 'step', map: numberAttribute })
	step: number;

	@prop({ type: Boolean, reflect: true, defaultValue: false })
	@bindTo({ selector: '[data-number-field-input]', prop: 'disabled' })
	disabled: boolean;

	@prop({ type: Boolean, attribute: 'read-only', reflect: true, defaultValue: false })
	@bindTo({ selector: '[data-number-field-input]', bool: 'readonly' })
	readOnly: boolean;

	@prop({ type: String, defaultValue: '' }) label: string;

	@prop({ type: String, defaultValue: '' })
	@bindTo({ selector: '[data-number-field-input]', attr: 'name', map: nonEmpty })
	name: string;

	@prop({ type: String, attribute: 'increment-aria-label', defaultValue: '' }) incrementAriaLabel: string;
	@prop({ type: String, attribute: 'decrement-aria-label', defaultValue: '' }) decrementAriaLabel: string;

	private readonly uid = uniqueId('rui-number-field');

	/** Takes the number the visitor typed or stepped to before any bubble listener, on the host included, runs. */
	constructor() {
		super();
		createEventListenerController(this, {
			getTarget: () => this,
			type: 'input',
			options: { capture: true },
			listener: (event) => {
				if (event.target === this.getInput()) {
					this.followInput();
				}
			},
		});
	}

	private get inputId(): string {
		return `${this.uid}-input`;
	}

	private getInput(): HTMLInputElement | null {
		return this.querySelector<HTMLInputElement>('[data-number-field-input]');
	}

	private syncLabel(): void {
		const input = this.getInput();
		if (input && !input.id) {
			input.id = this.inputId;
		}
		syncFieldLabel(this, input, {
			controlId: this.inputId,
			label: this.label,
			labelId: `${this.uid}-label`,
		});
	}

	/**
	 * Takes what the input holds when the host connects, which is the visitor's when they typed or cleared it before
	 * the script loaded. An input with neither a `value` attribute nor a value takes the host's `value` instead.
	 */
	private takeInputValue(): void {
		const input = this.getInput();
		if (input && (input.hasAttribute('value') || input.value !== '')) {
			this.followInput();
		}
	}

	/** Takes the number the input holds, `undefined` while it holds none. */
	private followInput(): void {
		const input = this.getInput();
		if (input) {
			this.value = Number.isNaN(input.valueAsNumber) ? undefined : input.valueAsNumber;
		}
	}

	private connected = false;

	/**
	 * Writes `value` to the input when it is not the number the input already holds, so typing is never rewritten.
	 *
	 * @remarks It waits for the host to connect: props apply during the upgrade, before `takeInputValue` has read what
	 * the visitor typed into server markup, and a write then would replace it.
	 */
	private syncInputValue(): void {
		const input = this.getInput();
		if (!input || !this.connected) {
			return;
		}
		const held = Number.isNaN(input.valueAsNumber) ? undefined : input.valueAsNumber;
		if (this.value !== held) {
			input.value = this.value === undefined ? '' : String(this.value);
		}
	}

	private syncSteppers(): void {
		const locked = this.disabled || this.readOnly;
		for (const [action, fallback, label] of [
			['decrement', 'Decrement', this.decrementAriaLabel],
			['increment', 'Increment', this.incrementAriaLabel],
		] as const) {
			for (const button of this.querySelectorAll<HTMLButtonElement>(`[data-number-field-action="${action}"]`)) {
				button.disabled = locked;
				button.setAttribute('aria-label', label || fallback);
			}
		}
	}

	protected override onConnected(): void {
		this.takeInputValue();
		this.connected = true;
		this.syncInputValue();
		this.syncLabel();
		announceControlConnect(this);
	}

	/** A `<label for>` outside the field may arrive after connect, so focus resolves the label again. */
	@onEvent({ selector: '[data-number-field-input]', type: 'focusin' })
	onInputFocus(): void {
		this.syncLabel();
	}

	@onUpdated(['value'])
	onValueUpdated(): void {
		this.syncInputValue();
	}

	@onUpdated(['label'])
	onLabelUpdated(): void {
		this.syncLabel();
	}

	@onUpdated(['disabled', 'readOnly', 'incrementAriaLabel', 'decrementAriaLabel'])
	onSteppersUpdated(): void {
		this.syncSteppers();
	}

	/**
	 * @remarks A native reset puts the input back to its `value` attribute without an `input` event, and the host is not
	 * form-associated, so it takes the reset value once the form has finished resetting: the reset event fires first.
	 */
	@onEvent({ document: true, type: 'reset' })
	onFormReset(event: Event): void {
		if (event.target instanceof HTMLFormElement && isResetBy(event.target, this, this.getInput())) {
			setTimeout(() => this.followInput(), 0);
		}
	}

	@onEvent({ selector: '[data-number-field-action="decrement"]', type: 'click' })
	decrement(): void {
		this.stepInput('stepDown');
	}

	@onEvent({ selector: '[data-number-field-action="increment"]', type: 'click' })
	increment(): void {
		this.stepInput('stepUp');
	}

	private stepInput(direction: 'stepUp' | 'stepDown'): void {
		const input = this.getInput();
		if (!input || input.disabled || input.readOnly) {
			return;
		}
		const before = input.value;
		input[direction]();
		if (input.value !== before) {
			input.dispatchEvent(new Event('input', { bubbles: true }));
			input.dispatchEvent(new Event('change', { bubbles: true }));
		}
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-number-field': RuiNumberField;
	}
}
