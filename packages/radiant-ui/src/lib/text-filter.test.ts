import { describe, expect, it } from 'vitest';
import { textContains, textStartsWith } from './text-filter';

describe('textContains', () => {
	it('matches case-insensitively by default', () => {
		expect(textContains('California', 'forn')).toBe(true);
		expect(textContains('California', 'FORN')).toBe(true);
	});

	it('returns true for empty query', () => {
		expect(textContains('California', '')).toBe(true);
	});

	it('supports case-sensitive mode', () => {
		expect(textContains('California', 'forn', 'case')).toBe(true);
		expect(textContains('California', 'FORN', 'case')).toBe(false);
	});
});

describe('textStartsWith', () => {
	it('ignores case and accents by default and honours the sensitivity', () => {
		expect(textStartsWith('Österreich', 'oster')).toBe(true);
		expect(textStartsWith('Österreich', 'reich')).toBe(false);
		expect(textStartsWith('Österreich', 'oster', 'accent')).toBe(false);
		expect(textStartsWith('Österreich', 'öster', 'case')).toBe(false);
	});
});
