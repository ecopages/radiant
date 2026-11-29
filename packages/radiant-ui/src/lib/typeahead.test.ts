import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTypeahead, isTypeaheadKey } from './typeahead';

const COUNTRIES = ['Spain', 'Sweden', 'Switzerland', 'Österreich', 'Portugal'];

describe('createTypeahead', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('moves a first character to the next item that starts with it', () => {
		const typeahead = createTypeahead();
		expect(typeahead.match('s', COUNTRIES, 0)).toBe(1);
	});

	it('matches a prefix typed quickly and keeps the current item while it matches', () => {
		const typeahead = createTypeahead();
		expect(typeahead.match('s', COUNTRIES, 0)).toBe(1);
		vi.advanceTimersByTime(200);
		expect(typeahead.match('w', COUNTRIES, 1)).toBe(1);
		vi.advanceTimersByTime(200);
		expect(typeahead.match('i', COUNTRIES, 1)).toBe(2);
	});

	it('cycles through the items starting with one repeated character, and wraps', () => {
		const typeahead = createTypeahead();
		expect(typeahead.match('s', COUNTRIES, 0)).toBe(1);
		vi.advanceTimersByTime(100);
		expect(typeahead.match('s', COUNTRIES, 1)).toBe(2);
		vi.advanceTimersByTime(100);
		expect(typeahead.match('S', COUNTRIES, 2)).toBe(0);
	});

	it('starts a new query after the timeout', () => {
		const typeahead = createTypeahead({ timeout: 300 });
		expect(typeahead.match('s', COUNTRIES, -1)).toBe(0);
		vi.advanceTimersByTime(301);
		expect(typeahead.match('p', COUNTRIES, 0)).toBe(4);
	});

	it('ignores case and accents', () => {
		const typeahead = createTypeahead();
		expect(typeahead.match('O', COUNTRIES, 0)).toBe(3);
	});

	it('returns -1 when nothing matches, and for an empty collection', () => {
		expect(createTypeahead().match('x', COUNTRIES, 0)).toBe(-1);
		expect(createTypeahead().match('s', [], -1)).toBe(-1);
	});

	it('matches labels with combining accents and cycles a repeated capital sigma', () => {
		expect(createTypeahead().match('é', ['Cafe\u0301', 'e\u0301te'], 0)).toBe(1);
		const greek = ['Άλφα', 'Σπίτι', 'Στάση'];
		const typeahead = createTypeahead();
		expect(typeahead.match('Σ', greek, 0)).toBe(1);
		expect(typeahead.match('Σ', greek, 1)).toBe(2);
	});

	it('starts over after reset', () => {
		const typeahead = createTypeahead();
		typeahead.match('s', COUNTRIES, 0);
		typeahead.reset();
		expect(typeahead.match('p', COUNTRIES, 1)).toBe(4);
	});
});

describe('isTypeaheadKey', () => {
	const key = (value: string, modifiers: Partial<Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'metaKey'>> = {}) => ({
		key: value,
		altKey: false,
		ctrlKey: false,
		metaKey: false,
		...modifiers,
	});

	it('accepts one printable character, capitals included', () => {
		expect(isTypeaheadKey(key('a'))).toBe(true);
		expect(isTypeaheadKey(key('A'))).toBe(true);
		expect(isTypeaheadKey(key('é'))).toBe(true);
	});

	it('rejects named keys, Space and modified keys', () => {
		expect(isTypeaheadKey(key('ArrowDown'))).toBe(false);
		expect(isTypeaheadKey(key(' '))).toBe(false);
		expect(isTypeaheadKey(key('a', { altKey: true }))).toBe(false);
		expect(isTypeaheadKey(key('a', { ctrlKey: true }))).toBe(false);
		expect(isTypeaheadKey(key('a', { metaKey: true }))).toBe(false);
	});
});
