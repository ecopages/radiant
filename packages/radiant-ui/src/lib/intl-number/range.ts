/**
 * Snap `value` to the nearest step within `[min, max]`.
 *
 * @remarks
 * The result is always on the step grid, which starts at `min`, so a `max` that is off the grid yields the
 * largest step below it: `snapToStep(10, 0, 10, 3)` is `9`. A native number input with the same `min`, `max`
 * and `step` accepts the result.
 *
 * When `min` is non-finite (NumberField default `-Infinity`), use `0` as the
 * step origin. `Math.round((value - (-Infinity)) / step)` is `NaN` and would
 * collapse every stepper commit to an invalid number.
 *
 * @example
 * ```ts
 * snapToStep(7, 0, 100, 5); // 5
 * ```
 */
export function snapToStep(value: number, min: number, max: number, step: number): number {
	if (!Number.isFinite(value)) {
		return Number.isFinite(min) ? min : 0;
	}

	if (!Number.isFinite(step) || step === 0) {
		return clampToRange(value, min, max);
	}

	const origin = Number.isFinite(min) ? min : 0;
	const stepped = Math.round((value - origin) / step) * step + origin;
	if (Number.isFinite(max) && stepped > max) {
		return clampToRange(Math.floor((max - origin) / step + STEP_TOLERANCE) * step + origin, min, max);
	}
	return clampToRange(stepped, min, max);
}

/** Absorbs the binary rounding of a quotient such as `0.3 / 0.1`, which is just under `3`. */
const STEP_TOLERANCE = 1e-9;

function clampToRange(value: number, min: number, max: number): number {
	let next = value;
	if (Number.isFinite(min)) {
		next = Math.max(min, next);
	}
	if (Number.isFinite(max)) {
		next = Math.min(max, next);
	}
	return next;
}

/**
 * Whether `value` lies in `[min, max]`.
 */
export function isWithinRange(value: number, min: number, max: number): boolean {
	return value >= min && value <= max;
}

/**
 * Whether `value` sits on a step counted from `min`, or from 0 when `min` is not finite.
 *
 * @example
 * ```ts
 * isOnStep(15, 0, 5); // true
 * ```
 */
export function isOnStep(value: number, min: number, step: number): boolean {
	const origin = Number.isFinite(min) ? min : 0;
	return (
		Math.abs((value - origin) % step) < Number.EPSILON ||
		Math.abs(((value - origin) % step) - step) < Number.EPSILON
	);
}
