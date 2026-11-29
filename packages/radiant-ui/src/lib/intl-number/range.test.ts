import { describe, expect, test } from 'vitest';
import { snapToStep } from './range';

describe('snapToStep', () => {
	test('snaps within a finite range', () => {
		expect(snapToStep(4.6, 0, 10, 1)).toBe(5);
		expect(snapToStep(-1, 0, 10, 1)).toBe(0);
		expect(snapToStep(12, 0, 10, 1)).toBe(10);
	});

	test('uses 0 as step origin when min is -Infinity', () => {
		expect(snapToStep(4001, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, 1)).toBe(4001);
		expect(snapToStep(1, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, 1)).toBe(1);
	});

	test('does not produce NaN for unbounded NumberField defaults', () => {
		const next = snapToStep(3 + 1, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, 1);
		expect(Number.isFinite(next)).toBe(true);
		expect(next).toBe(4);
	});

	test('stays on the step grid when the maximum is off it', () => {
		expect(snapToStep(10, 0, 10, 3)).toBe(9);
		expect(snapToStep(12, 0, 10, 3)).toBe(9);
		expect(snapToStep(9.4, 0, 10, 3)).toBe(9);
		expect(snapToStep(0.95, 0.1, 0.9, 0.3)).toBeCloseTo(0.7);
	});

	test('keeps a maximum that lies on the step grid', () => {
		expect(snapToStep(10, 0, 9, 3)).toBe(9);
		expect(snapToStep(1, 0, 1, 0.1)).toBeCloseTo(1);
		expect(snapToStep(0.3, 0, 0.3, 0.1)).toBeCloseTo(0.3);
	});

	test('stays on the step grid below a maximum with no minimum', () => {
		expect(snapToStep(10, Number.NEGATIVE_INFINITY, 10, 3)).toBe(9);
	});

	test('never returns more than the maximum, whatever the float noise', () => {
		expect(snapToStep(0.3, 0, 0.3, 0.1)).toBeLessThanOrEqual(0.3);
		expect(snapToStep(0.3, 0, 0.3, 0.1)).toBeCloseTo(0.3);
	});

	test('returns exact grid values for decimal steps', () => {
		expect(snapToStep(0.4, 0, 0.35, 0.1)).toBe(0.3);
		expect(snapToStep(0.3, 0, 0.3, 0.1)).toBe(0.3);
		expect(snapToStep(0.7, 0.1, 1, 0.3)).toBe(0.7);
	});

	test('does not round a grid point above a fractional maximum', () => {
		expect(snapToStep(1_000_000_000, 0, 999_999_999.5, 1_000_000_000)).toBe(0);
	});

	test('keeps the decimals of a negative minimum and of a tiny step', () => {
		expect(snapToStep(0.9, -0.25, 2, 1)).toBe(0.75);
		expect(snapToStep(1e-16, 0, 1, 1e-16)).toBe(1e-16);
	});

	test('returns the highest grid point when the quotient of the maximum rounds up', () => {
		expect(snapToStep(0.9, 0, 0.8999999999999999, 0.3)).toBe(0.6);
	});
});
