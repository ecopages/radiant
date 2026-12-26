import type { JSX_PROPS } from '@ecopages/jsx';
import { bindTo, customElement, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import { FormAssociatedElement, type FormValue } from '@ecopages/radiant/form-associated-element';
import {
	createPointerDragController,
	type PointerDragEnd,
	type PointerDragInfo,
} from '../../../controllers/pointer-drag-controller';
import { valuesAlignOnStep } from '@/lib/numeric-range';
import { createValueModel, type RuiValueSnap } from '@/lib/value-model';
import { cancelOnEscape, createRelativeDrag, type RelativeDrag, type RuiValueDrag } from '@/lib/value-drag';
import { scaleTransform, type RuiValueScaleOption } from '@/lib/value-scale';
import { createKnobRing, knobValueFromPointer } from './knob-geometry';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { emitDragEnd, emitDragStart } from '@/lib/drag-events';
import { emitChange, emitInput, emitValueEvents } from '@/lib/form/value-events';
import { forwardHostLabels } from '../shared/field-label';

export type RuiKnobValuePosition = 'center' | 'below';

export type { RuiDragEndDetail, RuiDragStartDetail } from '@/lib/drag-events';
export type { RuiValueDrag } from '@/lib/value-drag';
export type { RuiValueSnap } from '@/lib/value-model';
export type { RuiValueRange, RuiValueScale, RuiValueScaleOption } from '@/lib/value-scale';

/** The pixels of pointer travel that cover the range of a knob with `drag="relative"`. */
const RELATIVE_TRAVEL_PX = 170;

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
	/** `relative` turns the knob by the way of the pointer, up or right for more. Default `absolute`. */
	drag?: RuiValueDrag;
	/** How the values are spread along the arc. Default linear. */
	scale?: RuiValueScaleOption;
	/** Writes the value for the readout and `aria-valuetext`, instead of `valueTemplate` and `valuePrecision`. */
	formatValue?: (value: number) => string;
	/** Where the filled arc starts. Default the minimum. */
	origin?: number;
	/** `input` leaves a given value between two steps until it is moved. Default `always`. */
	snap?: RuiValueSnap;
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
 * - `[data-ref="value"]` — readout of a composed knob. Host sets `textContent`.
 * - `[data-ref="indicator"]` — SVG line from the center. Host sets `transform`.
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
 * @attr {('absolute'|'relative')} drag - `absolute` sets the value at the angle pressed. With `relative` a press only
 *   takes hold, up to 3px move nothing, up and right increase (the range in 170px of up plus right), Shift is a
 *   tenth as fast and Escape cancels. Default: `absolute`.
 * @attr {number} origin - Where the filled arc starts, for a value that goes both ways. Default: the minimum.
 * @attr {('always'|'input')} snap - `input` keeps a given value between two steps, clamped to the bounds, until it is
 *   moved. Default: `always`.
 * @attr {('linear'|'log')} scale - How the values are spread; the property also takes a `RuiValueScale`, such as
 *   `powerScale(3)`.
 *
 * With a `scale`, an arrow key goes a hundredth of the arc and a page key a tenth, at least one step.
 *
 * `formatValue` (`(value) => string`) is a property only and replaces `valueTemplate` and `valuePrecision`. A server
 * render shows its text; a client that sets no function, because the parent does not hydrate, keeps that text until
 * the value changes and then writes the number.
 *
 * A `value` set during a drag is taken and a relative drag goes on from there, while `change` and a cancel still go by
 * the value of the press; disabling or `read-only` ends the drag as a release does; setting the value the knob just
 * sent changes nothing. An absolute drag sets the value at the pointer again with its next move.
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
 * @cssprop --rui-knob-value-width - Room kept for the value below or beside the ring, such as `8ch`, so that a value
 *   changing width moves nothing. Default: `0`.
 * @cssprop --rui-knob-text-gap - Space between a composed label and value. Default: `0.125rem`.
 * @cssprop --rui-knob-direction - `row` puts the parts of a composed knob side by side. Default: `column`.
 * @cssprop --rui-knob-disc-color - Fill of the optional disc. Defaults to `--surface`.
 * @cssprop --rui-knob-disc-border-color - Edge of the optional disc. Defaults to the track color.
 * @cssprop --rui-knob-indicator-color - Optional indicator line. Defaults to `--on-surface`.
 * @cssprop --rui-knob-indicator-width - Indicator line width in view-box units. Defaults to `7`.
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

	@prop({ type: String, defaultValue: undefined }) drag: RuiValueDrag | undefined;
	@prop({ type: String, transform: scaleTransform })
	scale: RuiValueScaleOption | undefined;
	@prop({ type: Object, attribute: false }) formatValue: ((value: number) => string) | undefined;
	@prop({ type: Number, defaultValue: undefined }) origin: number | undefined;
	@prop({ type: String, defaultValue: undefined }) snap: RuiValueSnap | undefined;

	@ref('indicator') indicatorTarget: SVGLineElement | null;
	@ref('root') rootTarget: HTMLElement | null;
	@ref('label') labelTarget: HTMLElement | null;
	@ref('control') controlTarget: HTMLButtonElement | null;
	@ref('track') trackTarget: SVGCircleElement | null;
	@ref('progress') progressTarget: SVGCircleElement | null;
	@ref('centerValue') centerValueTarget: HTMLElement | null;
	@ref('belowValue') belowValueTarget: HTMLElement | null;
	@ref('value') partValueTarget: HTMLElement | null;

	/**
	 * The value when the drag started, to commit a change on release and to restore on cancel.
	 *
	 * @remarks `null` again once the drag ended, so the press skips its jump when a `rui-drag-start` listener disconnected the host.
	 */
	private pressValue: number | null = null;
	private rangeCommitQueued = false;
	private relative: RelativeDrag | null = null;
	/** The value the drag last saw, to tell one set from outside from its own. */
	private dragValue = 0;
	private stopEscape: (() => void) | null = null;
	/** Ends a drag as a release would, which keeps the value: for a control disabled or made read-only under it. */
	private readonly releaseDrag: () => void;
	private isReleasing = false;

	constructor() {
		super();
		this.releaseDrag = () => {
			this.isReleasing = true;
			pointer.cancel();
			this.isReleasing = false;
		};
		const pointer = createPointerDragController(this, {
			getTarget: (): HTMLElement => this,
			getHandle: () => this.controlTarget,
			canStart: () => !this.effectiveDisabled && !this.readOnly,
			onStart: (info) => this.startDrag(info, () => pointer.cancel()),
			onMove: ({ event }) => this.dragTo(event),
			onEnd: (info) => this.endDrag(this.isReleasing ? { ...info, reason: 'release' } : info),
		});
	}

	private startDrag({ event, pointerId, x, y }: PointerDragInfo, cancel: () => void): void {
		this.pressValue = this.value;
		this.controlTarget?.setAttribute('data-dragging', '');
		emitDragStart(this, { pointerId, value: this.value });
		if (this.pressValue === null) {
			return;
		}
		if (this.drag === 'relative') {
			this.holdForRelativeDrag(x, y, cancel);
		} else {
			this.commitFromPointer(event);
		}
		this.dragValue = this.value;
		event.preventDefault();
	}

	private holdForRelativeDrag(x: number, y: number, cancel: () => void): void {
		this.controlTarget?.focus({ preventScroll: true });
		if (this.pressValue === null) {
			return;
		}
		this.relative = createRelativeDrag({
			x,
			y,
			position: this.model.positionOf(this.value),
			travel: (dx, dy) => dx - dy,
			length: () => RELATIVE_TRAVEL_PX,
		});
		this.stopEscape = cancelOnEscape(cancel);
	}

	private dragTo(event: PointerEvent): void {
		if (this.value !== this.dragValue) {
			this.dragValue = this.value;
			this.relative?.rebase(this.model.positionOf(this.value));
		}
		if (!this.relative) {
			this.commitFromPointer(event);
			return;
		}
		const position = this.relative.move(event);
		if (position !== undefined) {
			this.commitValue(this.model.dragged(this.dragValue, position), { commit: false });
		}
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
		'scale',
		'formatValue',
		'origin',
		'snap',
	])
	onPropsUpdated(): void {
		if (this.pressValue !== null && (this.effectiveDisabled || this.readOnly)) {
			this.releaseDrag();
		}
		this.syncPresentation();
	}

	private get model() {
		const { min, max, step, scale, snap } = this;
		return createValueModel({ min, max, step, scale, snap });
	}

	private get numericRange() {
		return this.model.range;
	}

	private get resolvedSize(): number | undefined {
		return typeof this.size === 'number' && Number.isFinite(this.size) && this.size > 0 ? this.size : undefined;
	}

	private get resolvedValuePosition(): RuiKnobValuePosition {
		return this.valuePosition === 'below' ? 'below' : 'center';
	}

	/**
	 * The text a server's `formatValue` wrote for `value`, for as long as the client has no function of its own.
	 *
	 * @remarks Without it, the element would write the plain number before a hydrating parent hands it the function.
	 */
	private serverText(value: number): (() => string) | undefined {
		const control = this.controlTarget;
		const text = control?.getAttribute('aria-valuetext');
		const isSame = control?.getAttribute('aria-valuenow') === String(value);
		return this.hasAttribute('data-rui-formatted') && isSame && text != null ? () => text : undefined;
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
			{
				scale: this.scale,
				formatValue: this.formatValue ?? this.serverText(value),
				origin: this.origin,
				snap: this.snap,
			},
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
		if (ring.progressOffset === undefined) this.progressTarget?.removeAttribute('stroke-dashoffset');
		else this.progressTarget?.setAttribute('stroke-dashoffset', String(ring.progressOffset));
		this.indicatorTarget?.setAttribute('transform', `rotate(${ring.angle} 50 50)`);
	}

	private syncReadout(valueText: string, valuePosition: RuiKnobValuePosition): void {
		if (this.partValueTarget && this.partValueTarget.textContent !== valueText) {
			this.partValueTarget.textContent = valueText;
		}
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
			/* One outside the bounds is only shown clamped: writing it back would change it under the app. */
			const isOutside = this.value < this.numericRange.lowerBound || this.value > this.numericRange.upperBound;
			if (!isOutside && !valuesAlignOnStep(this.value, value, this.step)) {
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
		/* Compared with what is shown, so that a key at a bound writes nothing over a value beyond it. */
		if (valuesAlignOnStep(value, this.numericRange.clamp(this.value), this.step)) {
			return;
		}

		this.value = value;
		this.dragValue = value;
		emitValueEvents(this, options);
		/* A listener that rounds the value answers this move, so a relative drag keeps its way. */
		if (this.value !== value) {
			this.dragValue = this.value;
			this.paint(this.numericRange.clamp(this.value));
		}
	}

	private endDrag({ pointerId, reason }: PointerDragEnd): void {
		this.controlTarget?.removeAttribute('data-dragging');
		this.relative = null;
		this.stopEscape?.();
		this.stopEscape = null;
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
		const value = knobValueFromPointer(event.clientX, event.clientY, this.controlTarget!.getBoundingClientRect(), {
			valueFromRatio: this.model.valueAt,
		});
		if (value != null) {
			this.commitValue(value, { commit: false });
		}
	}

	@onEvent({ ref: 'control', type: 'keydown' })
	onKeydown(event: KeyboardEvent): void {
		if (this.effectiveDisabled || this.readOnly) {
			return;
		}

		const isFine = event.shiftKey && this.drag === 'relative';
		const next = this.model.valueForKey(this.numericRange.clamp(this.value), event.key, isFine);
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
