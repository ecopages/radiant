/**
 * Snap `value` to the nearest step within `[min, max]`.
 *
 * @remarks
 * The result is always on the step grid, which starts at `min`, so a `max` that is off the grid yields the
 * largest step below it: `snapToStep(10, 0, 10, 3)` is `9`. Grid points are rounded to the decimals of `step` and
 * `min`, so `0.1 * 3` is `0.3`, not `0.30000000000000004`. A native number input with the same `min`, `max` and
 * `step` accepts the result.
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
	const digits = Math.min(MAX_DECIMALS, Math.max(decimalPlaces(step), decimalPlaces(origin)));
	const gridPoint = (index: number) => Number((index * step + origin).toFixed(digits));

	const stepped = gridPoint(Math.round((value - origin) / step));
	if (Number.isFinite(max) && stepped > max) {
		let index = Math.floor((max - origin) / step);
		while (gridPoint(index + 1) <= max) {
			index += 1;
		}
		while (gridPoint(index) > max) {
			index -= 1;
		}
		return clampToRange(gridPoint(index), min, max);
	}
	return clampToRange(stepped, min, max);
}

/** The most decimals `toFixed` accepts. */
const MAX_DECIMALS = 100;

/** Decimal places in the shortest representation of `n`, so `0.25` has 2 and `1e-16` has 16. */
function decimalPlaces(n: number): number {
	const match = Math.abs(n)
		.toString()
		.match(/(?:\.(\d+))?(?:e([+-]?\d+))?$/);
	const decimals = match?.[1]?.length ?? 0;
	const exponent = match?.[2] ? Number(match[2]) : 0;
	return Math.max(0, decimals - exponent);
}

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
