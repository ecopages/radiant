import { formatNumericValue, type NumericRange } from '@/lib/numeric-range';
import { createValueModel, readoutPrecision, type RuiValueSnap } from '@/lib/value-model';
import type { RuiValueScaleOption } from '@/lib/value-scale';

export const KNOB_START_ANGLE = 120;
export const KNOB_ARC_ANGLE = 300;
export const KNOB_DEFAULT_STROKE_WIDTH = 14;

const KNOB_GAP_MIDPOINT = KNOB_ARC_ANGLE + (360 - KNOB_ARC_ANGLE) / 2;

export type KnobRingGeometry = {
	startAngle: number;
	strokeWidth: number;
	radius: number;
	circumference: number;
	arcLength: number;
	progressLength: number;
	/** Set with an `origin`: the `stroke-dashoffset` that starts the filled arc there. */
	progressOffset?: number;
	/** The direction of the value in degrees, clockwise from the inline end. */
	angle: number;
	valueText: string;
};

/** The optional settings of a knob that change what it draws. */
export type KnobRingOptions = {
	scale?: RuiValueScaleOption | null;
	formatValue?: ((value: number) => string) | null;
	origin?: number;
	snap?: RuiValueSnap;
};

export function resolveKnobStrokeWidth(strokeWidth: number | undefined): number {
	return Math.min(100, Math.max(0, Number.isFinite(strokeWidth) ? Number(strokeWidth) : KNOB_DEFAULT_STROKE_WIDTH));
}

export function formatKnobValue(value: number, valuePrecision: number, template: string): string {
	return template.replace('{value}', formatNumericValue(value, valuePrecision));
}

export function createKnobRing(
	value: number,
	min: number,
	max: number,
	step: number,
	strokeWidth: number | undefined,
	valueTemplate: string,
	valuePrecision?: number,
	{ scale, formatValue, origin, snap }: KnobRingOptions = {},
): KnobRingGeometry {
	const { range, positionOf, originPosition } = createValueModel({ min, max, step, scale, snap });
	const resolvedStrokeWidth = resolveKnobStrokeWidth(strokeWidth);
	const radius = 50 - resolvedStrokeWidth / 2;
	const circumference = 2 * Math.PI * radius;
	const arcLength = (KNOB_ARC_ANGLE / 360) * circumference;
	const clamped = range.clamp(value);
	const position = positionOf(clamped);
	const from = originPosition(origin);

	return {
		startAngle: KNOB_START_ANGLE,
		strokeWidth: resolvedStrokeWidth,
		radius,
		circumference,
		arcLength,
		progressLength: Math.abs(position - (from ?? 0)) * arcLength,
		progressOffset: from === undefined ? undefined : -Math.min(from, position) * arcLength || 0,
		angle: KNOB_START_ANGLE + position * KNOB_ARC_ANGLE,
		valueText: formatValue
			? formatValue(clamped)
			: formatKnobValue(clamped, readoutPrecision(clamped, step, valuePrecision, snap, min), valueTemplate),
	};
}

/**
 * @remarks The inactive gap snaps to the nearest endpoint so pointer travel
 * through the gap cannot jump across the value range.
 */
export function knobValueFromPointer(
	clientX: number,
	clientY: number,
	rect: DOMRect,
	range: Pick<NumericRange, 'valueFromRatio'>,
): number | null {
	if (rect.width === 0 || rect.height === 0) {
		return null;
	}

	const pointerAngle =
		(Math.atan2(clientY - (rect.top + rect.height / 2), clientX - (rect.left + rect.width / 2)) * 180) / Math.PI;
	const alongArc = (pointerAngle - KNOB_START_ANGLE + 360) % 360;
	const clampedAlong = alongArc <= KNOB_ARC_ANGLE ? alongArc : alongArc <= KNOB_GAP_MIDPOINT ? KNOB_ARC_ANGLE : 0;
	return range.valueFromRatio(clampedAlong / KNOB_ARC_ANGLE);
}
