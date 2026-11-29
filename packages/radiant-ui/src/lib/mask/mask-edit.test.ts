import { describe, expect, it } from 'vitest';
import { applyMaskEdit } from './mask-edit';

describe('applyMaskEdit typing the fixed text of a prefix', () => {
	it.each([
		{ mask: '+{7} 000', typed: '7', shown: '+7' },
		{ mask: '+{7} 000', typed: '+', shown: '+' },
		{ mask: '{AB}-00', typed: 'A', shown: 'AB' },
	])('shows $shown for $typed typed into an empty $mask', ({ mask, typed, shown }) => {
		expect(applyMaskEdit({ raw: typed, caret: typed.length, insertion: true }, mask)).toEqual({
			value: shown,
			caret: shown.length,
		});
	});

	it('keeps reading after the prefix it showed', () => {
		expect(applyMaskEdit({ raw: '+71', caret: 3, insertion: true }, '+{7} 000')).toEqual({
			value: '+7 1',
			caret: '+7 1'.length,
		});
		expect(applyMaskEdit({ raw: 'AB1', caret: 3, insertion: true }, '{AB}-00')).toEqual({
			value: 'AB-1',
			caret: 'AB-1'.length,
		});
	});

	it('reads a slot digit equal to the prefix character as a digit after the prefix', () => {
		expect(applyMaskEdit({ raw: '+77', caret: 3, insertion: true }, '+{7} 000')).toEqual({
			value: '+7 7',
			caret: '+7 7'.length,
		});
		expect(applyMaskEdit({ raw: '+7 777', caret: 6, insertion: true }, '+{7} 000')).toEqual({
			value: '+7 777',
			caret: '+7 777'.length,
		});
	});

	it('does not show a prefix for a character that is neither the prefix nor a slot character', () => {
		expect(applyMaskEdit({ raw: 'x', caret: 1, insertion: true }, '+{7} 000')).toEqual({ value: '', caret: 0 });
	});

	it('does not put a prefix back after a deletion, so Backspace clears the field', () => {
		let value = '+7 123';
		const steps: string[] = [];
		while (value) {
			const raw = value.slice(0, -1);
			const result = applyMaskEdit(
				{ raw, caret: raw.length, deletion: { direction: 'backward', previous: value } },
				'+{7} 000',
			);
			steps.push(result.value);
			expect(result.value.length).toBeLessThan(value.length);
			value = result.value;
		}
		expect(steps.at(-1)).toBe('');
		expect(steps).toContain('+7 1');
	});

	it('clears the field from the shown prefix on Backspace', () => {
		expect(
			applyMaskEdit({ raw: '+', caret: 1, deletion: { direction: 'backward', previous: '+7' } }, '+{7} 000'),
		).toEqual({ value: '', caret: 0 });
		expect(
			applyMaskEdit({ raw: 'A', caret: 1, deletion: { direction: 'backward', previous: 'AB' } }, '{AB}-00'),
		).toEqual({ value: '', caret: 0 });
	});

	it.each([
		{ raw: '+7 123', shown: '+7 123' },
		{ raw: '7 123', shown: '+7 123' },
		{ raw: '123', shown: '+7 123' },
		{ raw: '+7123', shown: '+7 123' },
	])('formats a pasted $raw as $shown', ({ raw, shown }) => {
		expect(applyMaskEdit({ raw, caret: raw.length, insertion: true }, '+{7} 000')).toEqual({
			value: shown,
			caret: shown.length,
		});
	});
});

describe('applyMaskEdit when a deletion changes nothing', () => {
	it('keeps the caret where the edit left it for a Backspace over a literal with no slot before it', () => {
		expect(
			applyMaskEdit(
				{ raw: '+79', caret: 2, deletion: { direction: 'backward', previous: '+7(9' } },
				'+{7}(000)000-00-00',
			),
		).toEqual({ value: '+7(9', caret: 2 });
	});

	it('keeps the caret where the edit left it for a Backspace over the fixed text', () => {
		expect(
			applyMaskEdit(
				{ raw: '+(9', caret: 1, deletion: { direction: 'backward', previous: '+7(9' } },
				'+{7}(000)000-00-00',
			),
		).toEqual({ value: '+7(9', caret: 1 });
	});
});
