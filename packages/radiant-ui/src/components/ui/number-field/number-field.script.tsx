import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onEvent, onUpdated, prop } from '@ecopages/radiant';
import { createRepeatController } from '../../../controllers/repeat-controller';
import { nonEmpty } from '@/lib/non-empty';
import { uniqueId } from '@/lib/unique-id';
import { syncFieldLabel } from '../shared/field-label';
import { announceControlConnect } from '@/lib/form/control-protocol';

export type RuiNumberFieldProps = {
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
 * keyboard and locale display, and the input submits itself with its form. The input also owns the value: the host's
 * `value` property reads and writes it. The host binds its other props to the input on the server and in the
 * browser, and names the input.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-number-field-input]` — native `<input type="number">`. Author its `value` attribute: it is the server
 *   value, the input's default and reset value, and its step base when there is no `min`, as in HTML. Host sets `id`,
 *   `name`, `min`, `max`, `step`, `disabled` and `readonly`.
 *
 * Optional:
 * - `[data-number-field-action="decrement"]` — stepper button. Host sets `disabled` and `aria-label`; a press calls
 *   `stepDown()` on the input and repeats while held, through a `RepeatController`.
 * - `[data-number-field-action="increment"]` — stepper button. Host sets `disabled` and `aria-label`; a press calls
 *   `stepUp()` on the input and repeats while held.
 * - `[data-number-field-group]` — presentation wrapper; not queried by the host.
 *
 * Author `disabled` and `readOnly` on the host, not on the input.
 *
 * Nested hosts: none.
 *
 * @element rui-number-field
 *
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
 * @fires input - The input's own `input`, which bubbles through the host. Each stepper step dispatches it on the
 *   input after it moves the value.
 * @fires change - The input's own `change`, which bubbles through the host, and each stepper step's.
 *
 * @remarks
 * Minimum tree: `[data-number-field-input]` with optional `[data-number-field-action]` buttons. BEM classes live on
 * the view; the host never queries them.
 */
@customElement('rui-number-field')
export class RuiNumberField extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiNumberFieldProps;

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

	@prop({ type: String, reflect: true, defaultValue: '' })
	@bindTo({ selector: '[data-number-field-input]', attr: 'name', map: nonEmpty })
	name: string;

	@prop({ type: String, attribute: 'increment-aria-label', defaultValue: '' }) incrementAriaLabel: string;
	@prop({ type: String, attribute: 'decrement-aria-label', defaultValue: '' }) decrementAriaLabel: string;

	private readonly uid = uniqueId('rui-number-field');

	/**
	 * @remarks
	 * Each stepper steps on press and keeps stepping while held, as a native spin button does, and stops at a bound
	 * because a step that does not move the value returns `false`. The host is the target and the handle is the button
	 * an event reached, so a button rendered after connect, and every button of an action, steps.
	 */
	constructor() {
		super();
		for (const [action, direction] of [
			['decrement', 'stepDown'],
			['increment', 'stepUp'],
		] as const) {
			createRepeatController(this, {
				getTarget: () => this,
				getHandle: (target) => {
					const button = target?.closest<HTMLElement>(`[data-number-field-action="${action}"]`);
					return button && this.contains(button) ? button : null;
				},
				onStep: () => this.stepInput(direction),
			});
		}
	}

	/**
	 * The number the input holds, `undefined` while it holds none. Writing it writes the input.
	 *
	 * @remarks The input owns the value, as a `RuiInput`'s native input does: the host keeps no copy, so what the
	 * visitor typed before the script loaded, a native reset and a stepper all read back with no sync.
	 */
	get value(): number | undefined {
		const number = this.getInput()?.valueAsNumber;
		return number === undefined || Number.isNaN(number) ? undefined : number;
	}

	set value(value: number | undefined) {
		const input = this.getInput();
		if (input) {
			input.value = value === undefined || !Number.isFinite(value) ? '' : String(value);
		}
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
		this.syncLabel();
		announceControlConnect(this);
	}

	/** A `<label for>` outside the field may arrive after connect, so focus resolves the label again. */
	@onEvent({ selector: '[data-number-field-input]', type: 'focusin' })
	onInputFocus(): void {
		this.syncLabel();
	}

	@onUpdated(['label'])
	onLabelUpdated(): void {
		this.syncLabel();
	}

	@onUpdated(['disabled', 'readOnly', 'incrementAriaLabel', 'decrementAriaLabel'])
	onSteppersUpdated(): void {
		this.syncSteppers();
	}

	/** Steps the input once and reports whether the value moved. */
	private stepInput(direction: 'stepUp' | 'stepDown'): boolean {
		const input = this.getInput();
		if (!input || input.disabled || input.readOnly) {
			return false;
		}
		const before = input.value;
		input[direction]();
		if (input.value === before) {
			return false;
		}
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('change', { bubbles: true }));
		return true;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-number-field': RuiNumberField;
	}
}
