import type { JSX_PROPS } from '@ecopages/jsx';
import { bindTo, customElement, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import { FormAssociatedElement, type FormValue } from '@ecopages/radiant/form-associated-element';
import { createPointerDragController, type PointerDragEnd } from '../../../controllers/pointer-drag-controller';
import { createNumericRange, valueFromSliderKey, valuesAlignOnStep } from '@/lib/numeric-range';
import { createKnobRing, knobValueFromPointer } from './knob-geometry';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { emitDragEnd, emitDragStart } from '@/lib/drag-events';
import { emitChange, emitInput, emitValueEvents } from '@/lib/form/value-events';
import { forwardHostLabels } from '../shared/field-label';

export type RuiKnobValuePosition = 'center' | 'below';

export type { RuiDragEndDetail, RuiDragStartDetail } from '@/lib/drag-events';

export type RuiKnobProps = {
	value?: number;
	min?: number;
	max?: number;
	step?: number;
	/**
	 * Maximum fraction digits in the value readout and `aria-valuetext`.
	 * Defaults to the decimal places in `step`.
	 */
	valuePrecision?: number;
	disabled?: boolean;
	readOnly?: boolean;
	label?: string;
	name?: string;
	size?: number;
	strokeWidth?: number;
	showValue?: boolean;
	valuePosition?: RuiKnobValuePosition;
	valueTemplate?: string;
};

/**
 * Default selected value.
 *
 * @remarks Must match the host `@prop` default so the view can seed SSR readout
 * and ring geometry before hydration.
 */
export const KNOB_DEFAULT_VALUE = 50;

registerCatalogControl('rui-knob', {
	read: (host) => {
		const value = Reflect.get(host, 'value');
		if (typeof value === 'number') {
			return value;
		}
		const raw = host.getAttribute('value');
		return raw == null || raw === '' ? '' : Number(raw);
	},
	write: (host, value) => {
		const next = value == null ? '' : String(value);
		host.setAttribute('value', next);
		if ('value' in host) {
			Reflect.set(host, 'value', value);
		}
	},
});

/**
 * `<rui-knob>` — select a numeric value with a rotary control.
 *
 * The custom element is a behavior host: it does not render knob markup.
 * Import the script and place light-DOM children that match the contract below,
 * or use `RuiKnob`, which stamps the same targets.
 *
 * The 300° visual arc leaves a gap below the control so its minimum and maximum
 * positions remain distinct. It implements the WAI-ARIA slider keyboard model.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — root wrapper. Host toggles `rui-knob--value-below` and may
 *   set `--rui-knob-size` on the host element when `size` is set.
 * - `[data-ref="control"]` — focusable `role="slider"` button and pointer target. Host
 *   sets `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`,
 *   `aria-label`, `aria-readonly`, `disabled`, and `data-dragging` while a pointer drags.
 * - `[data-ref="track"]` — SVG circle for the unfilled arc. Host sets `r`,
 *   `stroke-width`, and `stroke-dasharray`.
 * - `[data-ref="progress"]` — SVG circle for the filled arc. Host sets `r`,
 *   `stroke-width`, and `stroke-dasharray`.
 *
 * Optional:
 * - `[data-ref="label"]` — visible label. Host toggles `hidden` and sets `textContent`.
 * - `[data-ref="centerValue"]` — readout inside the ring. Host sets `textContent` and `hidden`.
 * - `[data-ref="belowValue"]` — readout below the control. Host sets `textContent` and `hidden`.
 *
 * Do not set control `aria-valuenow` / `aria-valuetext` or ring geometry — the host owns those.
 * Author `label`, `showValue`, and `valuePosition` on the host to drive readout placement.
 *
 * Nested hosts: none.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/slider/
 *
 * @element rui-knob
 *
 * @attr {number} value - Selected value. Reflects to markup. Default: `50`.
 * @attr {number} min - Range minimum. Default: `0`.
 * @attr {number} max - Range maximum. Default: `100`.
 * @attr {number} step - Pointer and keyboard snap interval. Default: `1`.
 * @attr {number} value-precision - Maximum fraction digits in the value readout. Defaults to the decimal places in `step`.
 * @attr {boolean} disabled - Disables interaction. Default: `false`.
 * @attr {boolean} read-only - Blocks value changes while leaving the control focusable. Default: `false`.
 * @attr {string} label - Visible and accessible name. Default: `''`.
 * @attr {string} name - Form field name on this host. Default: `''`.
 * @attr {number} size - Explicit visible SVG diameter in pixels. Overrides `--rui-knob-size`.
 * @attr {number} stroke-width - Width of the progress ring in view-box units. Default: `14`.
 * @attr {boolean} show-value - Shows the formatted value inside or below the ring. Default: `true`.
 * @attr {('center'|'below')} value-position - Readout placement. Default: `center`.
 * @attr {string} value-template - Readout template; `{value}` is replaced by the formatted value. Default: `'{value}'`.
 *
 * @fires input - Dispatched on the host on each pointer move or key that changes the value, after `value` holds it.
 * @fires change - Dispatched on the host when the user commits: on pointer release if the value changed since the
 *   press, and right after `input` for a key. A cancelled drag restores `value` and fires `input` only.
 * @fires rui-drag-start - Dispatched on the host when a press on the control starts a drag, before the press moves the
 *   value. A bubbling, composed `CustomEvent`; `detail` is `{ pointerId, value }` with the value before the drag
 *   (`RuiDragStartDetail<number>`). A disabled or read-only knob fires nothing.
 * @fires rui-drag-end - Dispatched on the host once per drag, before the restoring `input` of a cancel and before the
 *   `change` of a release. A bubbling, composed `CustomEvent`; `detail` is `{ pointerId, reason, before, value }`
 *   (`RuiDragEndDetail<number>`), where `reason` is `release`, `cancel` or `destroy` (the host disconnected mid-drag,
 *   with no `input` or `change` after it) and `value` is the value the host holds as the drag ends.
 *
 * @cssprop --rui-track-mix - Unfilled ring mix against `--on-background`. Inherited. Default: `45%`.
 * @cssprop --rui-track-fill - Unfilled ring color from that mix. Inherited.
 * @cssprop --rui-track-color - Unfilled ring color for slider and knob. Inherited; unset uses `--rui-track-fill`.
 * @cssprop --rui-knob-track-color - Ring color behind the selected value. Default: `--rui-track-color` or `--rui-track-fill`.
 * @cssprop --rui-knob-value-color - Selected ring color. Defaults to `--primary`.
 * @cssprop --rui-knob-text-color - Value readout color. Defaults to `--on-surface`.
 * @cssprop --rui-knob-size - Visible SVG diameter. Defaults to `3rem`.
 * @cssprop --rui-knob-focus-ring - Focus indicator color. Defaults to `--focus-ring`.
 * @cssprop --rui-knob-focus-ring-width - Focus indicator width. Defaults to `2px`.
 *
 * @remarks
 * `valuePrecision` formats the readout only. Committed values stay on the stepped model;
 * round or transform them in application code when needed. BEM classes live on the view;
 * the host never queries them. The control also carries `data-knob-control` for field wiring.
 */
@customElement('rui-knob')
export class RuiKnob extends FormAssociatedElement {
	declare readonly [JSX_PROPS]?: RuiKnobProps;

	@prop({ type: Number, reflect: true, defaultValue: KNOB_DEFAULT_VALUE }) value: number;
	@prop({ type: Number, defaultValue: 0 }) min: number;
	@prop({ type: Number, defaultValue: 100 }) max: number;
	@prop({ type: Number, defaultValue: 1 }) step: number;
	@prop({ type: Number, attribute: 'value-precision', defaultValue: Number.NaN }) valuePrecision: number;
	@prop({ type: Boolean, attribute: 'read-only', reflect: true, defaultValue: false })
	@bindTo({ ref: 'control', attr: 'aria-readonly', map: (readOnly) => String(readOnly) })
	readOnly: boolean;
	@prop({ type: String, defaultValue: '' })
	@bindTo([
		{ ref: 'label', bool: 'hidden', invert: true },
		{ ref: 'label', text: true },
		{ ref: 'control', attr: 'aria-label', map: (label) => label || undefined },
	])
	label: string;
	@prop({ type: Number, defaultValue: undefined }) size: number | undefined;
	@prop({ type: Number, attribute: 'stroke-width', defaultValue: 14 }) strokeWidth: number;
	@prop({ type: Boolean, attribute: 'show-value', defaultValue: true }) showValue: boolean;
	@prop({ type: String, attribute: 'value-position', defaultValue: 'center' }) valuePosition: RuiKnobValuePosition;
	@prop({ type: String, attribute: 'value-template', defaultValue: '{value}' }) valueTemplate: string;

	@ref('root') rootTarget: HTMLElement | null;
	@ref('label') labelTarget: HTMLElement | null;
	@ref('control') controlTarget: HTMLButtonElement | null;
	@ref('track') trackTarget: SVGCircleElement | null;
	@ref('progress') progressTarget: SVGCircleElement | null;
	@ref('centerValue') centerValueTarget: HTMLElement | null;
	@ref('belowValue') belowValueTarget: HTMLElement | null;

	/**
	 * The value when the drag started, to commit a change on release and to restore on cancel.
	 *
	 * @remarks `null` again once the drag ended, so the press skips its jump when a `rui-drag-start` listener disconnected the host.
	 */
	private pressValue: number | null = null;
	private rangeCommitQueued = false;

	constructor() {
		super();
		createPointerDragController(this, {
			getTarget: (): HTMLElement => this,
			getHandle: () => this.controlTarget,
			canStart: () => !this.effectiveDisabled && !this.readOnly,
			onStart: ({ event, pointerId }) => {
				this.pressValue = this.value;
				this.controlTarget?.setAttribute('data-dragging', '');
				emitDragStart(this, { pointerId, value: this.value });
				if (this.pressValue === null) {
					return;
				}
				this.commitFromPointer(event);
				event.preventDefault();
			},
			onMove: ({ event }) => this.commitFromPointer(event),
			onEnd: (info) => this.endDrag(info),
		});
	}

	protected override onConnected(): void {
		this.syncPresentation();
		this.syncHostLabels();
		announceControlConnect(this);
	}

	/** A `<label for>` outside the field names the control; it may arrive after connect, so focus syncs it again. */
	@onEvent({ ref: 'control', type: 'focusin' })
	syncHostLabels(): void {
		forwardHostLabels(this, this.controlTarget ? [this.controlTarget] : []);
	}

	protected override formValue(): FormValue {
		return this.name ? String(this.numericRange.clamp(this.value)) : null;
	}

	/** @remarks The reset value must survive a name assigned after first connect. */
	protected override formState(): FormValue {
		return String(this.value);
	}

	protected override restoreFormState(state: FormValue): void {
		this.value = Number(state);
		this.syncPresentation();
	}

	@onUpdated([
		'value',
		'min',
		'max',
		'step',
		'valuePrecision',
		'disabled',
		'readOnly',
		'effectiveDisabled',
		'name',
		'label',
		'size',
		'strokeWidth',
		'showValue',
		'valuePosition',
		'valueTemplate',
	])
	onPropsUpdated(): void {
		this.syncPresentation();
	}

	private get numericRange() {
		return createNumericRange(this.min, this.max, this.step);
	}

	private get resolvedSize(): number | undefined {
		return typeof this.size === 'number' && Number.isFinite(this.size) && this.size > 0 ? this.size : undefined;
	}

	private get resolvedValuePosition(): RuiKnobValuePosition {
		return this.valuePosition === 'below' ? 'below' : 'center';
	}

	private paint(value: number): void {
		const ring = createKnobRing(
			value,
			this.min,
			this.max,
			this.step,
			this.strokeWidth,
			this.valueTemplate,
			this.valuePrecision,
		);
		const valuePosition = this.resolvedValuePosition;
		this.syncKnobLayout(valuePosition);
		this.syncControlValues(value, ring.valueText);
		this.syncRing(ring);
		this.syncReadout(ring.valueText, valuePosition);
	}

	private syncKnobLayout(valuePosition: RuiKnobValuePosition): void {
		this.rootTarget?.classList.toggle('rui-knob--value-below', valuePosition === 'below');
		if (this.resolvedSize) {
			this.style.setProperty('--rui-knob-size', `${this.resolvedSize}px`);
		} else {
			this.style.removeProperty('--rui-knob-size');
		}
	}

	private syncControlValues(value: number, valueText: string): void {
		const control = this.controlTarget;
		if (!control) return;
		control.setAttribute('aria-valuemin', String(this.numericRange.lowerBound));
		control.setAttribute('aria-valuemax', String(this.numericRange.upperBound));
		control.setAttribute('aria-valuenow', String(value));
		control.setAttribute('aria-valuetext', valueText);
	}

	private syncRing(ring: ReturnType<typeof createKnobRing>): void {
		for (const circle of [this.trackTarget, this.progressTarget]) {
			circle?.setAttribute('r', String(ring.radius));
			circle?.setAttribute('stroke-width', String(ring.strokeWidth));
		}
		this.trackTarget?.setAttribute('stroke-dasharray', `${ring.arcLength} ${ring.circumference}`);
		this.progressTarget?.setAttribute('stroke-dasharray', `${ring.progressLength} ${ring.circumference}`);
	}

	private syncReadout(valueText: string, valuePosition: RuiKnobValuePosition): void {
		for (const [target, visible] of [
			[this.centerValueTarget, this.showValue && valuePosition === 'center'],
			[this.belowValueTarget, this.showValue && valuePosition === 'below'],
		] as const) {
			if (!target) {
				continue;
			}
			target.textContent = valueText;
			target.toggleAttribute('hidden', !visible);
		}
	}

	private syncPresentation(): void {
		if (this.controlTarget) this.controlTarget.disabled = this.effectiveDisabled;
		this.paint(this.numericRange.clamp(this.value));
		this.queueNormalizedValueCommit();
	}

	/**
	 * @remarks JSX and Storybook can set `value` before `step` / `max`. Snapping in
	 * that same turn would round `0.2` onto the default step of `1`.
	 */
	private queueNormalizedValueCommit(): void {
		if (this.rangeCommitQueued) return;
		this.rangeCommitQueued = true;
		queueMicrotask(() => {
			this.rangeCommitQueued = false;
			const value = this.numericRange.clamp(this.value);
			this.paint(value);
			if (!valuesAlignOnStep(this.value, value, this.step)) {
				this.value = value;
			}
		});
	}

	/** Write the value, then tell listeners: `input` always, and `change` too when `commit` is set. */
	private commitValue(next: number, options: { commit: boolean }): void {
		if (this.effectiveDisabled || this.readOnly) {
			return;
		}

		const value = this.numericRange.clamp(next);
		this.paint(value);
		if (valuesAlignOnStep(value, this.value, this.step)) {
			return;
		}

		this.value = value;
		emitValueEvents(this, options);
	}

	private endDrag({ pointerId, reason }: PointerDragEnd): void {
		this.controlTarget?.removeAttribute('data-dragging');
		const start = this.pressValue ?? this.value;
		this.pressValue = null;
		emitDragEnd(this, { pointerId, reason, before: start, value: this.value });
		if (reason === 'destroy' || valuesAlignOnStep(start, this.value, this.step)) {
			return;
		}
		if (reason === 'release') {
			emitChange(this);
			return;
		}
		this.value = start;
		this.paint(start);
		emitInput(this);
	}

	private commitFromPointer(event: PointerEvent): void {
		const value = knobValueFromPointer(
			event.clientX,
			event.clientY,
			this.controlTarget!.getBoundingClientRect(),
			this.numericRange,
		);
		if (value != null) {
			this.commitValue(value, { commit: false });
		}
	}

	@onEvent({ ref: 'control', type: 'keydown' })
	onKeydown(event: KeyboardEvent): void {
		if (this.effectiveDisabled || this.readOnly) {
			return;
		}

		const next = valueFromSliderKey(this.numericRange, this.value, event.key);
		if (next == null) {
			return;
		}

		event.preventDefault();
		this.commitValue(next, { commit: true });
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-knob': RuiKnob;
	}
}
