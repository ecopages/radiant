/** The bounds a `RuiValueScale` spreads over 0 to 1, `min` not above `max`. */
export type RuiValueRange = { min: number; max: number };

/**
 * How the values of a knob, slider or level meter are spread along it: a position is 0 at the start and 1 at the end.
 *
 * @remarks
 * The control hands its bounds to both methods, so one scale serves any range; a scale of fixed bounds can ignore
 * them. Both methods have to rise together and be the inverse of one another. A result that is not a finite number
 * is taken as linear.
 */
export interface RuiValueScale {
	toPosition(value: number, range: RuiValueRange): number;
	toValue(position: number, range: RuiValueRange): number;
}

/** A scale by name, as the `scale` attribute takes it, or one of your own. */
export type RuiValueScaleOption = 'linear' | 'log' | RuiValueScale;

/** The `scale` attribute takes a name; an object is a property only and is never written as an attribute. */
export const scaleTransform = {
	fromAttribute: (value: string | null) => (value ?? undefined) as RuiValueScaleOption | undefined,
	toAttribute: (scale: RuiValueScaleOption | undefined) => (typeof scale === 'string' ? scale : ''),
};

/** What `log` spreads a range as when it reaches zero, where a logarithm has no value. */
const NO_LOG_EXPONENT = 2;

const unit = (share: number): number => Math.min(1, Math.max(0, share));

/**
 * The position raised to `exponent`: above 1 gives the low end more room, below 1 the high end.
 *
 * @example
 * ```ts
 * powerScale(3).toValue(0.5, { min: 0, max: 8 }); // 1
 * ```
 */
export function powerScale(exponent: number): RuiValueScale {
	return {
		toPosition: (value, { min, max }) => (max > min ? unit((value - min) / (max - min)) ** (1 / exponent) : 0),
		toValue: (position, { min, max }) => min + unit(position) ** exponent * (max - min),
	};
}

const hasLog = ({ min, max }: RuiValueRange): boolean => min > 0 && max > min;
const noLog = powerScale(NO_LOG_EXPONENT);

/** Equal distances for equal ratios, such as for a frequency; `powerScale(2)` for a `min` of 0 or below. */
const LOG_SCALE: RuiValueScale = {
	toPosition: (value, range) =>
		hasLog(range)
			? unit(Math.log(Math.max(value, range.min) / range.min) / Math.log(range.max / range.min))
			: noLog.toPosition(value, range),
	toValue: (position, range) =>
		hasLog(range) ? range.min * (range.max / range.min) ** unit(position) : noLog.toValue(position, range),
};

/** `linear` is no scale, so that keys go by steps with it as without. */
const NAMED_SCALES: Readonly<Record<string, RuiValueScale>> = { log: LOG_SCALE };

/** The scale a `scale` option stands for; `undefined` when there is none or the name is unknown. */
export function resolveValueScale(scale: RuiValueScaleOption | null | undefined): RuiValueScale | undefined {
	if (typeof scale === 'string') {
		return NAMED_SCALES[scale];
	}
	return scale ?? undefined;
}
