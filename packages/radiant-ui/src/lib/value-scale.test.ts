import { describe, expect, it } from 'vitest';
import { powerScale, resolveValueScale } from './value-scale';

const range = { min: 20, max: 20_000 };
const log = resolveValueScale('log')!;

describe('value scales', () => {
	it.each([
		['straight', powerScale(1), 10_010],
		['power', powerScale(2), 5015],
		['log', log, Math.sqrt(20 * 20_000)],
	])('%s spreads the range and finds its way back', (_, scale, middle) => {
		expect(scale.toValue(0, range)).toBeCloseTo(20);
		expect(scale.toValue(1, range)).toBeCloseTo(20_000);
		expect(scale.toValue(0.5, range)).toBeCloseTo(middle);
		expect(scale.toPosition(middle, range)).toBeCloseTo(0.5);
	});

	it.each([
		[{ min: 0, max: 100 }, 25],
		[{ min: -50, max: 50 }, -25],
	])('spreads %o, which has no logarithm, as powerScale(2)', (noLog, middle) => {
		expect(log.toValue(0.5, noLog)).toBe(middle);
		expect(log.toPosition(middle, noLog)).toBe(0.5);
		expect([log.toPosition(noLog.min - 1, noLog), log.toPosition(noLog.max + 1, noLog)]).toEqual([0, 1]);
		expect(log.toValue(-1, noLog)).toBe(noLog.min);
	});

	it('keeps a value below the range at its start', () => {
		expect(log.toPosition(0, range)).toBe(0);
		expect(log.toPosition(-5, range)).toBe(0);
	});

	it('reads linear as no scale', () => {
		expect(resolveValueScale('linear')).toBeUndefined();
	});

	it('knows no scale by another name', () => {
		expect(resolveValueScale('cubic' as 'log')).toBeUndefined();
	});
});
