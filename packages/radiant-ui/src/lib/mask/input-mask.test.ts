import { describe, expect, it } from 'vitest';
import {
	applyInputMask,
	extractMaskInput,
	extractUnmaskedValue,
	formatUnmaskedValue,
	formatWithMask,
	maskToPlaceholder,
	parseMaskPattern,
	readMaskInput,
} from './input-mask';

describe('parseMaskPattern', () => {
	it('parses fixed segments and digit slots', () => {
		const tokens = parseMaskPattern('+{7}(000)000-00-00');
		expect(tokens.filter((token) => token.type === 'input')).toHaveLength(10);
		expect(tokens.find((token) => token.type === 'fixed')).toEqual({ type: 'fixed', value: '7' });
	});

	it('parses optional sections', () => {
		const tokens = parseMaskPattern('0[00]');
		expect(tokens).toEqual([
			{ type: 'input', definition: '0', kind: 'digit', optional: false },
			{ type: 'input', definition: '0', kind: 'digit', optional: true },
			{ type: 'input', definition: '0', kind: 'digit', optional: true },
		]);
	});

	it('parses escaped literals', () => {
		const tokens = parseMaskPattern('\\0');
		expect(tokens).toEqual([{ type: 'literal', value: '0' }]);
	});
});

describe('applyInputMask', () => {
	it('formats a Russian phone number', () => {
		expect(applyInputMask('9123456789', '+{7}(000)000-00-00')).toBe('+7(912)345-67-89');
	});

	it('returns empty for no digits', () => {
		expect(applyInputMask('', '+{7}(000)000-00-00')).toBe('');
	});

	it('ignores the fixed country code when reformatting', () => {
		expect(applyInputMask('+7(912)345-67-897', '+{7}(000)000-00-00')).toBe('+7(912)345-67-89');
		expect(applyInputMask('+7(777)777-77-777', '+{7}(000)000-00-00')).toBe('+7(777)777-77-77');
	});

	it('starts formatting from the first user digit', () => {
		expect(applyInputMask('9', '+{7}(000)000-00-00')).toBe('+7(9');
	});

	it('shows only the matched part of a typed fixed prefix', () => {
		expect(applyInputMask('A', '{AB}-00')).toBe('A');
	});
});

describe('maskToPlaceholder', () => {
	it('replaces digit slots with underscores', () => {
		expect(maskToPlaceholder('+{7}(000)000-00-00')).toBe('+7(___)___-__-__');
	});
});

describe('formatWithMask', () => {
	it('formats IMask digit slots', () => {
		const tokens = parseMaskPattern('00/00/0000');
		expect(formatWithMask('08212002', tokens)).toBe('08/21/2002');
	});
});

describe('extractMaskInput', () => {
	it('keeps a generated literal out of an empty optional slot', () => {
		expect(extractMaskInput('15', parseMaskPattern('0[0]5*'))).toBe('1');
	});

	it('returns the slot characters only, so the fixed text of an infix mask is not part of it', () => {
		const tokens = parseMaskPattern('0{5}0');
		expect(extractMaskInput('152', tokens)).toBe('12');
		expect(formatWithMask('152', tokens)).toBe('155');
	});
});

describe('extractUnmaskedValue and formatUnmaskedValue', () => {
	it.each([
		{ name: 'fixed prefix', mask: '+{7} 000', display: '+7 123', unmasked: '7123' },
		{ name: 'fixed prefix, partial', mask: '+{7} 000', display: '+7 1', unmasked: '71' },
		{ name: 'infix fixed text', mask: '0{5}0', display: '152', unmasked: '152' },
		{ name: 'fixed text before a literal', mask: '{AB}-00', display: 'AB-12', unmasked: 'AB12' },
		{ name: 'part of a fixed prefix', mask: '{AB}-00', display: 'A', unmasked: 'A' },
		{ name: 'fixed prefix with no slots filled', mask: '{AB}-00', display: 'AB', unmasked: 'AB' },
		{ name: 'skipped optional slot before fixed text', mask: '[0]{AB}-00', display: 'AB-12', unmasked: 'AB12' },
		{ name: 'empty', mask: '{AB}-00', display: '', unmasked: '' },
		{ name: 'optional section absent', mask: '000[-00]', display: '123', unmasked: '123' },
		{ name: 'optional section present', mask: '000[-00]', display: '123-45', unmasked: '12345' },
	])('round-trips $name: $mask, "$display" and "$unmasked"', ({ mask, display, unmasked }) => {
		const tokens = parseMaskPattern(mask);
		expect(extractUnmaskedValue(display, tokens)).toBe(unmasked);
		expect(formatUnmaskedValue(unmasked, tokens)).toBe(display);
		expect(formatUnmaskedValue(extractUnmaskedValue(display, tokens), tokens)).toBe(display);
	});

	it('shows the fixed text of a value that does not carry it', () => {
		expect(formatUnmaskedValue('123', parseMaskPattern('+{7} 000'))).toBe('+7 123');
	});
});

describe('applyInputMask', () => {
	it('keeps every slot character when one is inserted in the middle', () => {
		expect(applyInputMask('(5595) 123-4567', '(000) 000-0000')).toBe('(559) 512-3456');
	});

	it('skips characters that fit no slot instead of stopping at them', () => {
		expect(applyInputMask('555-123-4567', '(000) 000-0000')).toBe('(555) 123-4567');
		expect(applyInputMask('5551234567999', '(000) 000-0000')).toBe('(555) 123-4567');
	});

	it('takes the definitions it is given', () => {
		expect(applyInputMask('G1A2B34', 'XX-00', { X: /[A-F]/ })).toBe('AB-34');
	});

	it('shows an optional literal only when the optional section is entered', () => {
		expect(applyInputMask('123', '000[-00]')).toBe('123');
		expect(applyInputMask('1234', '000[-00]')).toBe('123-4');
	});

	it('accepts the explicitly typed start of an optional section', () => {
		expect(applyInputMask('123-', '000[-00]')).toBe('123-');
	});
});

describe('definitions given as a RegExp with a g or y flag', () => {
	it.each(['g', 'y', 'gy'])('does not keep lastIndex between characters for the %s flag', (flags) => {
		const definitions = { X: new RegExp('[A-F]', flags) };
		const tokens = parseMaskPattern('XX-00', definitions);
		expect(readMaskInput('AB', tokens)).toBe('AB');
		expect(applyInputMask('ABCDEF', 'XX-00', definitions)).toBe('AB-');
		expect(applyInputMask('AB12', 'XX-00', definitions)).toBe('AB-12');
		expect(extractMaskInput('AB-12', tokens)).toBe('AB12');
		expect(formatWithMask('AB12', tokens)).toBe('AB-12');
	});

	it('leaves the RegExp the caller passed untouched', () => {
		const pattern = /[A-F]/g;
		applyInputMask('AB', 'XX', { X: pattern });
		expect(pattern.lastIndex).toBe(0);
		expect(pattern.flags).toBe('g');
	});
});

describe('reading raw text with an optional slot that does not fit', () => {
	it('skips the optional slot and fills the next slot, as formatWithMask does', () => {
		const tokens = parseMaskPattern('0[a]0');
		expect(readMaskInput('12', tokens)).toBe('12');
		expect(applyInputMask('12', '0[a]0')).toBe('12');
		expect(formatWithMask('12', tokens)).toBe('12');
	});

	it('still fills the optional slot when it fits', () => {
		expect(applyInputMask('1a2', '0[a]0')).toBe('1a2');
		expect(applyInputMask('1-a2', '0[a]0')).toBe('1a2');
	});

	it('reads past a separator the pattern does not show for an optional section', () => {
		expect(applyInputMask('123 45', '000[-00]')).toBe('123-45');
		expect(applyInputMask('123', '000[-00]')).toBe('123');
	});
});

describe('fixed text that matches a slot character', () => {
	const tokens = parseMaskPattern('+{7} 000');

	it('reads the fixed text of a value that carries it and does not read it twice', () => {
		expect(readMaskInput('+7 777', tokens)).toBe('777');
		expect(readMaskInput('7777', tokens)).toBe('777');
	});
});

describe('applyInputMask where an optional section meets a later token', () => {
	it.each([
		{ mask: '0[a]0', raw: '12a', shown: '12' },
		{ mask: '0[a]0', raw: '1-a2', shown: '1a2' },
		{ mask: '[0]{AB}-00', raw: 'AB1', shown: 'AB-1' },
		{ mask: '[0]{AB}-00', raw: '1AB1', shown: '1AB-1' },
		{ mask: '{17}-00', raw: '1-9', shown: '17-9' },
		{ mask: '{17}-00', raw: '17-9', shown: '17-9' },
		{ mask: '[{7}]00', raw: '71', shown: '71' },
		{ mask: '000[-00]', raw: '123 45', shown: '123-45' },
	])('shows $shown for $raw with $mask', ({ mask, raw, shown }) => {
		expect(applyInputMask(raw, mask)).toBe(shown);
	});
});

describe('a long optional section', () => {
	it('reads a display value without exhausting the stack', () => {
		const tokens = parseMaskPattern(`0[${'0'.repeat(10_000)}]`);
		expect(extractMaskInput('1', tokens)).toBe('1');
		expect(extractMaskInput(`1${'2'.repeat(9_999)}`, tokens)).toBe(`1${'2'.repeat(9_999)}`);
	});
});

describe('formatUnmaskedValue with partly typed optional fixed text', () => {
	it('keeps the typed part after a filled slot', () => {
		const tokens = parseMaskPattern('0[{AB}]00');
		expect(extractUnmaskedValue('1A', tokens)).toBe('1A');
		expect(formatUnmaskedValue('1A', tokens)).toBe('1A');
	});
});

/** A digit definition that counts the characters it is asked about. */
function countingDigit(): { definitions: { '0': RegExp }; calls: () => number } {
	const digit = /\d/;
	let count = 0;
	const test = digit.test.bind(digit);
	digit.test = (value: string) => {
		count += 1;
		return test(value);
	};
	return { definitions: { '0': digit }, calls: () => count };
}

describe('matching a display value with a separator the pattern does not know', () => {
	it('does not search every alignment of the optional slots for it', () => {
		const { definitions, calls } = countingDigit();
		const digits = 300;
		const tokens = parseMaskPattern(`0[${'0'.repeat(600)}]/00`, definitions);
		const masked = `${'1'.repeat(digits)}-34`;
		const before = calls();
		expect(extractMaskInput(masked, tokens)).toBe(`${'1'.repeat(digits)}34`);
		expect(calls() - before).toBeLessThan(masked.length * 20);
	});
});

describe('matching a fixed-width display value', () => {
	it('visits each token once', () => {
		const slots = 2_000;
		const tokens = parseMaskPattern('0'.repeat(slots));
		let reads = 0;
		const counted = new Proxy(tokens, {
			get(target, key, receiver) {
				if (typeof key === 'string' && /^\d+$/.test(key)) reads += 1;
				return Reflect.get(target, key, receiver);
			},
		});
		expect(extractMaskInput('1'.repeat(slots), counted)).toBe('1'.repeat(slots));
		expect(reads).toBeLessThan(slots * 10);
	});
});

describe('applyInputMask reading fixed text after a partly typed optional fixed text', () => {
	it.each([
		{ raw: '1ACD', shown: '1ABCD' },
		{ raw: '1ABCD', shown: '1ABCD' },
		{ raw: '1AB', shown: '1AB' },
		{ raw: '1A', shown: '1A' },
	])('shows $shown for $raw', ({ raw, shown }) => {
		expect(applyInputMask(raw, '0[{AB}][{CD}]00')).toBe(shown);
	});
});

describe('matching a display value with many distinct literals', () => {
	it('checks each character against the pattern once', () => {
		const count = 4_000;
		const literals = Array.from({ length: count }, (_, index) => String.fromCodePoint(0x4e00 + index));
		const tokens = parseMaskPattern(`0[0]${literals.join('')}0`);
		let reads = 0;
		const counted = new Proxy(tokens, {
			get(target, key, receiver) {
				if (typeof key === 'string' && /^\d+$/.test(key)) reads += 1;
				return Reflect.get(target, key, receiver);
			},
		});
		expect(extractMaskInput(`1${literals.join('')}2`, counted)).toBe('12');
		expect(reads).toBeLessThan(count * 20);
	});
});
