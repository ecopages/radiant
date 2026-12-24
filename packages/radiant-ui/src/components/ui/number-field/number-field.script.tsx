import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, bindTo, customElement, onEvent, onUpdated, prop } from '@ecopages/radiant';
import { createEventListenerController } from '../../../controllers/event-listener-controller';
import { createRepeatController, type RepeatController } from '../../../controllers/repeat-controller';
import { nonEmpty } from '@/lib/non-empty';
import { needsUniqueId, uniqueId } from '@/lib/unique-id';
import { syncFieldLabel } from '../shared/field-label';
import { announceControlConnect, registerCatalogControl, readValidity } from '@/lib/form/control-protocol';
import { disabledMembers } from '@/lib/form/value-adapters';

export type RuiNumberFieldStepperLayout = 'end' | 'sides';

type StepDirection = 'stepUp' | 'stepDown';

const OTHER_DIRECTION = { stepUp: 'stepDown', stepDown: 'stepUp' } as const;

export type RuiNumberFieldProps = {
	/**
	 * Where the stepper buttons sit. `end` keeps both after the input; `sides` puts the decrement before it and the
	 * increment after it. Default: `end`.
	 */
	stepperLayout?: RuiNumberFieldStepperLayout;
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

function numberInput(host: HTMLElement): HTMLInputElement | null {
	return host.querySelector<HTMLInputElement>('[data-number-field-input]');
}

/**
 * The input owns the value, so the field reads and writes the input, and nothing is copied onto the host. The host is
 * not form-associated: the validity is the input's.
 */
registerCatalogControl('rui-number-field', {
	read: (host) => {
		const number = numberInput(host)?.valueAsNumber;
		return number === undefined || Number.isNaN(number) ? '' : number;
	},
	write: (host, value) => {
		const input = numberInput(host);
		const number = value == null || value === '' ? Number.NaN : Number(value);
		if (input) {
			input.value = Number.isFinite(number) ? String(number) : '';
		}
	},
	events: 'members',
	validity: (host) => {
		const input = numberInput(host);
		return input ? readValidity(input) : undefined;
	},
	disabled: disabledMembers('[data-number-field-input]'),
});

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
 * @attr {('end'|'sides')} stepper-layout - Stepper placement. `end` keeps both buttons after the input; `sides` puts the
 *   decrement before it and the increment after it, whatever the order of the markup. Default: `end`.
 * @attr {boolean} disabled - Disables input and steppers. Default: `false`.
 * @attr {boolean} read-only - Blocks editing. Default: `false`.
 * @attr {string} label - Accessible name when there is no visible `RuiLabel`. Default: `''`.
 * @attr {string} name - Form field name on the input. Default: `''`.
 * @attr {string} increment-aria-label - Accessible name for the increment stepper. Default: `Increment`.
 * @attr {string} decrement-aria-label - Accessible name for the decrement stepper. Default: `Decrement`.
 *
 * @fires input - The input's own `input`, which bubbles through the host. Each stepper step dispatches it on the
 *   input after it moves the value, so a held stepper sends one per step.
 * @fires change - The input's own `change`, which bubbles through the host, when the visitor commits a typed number
 *   (Enter or blur). A stepper sends one when its press ends, however many steps the press took; a press on the
 *   other stepper ends it first.
 *
 * @remarks
 * A typed number outside `min-value`..`max-value` is clamped to the nearest bound when it is committed, in a capture
 * listener on the host, so listeners on the input and on the host or its descendants read the clamped number. Typing is not clamped, so `input` events
 * carry what the visitor has typed so far. A number off the step grid is kept as typed, for the browser's
 * `validity.stepMismatch`; text that is not a number stays the browser's empty value.
 *
 * Minimum tree: `[data-number-field-input]` with optional `[data-number-field-action]` buttons. BEM classes live on
 * the view; the host never queries them.
 */
@customElement('rui-number-field')
export class RuiNumberField extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiNumberFieldProps;

	@prop({ type: String, attribute: 'stepper-layout', reflect: true, defaultValue: 'end' })
	stepperLayout: RuiNumberFieldStepperLayout;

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

	/** Whether a stepper press has moved the value and its `change` has not been sent. */
	private uncommitted = false;
	private readonly steppers = new Map<StepDirection, RepeatController>();

	/**
	 * @remarks
	 * Each stepper steps on press and keeps stepping while held, as a native spin button does, and stops at a bound
	 * because a step that does not move the value returns `false`. The host is the target and the handle is the button
	 * an event reached, so a button rendered after connect, and every button of an action, steps. Each step sends
	 * `input`; the press sends one `change` when it ends, as the Base UI number field commits on release. A press on
	 * the other stepper ends it first, as it starts: a touch steps only when it lifts, so its step is too late.
	 */
	constructor() {
		super();
		this.registerCleanupCallback(() => {
			this.uncommitted = false;
		});
		for (const [action, direction] of [
			['decrement', 'stepDown'],
			['increment', 'stepUp'],
		] as const) {
			const getHandle = (target: Element | null) => {
				const button = target?.closest<HTMLElement>(`[data-number-field-action="${action}"]`);
				return button && this.contains(button) ? button : null;
			};
			const stepper = createRepeatController(this, {
				getTarget: () => this,
				getHandle,
				onStep: () => {
					this.endOtherPress(direction);
					return this.stepInput(direction);
				},
				onEnd: () => this.commitSteps(),
			});
			this.steppers.set(direction, stepper);
			createEventListenerController(this, {
				getTarget: (): HTMLElement => this,
				type: 'pointerdown',
				listener: (event) => {
					if (event.button === 0 && getHandle(event.target as Element)) {
						this.endOtherPress(direction);
					}
				},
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
		if (input && needsUniqueId(input)) {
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

	/**
	 * Clamps a committed number to the bounds, in the capture phase so that no listener on the input, and no
	 * bubble listener above it, reads the number before.
	 *
	 * @remarks
	 * The input's `change` is the visitor's commit: Enter or blur after typing. `valueAsNumber` is `NaN` for an empty
	 * input and for text the browser rejects, and neither is a number to clamp. The bounds are the host's props; one
	 * that is unset, infinite or not a number is no bound, as `numberAttribute` leaves it off the input. With `min`
	 * above `max` the number clamps to `max`. Only a commit clamps: a write to `value` is the author's.
	 */
	@onEvent({ selector: '[data-number-field-input]', type: 'change', options: { capture: true } })
	onInputCommit(event: Event): void {
		const input = event.target as HTMLInputElement;
		const number = input.valueAsNumber;
		if (Number.isNaN(number)) {
			return;
		}
		const min = Number.isFinite(this.minValue) ? this.minValue : Number.NEGATIVE_INFINITY;
		const max = Number.isFinite(this.maxValue) ? this.maxValue : Number.POSITIVE_INFINITY;
		const clamped = Math.min(Math.max(number, min), max);
		if (clamped !== number) {
			input.value = String(clamped);
		}
	}

	/** Sends the `change` of the steps a press took, once. */
	private commitSteps(): void {
		if (!this.uncommitted) {
			return;
		}
		this.uncommitted = false;
		this.getInput()?.dispatchEvent(new Event('change', { bubbles: true }));
	}

	/** Ends the press on the other stepper, which sends its `change` and stops its hold. */
	private endOtherPress(direction: StepDirection): void {
		this.steppers.get(OTHER_DIRECTION[direction])!.end();
	}

	/** Steps the input once, sends `input` and reports whether the value moved. */
	private stepInput(direction: StepDirection): boolean {
		const input = this.getInput();
		if (!input || input.disabled || input.readOnly) {
			return false;
		}
		const before = input.value;
		input[direction]();
		if (input.value === before) {
			return false;
		}
		this.uncommitted = true;
		input.dispatchEvent(new Event('input', { bubbles: true }));
		return true;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-number-field': RuiNumberField;
	}
}
