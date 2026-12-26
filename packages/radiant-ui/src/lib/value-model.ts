import {
	createNumericRange,
	fractionDigitsFromStep,
	resolveValuePrecision,
	SLIDER_PAGE_STEP_MULTIPLIER,
	valueFromSliderKey,
	type NumericRange,
} from './numeric-range';
import { resolveValueScale, type RuiValueScaleOption } from './value-scale';

/**
 * When a value goes to a step: `always`, or only on `input`, so that a given value between two steps stays as it is
 * until somebody moves it.
 */
export type RuiValueSnap = 'always' | 'input';

export type ValueModelOptions = {
	min: number;
	max: number;
	step: number;
	scale?: RuiValueScaleOption | null;
	snap?: RuiValueSnap;
};

/** The arithmetic `rui-knob` and `rui-slider` share. */
export type ValueModel = {
	/** The bounds; its `clamp` gives a value as the control holds it. */
	range: NumericRange;
	/** Where `value` sits, from 0 to 1. */
	positionOf: (value: number) => number;
	/** Where a fill that starts at `origin` begins, clamped to the bounds; `undefined` without one. */
	originPosition: (origin: number | undefined) => number | undefined;
	/** The value on a step at `position`. */
	valueAt: (position: number) => number;
	/**
	 * The value a key moves to from `current`; `undefined` for a key that is not a slider key. `fine` takes a tenth of
	 * an arrow's way on a scale, still at least one step.
	 */
	valueForKey: (current: number, key: string, fine?: boolean) => number | undefined;
	/** What a relative drag that found `before` sets at `position`. */
	dragged: (before: number, position: number) => number;
};

/** The share of a scale an arrow key goes. */
const KEY_SHARE = 0.01;

const KEY_STEPS: Readonly<Record<string, number>> = {
	ArrowRight: 1,
	ArrowUp: 1,
	PageUp: SLIDER_PAGE_STEP_MULTIPLIER,
	ArrowLeft: -1,
	ArrowDown: -1,
	PageDown: -SLIDER_PAGE_STEP_MULTIPLIER,
};

const unit = (position: number): number => Math.min(1, Math.max(0, position));

/**
 * The fraction digits of a readout.
 *
 * @remarks
 * A value kept between two steps is written in full, so what is read is what a form submits. One on a step has the
 * digits of the step and of `min`, which the steps count from, whatever float noise it carries.
 */
export function readoutPrecision(
	value: number,
	step: number,
	valuePrecision?: number,
	snap?: RuiValueSnap,
	min = 0,
): number {
	const precision = resolveValuePrecision(step, valuePrecision);
	const isKept = snap === 'input' && !(typeof valuePrecision === 'number' && valuePrecision >= 0);
	if (!isKept) return precision;
	const ticks = (value - min) / step;
	const written = Math.abs(ticks - Math.round(ticks)) < 1e-9 ? min : value;
	return Math.max(precision, fractionDigitsFromStep(Math.abs(Number(written.toPrecision(12)))));
}

export function createValueModel({ min, max, step, scale, snap }: ValueModelOptions): ValueModel {
	const snapped = createNumericRange(min, max, step);
	const bounds = { min: snapped.lowerBound, max: snapped.upperBound };
	const bounded = (value: number): number =>
		Number.isFinite(value) ? Math.min(bounds.max, Math.max(bounds.min, value)) : bounds.min;
	const keeps = snap === 'input';
	const linear = (value: number): number =>
		bounds.max === bounds.min ? 0 : (bounded(value) - bounds.min) / (bounds.max - bounds.min);
	const range: NumericRange = keeps ? { ...snapped, clamp: bounded, ratioFor: linear } : snapped;
	const spread = resolveValueScale(scale);

	const place = (value: number): number => {
		const position = spread?.toPosition(value, bounds);
		return position !== undefined && Number.isFinite(position) ? unit(position) : linear(value);
	};
	const positionOf = (value: number): number => place(range.clamp(value));
	const originPosition = (origin: number | undefined): number | undefined =>
		origin === undefined || !Number.isFinite(origin) ? undefined : place(bounded(origin));
	const valueAt = (position: number): number => {
		const value = spread?.toValue(unit(position), bounds);
		return value !== undefined && Number.isFinite(value) ? snapped.clamp(value) : snapped.valueFromRatio(position);
	};

	/** The step a key counts from, so that from between two steps it goes to the next one and not past it. */
	const stepBefore = (current: number, direction: number): number => {
		const near = snapped.clamp(current);
		/* Float noise does not put a value between two steps. */
		const off = near - current;
		const isPast = Math.abs(off) > snapped.step * 1e-9 && Math.sign(off) === direction;
		return isPast ? near - direction * snapped.step : near;
	};

	/** @remarks Where a scale is flat, a small move on it rounds to no move at all, so it goes one step. */
	const valueForKey = (current: number, key: string, fine?: boolean): number | undefined => {
		const steps = KEY_STEPS[key];
		if (steps === undefined) {
			return valueFromSliderKey(snapped, current, key);
		}
		const from = keeps ? stepBefore(current, Math.sign(steps)) : current;
		if (!spread) {
			return valueFromSliderKey(snapped, from, key);
		}
		const share = fine && Math.abs(steps) === 1 ? KEY_SHARE / 10 : KEY_SHARE;
		const next = valueAt(positionOf(current) + steps * share);
		return Math.sign(next - current) === Math.sign(steps)
			? next
			: snapped.clamp(from + Math.sign(steps) * snapped.step);
	};

	/** @remarks A kept value stays until the pointer is a step away from it, or at an end of the range. */
	const dragged = (before: number, position: number): number => {
		const next = valueAt(position);
		const isStill = Math.abs(next - before) < snapped.step * (1 - 1e-6);
		return keeps && isStill && next !== bounds.min && next !== bounds.max ? before : next;
	};

	return { range, positionOf, originPosition, valueAt, valueForKey, dragged };
}
