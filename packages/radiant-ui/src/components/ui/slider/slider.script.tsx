import type { JSX_PROPS } from '@ecopages/jsx';
import { bindTo, customElement, onEvent, onUpdated, prop, ref } from '@ecopages/radiant';
import {
	FormAssociatedElement,
	type FormStateRestoreMode,
	type FormValue,
} from '@ecopages/radiant/form-associated-element';
import {
	createPointerDragController,
	type PointerDragEnd,
	type PointerDragInfo,
} from '../../../controllers/pointer-drag-controller';
import { isRtl, logicalArrowKey } from '../../../controllers/direction';
import { numberArrayTransform, type ViewNumericValue } from '@/lib/multi-value';
import {
	createNumericRange,
	formatNumericValue,
	type NumericRange,
	resolveValuePrecision,
	valueFromSliderKey,
	valuesAlignOnStep,
} from '@/lib/numeric-range';
import { announceControlConnect, registerCatalogControl } from '@/lib/form/control-protocol';
import { readHostValue, writeHostValue } from '@/lib/form/value-adapters';
import { emitDragEnd, emitDragStart } from '@/lib/drag-events';
import { emitChange, emitInput } from '@/lib/form/value-events';
import { forwardHostLabels } from '../shared/field-label';

export type RuiSliderVariant = 'single' | 'range';
export type RuiSliderOrientation = 'horizontal' | 'vertical';
export type RuiSliderThumb = 'value' | 'min' | 'max';

export type { RuiDragEndDetail, RuiDragStartDetail } from '@/lib/drag-events';

export type RuiSliderProps = {
	variant?: RuiSliderVariant;
	orientation?: RuiSliderOrientation;
	value?: ViewNumericValue;
	min?: number;
	max?: number;
	step?: number;
	/**
	 * Maximum fraction digits in the value readout, tooltips, and `aria-valuetext`.
	 * Defaults to the decimal places in `step`.
	 */
	valuePrecision?: number;
	minDistance?: number;
	disabled?: boolean;
	readOnly?: boolean;
	label?: string;
	name?: string;
	/** Shows the default value readout below the track when no `RuiSliderValue` child is provided. */
	showValue?: boolean;
	/** Mirrors the live value in the control `title` for hover tooltips. */
	valueTitle?: boolean;
};

/**
 * Host `@prop` defaults. The view reuses these so SSR readout and track
 * geometry match hydration.
 */
export const SLIDER_DEFAULT_VALUE = 50;
export const SLIDER_DEFAULT_RANGE_MIN = 25;
export const SLIDER_DEFAULT_RANGE_MAX = 75;
export const SLIDER_DEFAULT_MAX = 100;

/**
 * Rounds `value` down or up to the nearest step tick inside the range bounds.
 *
 * @remarks `range.clamp` rounds to the nearest tick, which can land inside the
 * `minDistance` gap. The tolerance absorbs binary noise so a value already on a
 * tick is kept.
 */
function snapToStep(range: NumericRange, value: number, direction: 'down' | 'up'): number {
	const ticks = (value - range.lowerBound) / range.step;
	const rounded =
		Math.abs(ticks - Math.round(ticks)) < 1e-9
			? Math.round(ticks)
			: Math[direction === 'down' ? 'floor' : 'ceil'](ticks);
	return range.clamp(range.lowerBound + rounded * range.step);
}

/**
 * Clamps a range pair to the bounds and to `minDistance`.
 *
 * @remarks The active thumb is held `minDistance` away from the other thumb
 * before any swap, so Home and End stop at the gap instead of jumping across
 * the other thumb. The held position rounds away from the other thumb (the
 * minimum thumb down, the maximum thumb up) so a step that does not divide the
 * gap never leaves the thumbs closer than `minDistance`. With a gap of 0 crossed
 * thumbs still swap. Without `active`
 * (the view path) the upper thumb moves to restore the gap.
 */
export function constrainSliderPair(
	range: NumericRange,
	low: number,
	high: number,
	minDistance: number,
	active?: RuiSliderThumb,
): [number, number] {
	const gap = Math.max(0, minDistance);
	let nextLow = range.clamp(low);
	let nextHigh = range.clamp(high);
	if (gap > 0 && active === 'min') {
		nextLow = Math.min(nextLow, snapToStep(range, nextHigh - gap, 'down'));
	} else if (gap > 0 && active === 'max') {
		nextHigh = Math.max(nextHigh, snapToStep(range, nextLow + gap, 'up'));
	}
	if (nextLow > nextHigh) {
		[nextLow, nextHigh] = [nextHigh, nextLow];
	}

	if (nextHigh - nextLow < gap) {
		if (active === 'min') {
			nextLow = snapToStep(range, nextHigh - gap, 'down');
		} else {
			nextHigh = snapToStep(range, nextLow + gap, 'up');
		}
	}

	return [nextLow, nextHigh];
}

/** Normalizes view-level slider value inputs into a numeric array. */
export function normalizeSliderInputValues(options: {
	variant?: RuiSliderVariant;
	value?: ViewNumericValue;
}): number[] {
	if (Array.isArray(options.value)) {
		return [...options.value];
	}
	if (typeof options.value === 'number') {
		return [options.value];
	}
	if (options.variant === 'range') {
		return [SLIDER_DEFAULT_RANGE_MIN, SLIDER_DEFAULT_RANGE_MAX];
	}
	return [SLIDER_DEFAULT_VALUE];
}

/** Clamped values the view stamps for SSR and the host paints from props. */
export function resolveSliderValues(options: {
	variant?: RuiSliderVariant;
	values: number[];
	min: number;
	max: number;
	step: number;
	minDistance?: number;
}): number[] {
	const range = createNumericRange(options.min, options.max, options.step);
	if (options.variant === 'range' || options.values.length >= 2) {
		const low = options.values[0] ?? SLIDER_DEFAULT_RANGE_MIN;
		const high = options.values[1] ?? SLIDER_DEFAULT_RANGE_MAX;
		return constrainSliderPair(range, low, high, options.minDistance ?? 0);
	}
	return [range.clamp(options.values[0] ?? SLIDER_DEFAULT_VALUE)];
}

/** Formats the live readout, tooltips, and `aria-valuetext`. */
export function formatSliderReadout(values: number[], step: number, valuePrecision?: number): string {
	const precision = resolveValuePrecision(step, valuePrecision);
	if (values.length === 2) {
		return `${formatNumericValue(values[0], precision)} – ${formatNumericValue(values[1], precision)}`;
	}
	return formatNumericValue(values[0], precision);
}

/** Clamped values, readout, and track CSS vars the view stamps for SSR. */
export function seedSliderView(options: {
	variant?: RuiSliderVariant;
	value?: ViewNumericValue;
	min?: number;
	max?: number;
	step?: number;
	minDistance?: number;
	valuePrecision?: number;
}) {
	const variant = options.variant ?? 'single';
	const min = options.min ?? 0;
	const max = options.max ?? SLIDER_DEFAULT_MAX;
	const step = options.step ?? 1;
	const minDistance = options.minDistance ?? 0;
	const inputValues = normalizeSliderInputValues(options);
	const committed = resolveSliderValues({
		variant,
		values: inputValues,
		min,
		max,
		step,
		minDistance,
	});
	const range = createNumericRange(min, max, step);
	const resolvedVariant: RuiSliderVariant = committed.length === 2 ? 'range' : 'single';

	return {
		variant: resolvedVariant,
		min,
		max,
		step,
		minDistance,
		committed,
		readoutPrecision: resolveValuePrecision(step, options.valuePrecision),
		readoutText: formatSliderReadout(committed, step, options.valuePrecision),
		trackStyle: sliderTrackCssVars(committed, range),
		isRange: committed.length === 2,
		valuePrecision:
			typeof options.valuePrecision === 'number' && Number.isFinite(options.valuePrecision)
				? options.valuePrecision
				: undefined,
	};
}

/** Inline track CSS variables for fill and thumb positions. */
export function sliderTrackCssVars(values: number[], range: NumericRange): Record<string, string> {
	const start = values[0];
	const end = values.length === 2 ? values[1] : values[0];
	const startPercent = `${range.ratioFor(start) * 100}%`;
	const endPercent = `${range.ratioFor(end) * 100}%`;
	const fillSize = `${(range.ratioFor(end) - range.ratioFor(start)) * 100}%`;
	return {
		'--rui-slider-fill-start': values.length === 2 ? startPercent : '0%',
		'--rui-slider-fill-size': values.length === 2 ? fillSize : endPercent,
		'--rui-slider-value': startPercent,
		'--rui-slider-min': startPercent,
		'--rui-slider-max': endPercent,
	};
}

registerCatalogControl('rui-slider', {
	read: (host) => readHostValue(host, numberArrayTransform),
	write: writeHostValue,
});

/**
 * `<rui-slider>` — select a value from a continuous or discrete range.
 *
 * The custom element is a behavior host: it does not render slider markup.
 * Import the script and place light-DOM children that match the contract below,
 * or use `RuiSlider` / `RuiSliderValue`, which stamp the same targets.
 *
 * Single and range modes use a DOM track and `role="slider"` thumbs styled via CSS
 * variables — no `<canvas>` rendering.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="root"]` — root wrapper. Host toggles `rui-slider--single`,
 *   `rui-slider--range`, and `rui-slider--vertical` classes.
 * - `[data-ref="rangeTrack"]` — pointer target and fill geometry host. Host sets
 *   inline `--rui-slider-*` CSS variables and optional `title` when `valueTitle`.
 *   The view seeds those variables so fill and thumbs match the value before hydration.
 *   Host sets `data-dragging` while a pointer drags so thumbs and fill skip their position transition.
 * - `[data-thumb]` — thumb buttons inside the track (`value`, `min`, or `max`).
 *   Host sets `hidden`, `disabled`, `tabindex`, `aria-label`, `aria-orientation`,
 *   `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`,
 *   `aria-readonly`, and range-specific `aria-valuemin` / `aria-valuemax` on thumbs.
 *
 * Optional:
 * - `[data-ref="header"]` — label + readout row. Host toggles `hidden`.
 * - `[data-ref="label"]` — visible label. Host sets `hidden` and `textContent` from `label`.
 * - `[data-ref="value"]` — live readout. Host updates `textContent`. The view seeds
 *   the formatted value for SSR.
 * - `[data-default-value]` — default readout stamped by the view when `children` is omitted.
 *   Host toggles `hidden` via `showValue`.
 * - `[data-ref="singleThumb"]`, `[data-ref="rangeMinThumb"]`, `[data-ref="rangeMaxThumb"]`
 *   — map to `[data-thumb]` targets above.
 *
 * Do not set thumb `tabindex`, `aria-*` value attrs, or track CSS variables — the host
 * owns those. Author `label` on the host for accessible names when no visible label node.
 *
 * Nested hosts: none.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/slider/
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/
 *
 * @element rui-slider
 *
 * @attr {('single'|'range')} variant - Single-thumb or dual-thumb range. Default: `single`.
 * @attr {('horizontal'|'vertical')} orientation - Track axis. Default: `horizontal`.
 * @attr {string} value - Comma-separated thumb values (`50` or `25,75`). Property is `number[]`.
 * @attr {number} min - Range minimum. Default: `0`.
 * @attr {number} max - Range maximum. Default: `100`.
 * @attr {number} step - Arrow-key and pointer snap interval. Default: `1`.
 * @attr {number} value-precision - Maximum fraction digits in the value readout. Defaults to the decimal places in `step`.
 * @attr {number} min-distance - Minimum gap enforced between range thumbs. Default: `0`.
 * @attr {boolean} disabled - Disables interaction. Default: `false`.
 * @attr {boolean} read-only - Blocks value changes while leaving thumbs focusable. Default: `false`.
 * @attr {string} label - Accessible name for the slider. Default: `''`.
 * @attr {string} name - Form field name on this host. Range mode also submits `{name}-max`. Default: `''`.
 * @attr {boolean} show-value - Shows the default value readout below the track. Default: `false`.
 * @attr {boolean} value-title - Mirrors the live value in control `title` tooltips on hover. Default: `false`.
 *
 * @cssprop --rui-slider-track-size - Track thickness. Default: `0.375rem`.
 * @cssprop --rui-slider-track-length - Track length for vertical sliders and horizontal max length. Default: `12rem`.
 * @cssprop --rui-slider-width - Root control width. Default: `100%` (`auto` when vertical).
 * @cssprop --rui-slider-height - Root control height. Default: `auto`.
 * @cssprop --rui-slider-gap - Spacing between label, track, and value. Default: `--space-inline`.
 * @cssprop --rui-track-mix - Unfilled track mix against `--on-background`. Inherited. Default: `45%`.
 * @cssprop --rui-track-fill - Unfilled track color from that mix. Inherited.
 * @cssprop --rui-track-color - Unfilled track color for slider and knob. Inherited; unset uses `--rui-track-fill`.
 * @cssprop --rui-slider-track-color - Range track background. Default: `--rui-track-color` or `--rui-track-fill`.
 * @cssprop --rui-slider-fill-color - Range selected fill. Default: `--primary`.
 * @cssprop --rui-slider-track-radius - Track and fill corner radius. Default: `--radius-control`.
 * @cssprop --rui-slider-thumb-size - Range thumb diameter. Default: `1.25rem`.
 * @cssprop --rui-slider-thumb-border-width - Range thumb border width. Default: `2px`.
 * @cssprop --rui-slider-thumb-border-color - Range thumb border color. Default: `--primary`.
 * @cssprop --rui-slider-thumb-background - Range thumb fill. Default: `--background`.
 * @cssprop --rui-slider-thumb-shadow - Range thumb shadow. Default: `--shadow-control`.
 * @cssprop --rui-slider-thumb-radius - Thumb corner radius. Default: `--radius-control`.
 * @cssprop --rui-slider-value-color - Value readout color. Default: `--on-surface`.
 * @cssprop --rui-slider-focus-ring - Focus ring color. Default: `--focus-ring`.
 * @cssprop --rui-slider-focus-ring-width - Focus ring width. Default: `2px`.
 *
 * @fires input - Dispatched on the host on each distinct snap of a drag or key, after `value` holds the new value
 *   (`number[]`: `[50]` single, `[25, 75]` range).
 * @fires change - Dispatched on the host when the user commits: on pointer release if `value` changed since the
 *   press, and right after `input` for a key. A cancelled drag restores `value` and fires `input` only.
 * @fires rui-drag-start - Dispatched on the host when a press on the track or a thumb starts a drag, before a press on the
 *   track moves the nearest thumb. A bubbling, composed `CustomEvent`; `detail` is `{ pointerId, value }` with the
 *   `number[]` value before the drag (`RuiDragStartDetail<number[]>`). A disabled or read-only slider fires nothing.
 * @fires rui-drag-end - Dispatched on the host once per drag, before the restoring `input` of a cancel and before the
 *   `change` of a release. A bubbling, composed `CustomEvent`; `detail` is `{ pointerId, reason, before, value }`
 *   (`RuiDragEndDetail<number[]>`), where `reason` is `release`, `cancel` or `destroy` (the host disconnected mid-drag,
 *   with no `input` or `change` after it) and `value` is the value the host holds as the drag ends.
 *
 * @remarks
 * `valuePrecision` formats the readout only. Committed values stay on the stepped model;
 * round or transform them in application code when needed. BEM classes live on the view;
 * the host never queries them.
 */
@customElement('rui-slider')
export class RuiSlider extends FormAssociatedElement {
	declare readonly [JSX_PROPS]?: RuiSliderProps;

	@prop({ type: String, defaultValue: 'single' }) variant: RuiSliderVariant;
	@prop({ type: String, defaultValue: 'horizontal' }) orientation: RuiSliderOrientation;
	@prop({ type: Array, reflect: true, defaultValue: [SLIDER_DEFAULT_VALUE], transform: numberArrayTransform })
	value: number[];
	@prop({ type: Number, defaultValue: 0 }) min: number;
	@prop({ type: Number, defaultValue: SLIDER_DEFAULT_MAX }) max: number;
	@prop({ type: Number, defaultValue: 1 }) step: number;
	@prop({ type: Number, attribute: 'value-precision', defaultValue: Number.NaN }) valuePrecision: number;
	@prop({ type: Number, defaultValue: 0 }) minDistance: number;
	@prop({ type: Boolean, attribute: 'read-only', reflect: true, defaultValue: false })
	readOnly: boolean;
	@prop({ type: String, defaultValue: '' })
	@bindTo([
		{ ref: 'label', bool: 'hidden', invert: true },
		{ ref: 'label', text: true },
	])
	label: string;
	@prop({ type: Boolean, attribute: 'show-value', defaultValue: false })
	@bindTo({ selector: '[data-default-value]', bool: 'hidden', invert: true })
	showValue: boolean;
	@prop({ type: Boolean, attribute: 'value-title', defaultValue: false }) valueTitle: boolean;

	@ref('root') rootTarget: HTMLElement | null;
	@ref('header') headerTarget: HTMLElement | null;
	@ref('label') labelTarget: HTMLElement | null;
	@ref('rangeTrack') rangeTrack: HTMLElement | null;
	@ref('value') valueTarget: HTMLElement | null;
	@ref('singleThumb') singleThumb: HTMLButtonElement | null;
	@ref('rangeMinThumb') rangeMinThumb: HTMLButtonElement | null;
	@ref('rangeMaxThumb') rangeMaxThumb: HTMLButtonElement | null;

	private activeThumb: RuiSliderThumb | null = null;
	/** Set from the press to the end of a pointer drag; a key pressed meanwhile must not end the drag. */
	private dragging = false;
	/** The value when the drag started, restored if the drag is cancelled. */
	private pressValues: number[] | null = null;

	constructor() {
		super();
		createPointerDragController(this, {
			getTarget: (): HTMLElement => this,
			getHandle: () => this.rangeTrack,
			canStart: () => !this.effectiveDisabled && !this.readOnly,
			onStart: (info) => this.startDrag(info),
			onMove: ({ event }) => this.dragTo(event),
			onEnd: (info) => this.endDrag(info),
		});
	}

	protected override onConnected(): void {
		this.adoptLegacyRangeAttributes();
		this.syncChrome();
		this.syncValues(this.currentValues());
		this.syncHostLabels();
		announceControlConnect(this);
	}

	/** A `<label for>` outside the field names each thumb; it may arrive after connect, so focus syncs it again. */
	@onEvent({ selector: '[data-thumb]', type: 'focusin' })
	syncHostLabels(): void {
		forwardHostLabels(this, this.querySelectorAll<HTMLElement>('[data-thumb]'));
	}

	protected override formValue(): FormValue {
		if (!this.name) {
			return null;
		}
		const values = this.currentValues();
		if (values.length === 2) {
			const data = new FormData();
			data.append(this.name, String(values[0]));
			data.append(`${this.name}-max`, String(values[1]));
			return data;
		}
		return String(values[0] ?? '');
	}

	protected override formState(): FormValue {
		return this.currentValues().join(',');
	}

	/**
	 * @remarks Autofill hands a range one string, which cannot carry both ends, so it
	 * is ignored; a saved state restores both. The authored range is adopted first, so a restore before the first
	 * update knows whether the host is a range.
	 */
	override formStateRestoreCallback(state: FormValue, mode: FormStateRestoreMode): void {
		this.adoptAuthoredAttributes();
		if (mode === 'autocomplete' && this.currentValues().length === 2) {
			return;
		}
		super.formStateRestoreCallback(state, mode);
	}

	protected override restoreFormState(state: FormValue): void {
		this.value = String(state)
			.split(',')
			.map(Number)
			.filter((entry) => Number.isFinite(entry));
		this.syncValues(this.currentValues());
	}

	/** @remarks `range-min` and `range-max` are not props, so a restore before the first update adopts them here too. */
	protected override adoptAuthoredAttributes(): void {
		super.adoptAuthoredAttributes();
		this.adoptLegacyRangeAttributes();
	}

	/** Reads authored `range-min` / `range-max` once when `value` is absent. */
	private adoptLegacyRangeAttributes(): void {
		if (this.hasAttribute('value')) {
			return;
		}

		const rangeMinAttr = this.getAttribute('range-min');
		const rangeMaxAttr = this.getAttribute('range-max');
		if (rangeMinAttr === null && rangeMaxAttr === null) {
			return;
		}

		const low = rangeMinAttr !== null ? Number(rangeMinAttr) : SLIDER_DEFAULT_RANGE_MIN;
		const high = rangeMaxAttr !== null ? Number(rangeMaxAttr) : SLIDER_DEFAULT_RANGE_MAX;
		this.value = [low, high];
	}

	@onUpdated([
		'value',
		'min',
		'max',
		'step',
		'valuePrecision',
		'minDistance',
		'variant',
		'orientation',
		'disabled',
		'readOnly',
		'effectiveDisabled',
		'label',
		'name',
		'showValue',
		'valueTitle',
	])
	onPropsUpdated(): void {
		if (this.activeThumb) {
			return;
		}

		this.syncChrome();
		this.syncValues(this.currentValues());
	}

	private get isRange(): boolean {
		return this.currentValues().length === 2;
	}

	private get isVertical(): boolean {
		return this.orientation === 'vertical';
	}

	private get numericRange() {
		return createNumericRange(this.min, this.max, this.step);
	}

	private get resolvedValuePrecision(): number {
		return resolveValuePrecision(this.step, this.valuePrecision);
	}

	private formatValue(value: number): string {
		return formatNumericValue(value, this.resolvedValuePrecision);
	}

	private formatValues(values: number[]): string {
		return formatSliderReadout(values, this.step, this.valuePrecision);
	}

	private get defaultValueTarget(): HTMLElement | null {
		return this.querySelector<HTMLElement>('[data-default-value]');
	}

	private thumbFor(id: RuiSliderThumb): HTMLButtonElement | null {
		if (id === 'value') {
			return this.singleThumb;
		}
		return id === 'min' ? this.rangeMinThumb : this.rangeMaxThumb;
	}

	private parseThumb(value: string | null): RuiSliderThumb | null {
		if (this.isRange) {
			return value === 'min' || value === 'max' ? value : null;
		}
		return value === 'value' ? value : null;
	}

	private constrainPair(low: number, high: number, active?: RuiSliderThumb): [number, number] {
		return constrainSliderPair(this.numericRange, low, high, this.minDistance, active);
	}

	/** The value as the host holds it: moves write it before any event fires. */
	private currentValues(): number[] {
		return resolveSliderValues({
			variant: this.variant,
			values: this.value,
			min: this.min,
			max: this.max,
			step: this.step,
			minDistance: this.minDistance,
		});
	}

	private reflectValues(values: number[]): void {
		const current = this.value;
		const sameLength = current.length === values.length;
		const aligned =
			sameLength && values.every((entry, index) => valuesAlignOnStep(current[index], entry, this.step));
		if (!aligned) {
			this.value = values;
		}
	}

	private syncValues(values: number[]): void {
		this.paint(values);
		this.reflectValues(values);
		const nextVariant: RuiSliderVariant = values.length >= 2 ? 'range' : 'single';
		if (this.variant !== nextVariant) {
			this.variant = nextVariant;
		}
	}

	private syncChrome(): void {
		this.syncRootChrome();
		this.syncThumbChrome();
	}

	private syncRootChrome(): void {
		const hasVisibleReadout = Boolean(this.valueTarget) && (!this.defaultValueTarget || this.showValue);
		this.rootTarget?.classList.toggle('rui-slider--single', !this.isRange);
		this.rootTarget?.classList.toggle('rui-slider--range', this.isRange);
		this.rootTarget?.classList.toggle('rui-slider--vertical', this.isVertical);
		this.headerTarget?.toggleAttribute('hidden', !this.label && !hasVisibleReadout);
	}

	private syncThumbChrome(): void {
		const tabindex = this.effectiveDisabled ? -1 : 0;
		const orientation = this.isVertical ? 'vertical' : 'horizontal';
		const rangeBounds = this.numericRange;
		for (const { id, label, visible } of this.getThumbChrome()) {
			const thumb = this.thumbFor(id);
			if (!thumb) continue;
			thumb.toggleAttribute('hidden', !visible);
			thumb.toggleAttribute('disabled', this.effectiveDisabled || !visible);
			thumb.setAttribute('tabindex', String(visible ? tabindex : -1));
			thumb.setAttribute('aria-label', label);
			thumb.setAttribute('aria-orientation', orientation);
			thumb.setAttribute('aria-valuemin', String(rangeBounds.lowerBound));
			thumb.setAttribute('aria-valuemax', String(rangeBounds.upperBound));
			thumb.setAttribute('aria-readonly', String(this.readOnly));
		}
	}

	private getThumbChrome(): Array<{ id: RuiSliderThumb; label: string; visible: boolean }> {
		const range = this.isRange;
		return [
			{ id: 'value', label: this.label || 'Value', visible: !range },
			{ id: 'min', label: this.label ? `${this.label} minimum` : 'Minimum value', visible: range },
			{ id: 'max', label: this.label ? `${this.label} maximum` : 'Maximum value', visible: range },
		];
	}

	private paint(values: number[]): void {
		const start = values[0];
		const end = values.length === 2 ? values[1] : values[0];
		const track = this.rangeTrack;
		const vars = sliderTrackCssVars(values, this.numericRange);

		for (const [name, value] of Object.entries(vars)) {
			track?.style.setProperty(name, value);
		}

		if (this.singleThumb) {
			this.singleThumb.setAttribute('aria-valuenow', String(start));
			this.singleThumb.setAttribute('aria-valuetext', this.formatValue(start));
		}
		if (this.rangeMinThumb) {
			this.rangeMinThumb.setAttribute('aria-valuenow', String(start));
			this.rangeMinThumb.setAttribute('aria-valuetext', this.formatValue(start));
			this.rangeMinThumb.setAttribute('aria-valuemax', String(end));
		}
		if (this.rangeMaxThumb) {
			this.rangeMaxThumb.setAttribute('aria-valuemin', String(start));
			this.rangeMaxThumb.setAttribute('aria-valuenow', String(end));
			this.rangeMaxThumb.setAttribute('aria-valuetext', this.formatValue(end));
		}

		if (this.valueTarget) {
			this.valueTarget.textContent = this.formatValues(values);
		}

		this.syncFormValue();
		this.syncValueTitle(values);
	}

	private syncValueTitle(values: number[]): void {
		const targets = [
			[this.rangeTrack, 'track'],
			[this.singleThumb, 'value'],
			[this.rangeMinThumb, 'min'],
			[this.rangeMaxThumb, 'max'],
		] as const;
		const titles = this.getValueTitles(values);
		for (const [target, key] of targets) {
			const title = titles[key];
			if (title) target?.setAttribute('title', title);
			else target?.removeAttribute('title');
		}
	}

	private getValueTitles(values: number[]): Partial<Record<'track' | RuiSliderThumb, string>> {
		if (!this.valueTitle) return {};
		if (values.length === 1) {
			const value = this.formatValue(values[0]);
			return { value };
		}
		const [low, high] = values;
		return {
			min: this.formatValue(low),
			max: this.formatValue(high),
			track: this.formatValues(values),
		};
	}

	private valueFromPointer(event: PointerEvent): number {
		const track = this.rangeTrack;
		if (!track) {
			return this.numericRange.lowerBound;
		}

		const rect = track.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) {
			return this.numericRange.lowerBound;
		}

		const ratio = this.isVertical
			? 1 - (event.clientY - rect.top) / rect.height
			: (isRtl(this) ? rect.right - event.clientX : event.clientX - rect.left) / rect.width;
		return this.numericRange.valueFromRatio(ratio);
	}

	private nearestThumb(next: number): RuiSliderThumb {
		if (!this.isRange) {
			return 'value';
		}
		const [low, high] = this.currentValues();
		return Math.abs(next - low) <= Math.abs(next - high) ? 'min' : 'max';
	}

	/**
	 * Write the dragged or stepped value, then dispatch `input` if it moved.
	 *
	 * @remarks A key on the other thumb of a range during a pointer drag leaves the dragged thumb under the pointer.
	 */
	private moveThumb(thumb: RuiSliderThumb, next: number): void {
		if (!this.dragging) {
			this.activeThumb = thumb;
		}
		const current = this.currentValues();
		const values = this.isRange
			? this.constrainPair(thumb === 'min' ? next : current[0], thumb === 'max' ? next : current[1], thumb)
			: [this.numericRange.clamp(next)];
		this.reflectValues(values);
		this.paint(values);
		if (values.join(',') !== current.join(',')) {
			emitInput(this);
		}
	}

	/**
	 * End a gesture: dispatch `change` when the user changed `value` during it.
	 *
	 * @remarks A key pressed during a pointer drag commits its own step and leaves the drag running.
	 */
	private commit(options: { changed: boolean }): void {
		const values = this.currentValues();
		if (!this.dragging) {
			this.pressValues = null;
			this.activeThumb = null;
		}
		this.syncValues(values);
		if (options.changed) {
			emitChange(this);
		}
	}

	/** Teardown mid-drag (the host disconnected): drop the drag state and tell nobody but `rui-drag-end`. */
	private clearDrag(): void {
		this.pressValues = null;
		this.activeThumb = null;
	}

	/** Cancel a drag: restore the value from the press and dispatch `input` without `change`. */
	private revert(): void {
		const restored = this.pressValues ?? this.currentValues();
		const dragged = this.currentValues().join(',');
		this.pressValues = null;
		this.activeThumb = null;
		this.syncValues(restored);
		if (restored.join(',') !== dragged) {
			emitInput(this);
		}
	}

	/** @remarks Props that changed mid-drag were skipped by `onPropsUpdated`, so the chrome is synced here. */
	private endDrag({ pointerId, reason }: PointerDragEnd): void {
		const before = this.pressValues ?? this.currentValues();
		const values = this.currentValues();
		this.dragging = false;
		this.rangeTrack?.removeAttribute('data-dragging');
		emitDragEnd(this, { pointerId, reason, before: [...before], value: [...values] });
		if (reason !== 'destroy') {
			this.syncChrome();
		}
		if (reason === 'release') {
			this.commit({ changed: before.join(',') !== values.join(',') });
		} else if (reason === 'cancel') {
			this.revert();
		} else {
			this.clearDrag();
		}
	}

	/** @remarks A `rui-drag-start` listener that disconnects the host ends the drag; the press jump is then skipped. */
	private startDrag({ event, pointerId }: PointerDragInfo): void {
		const thumbElement = (event.target as HTMLElement).closest<HTMLElement>('[data-thumb]');
		const fromThumb = this.parseThumb(thumbElement?.getAttribute('data-thumb') ?? null);
		const next = this.valueFromPointer(event);
		const thumb = fromThumb ?? this.nearestThumb(next);
		this.pressValues = this.currentValues();
		this.activeThumb = thumb;
		this.dragging = true;
		this.rangeTrack?.setAttribute('data-dragging', '');
		emitDragStart(this, { pointerId, value: [...this.pressValues] });
		if (!this.dragging) {
			return;
		}
		this.thumbFor(thumb)?.focus();
		if (!fromThumb) {
			this.moveThumb(thumb, next);
		}
		event.preventDefault();
	}

	/** @remarks `data-dragging` is set again on each move, so a track a re-render replaced mid-drag gets it too. */
	private dragTo(event: PointerEvent): void {
		if (!this.activeThumb) {
			return;
		}

		this.rangeTrack?.setAttribute('data-dragging', '');
		this.moveThumb(this.activeThumb, this.valueFromPointer(event));
	}

	@onEvent({ selector: '[data-thumb]', type: 'keydown' })
	onThumbKeydown(event: KeyboardEvent): void {
		if (this.effectiveDisabled || this.readOnly || event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}

		const thumbElement = (event.target as HTMLElement).closest<HTMLElement>('[data-thumb]');
		const thumb = this.parseThumb(thumbElement?.getAttribute('data-thumb') ?? null);
		if (!thumb) {
			return;
		}

		const values = this.currentValues();
		const current = thumb === 'max' ? values[values.length - 1] : values[0];
		const key = this.isVertical ? event.key : logicalArrowKey(event.key, this);
		const next = valueFromSliderKey(this.numericRange, current, key);
		if (next == null) {
			return;
		}

		event.preventDefault();
		this.moveThumb(thumb, next);
		this.commit({ changed: this.currentValues().join(',') !== values.join(',') });
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-slider': RuiSlider;
	}
}
