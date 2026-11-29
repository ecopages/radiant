import { describe, expect, it } from 'vitest';
import { inputHints, type InputHintKind, type InputHints } from './input-hints';

const plain = { autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' } as const;

describe('inputHints', () => {
	it.each<[InputHintKind, InputHints]>([
		['email', { inputmode: 'email', autocomplete: 'email', ...plain }],
		['url', { inputmode: 'url', autocomplete: 'url', ...plain }],
		['tel', { inputmode: 'tel', autocomplete: 'tel', ...plain }],
		['one-time-code', { inputmode: 'numeric', autocomplete: 'one-time-code', ...plain }],
		['numeric', { inputmode: 'numeric', ...plain }],
		['decimal', { inputmode: 'decimal', ...plain }],
		['search', { inputmode: 'search', enterkeyhint: 'search', ...plain }],
		['name', { inputmode: 'text', autocomplete: 'name', ...plain, autocapitalize: 'words' }],
		['username', { inputmode: 'text', autocomplete: 'username', ...plain }],
		['postal-code', { inputmode: 'text', autocomplete: 'postal-code', ...plain, autocapitalize: 'characters' }],
		['current-password', { autocomplete: 'current-password', ...plain }],
		['new-password', { autocomplete: 'new-password', ...plain }],
	])('gives %s its attribute set', (kind, expected) => {
		expect(inputHints(kind)).toStrictEqual(expected);
	});

	it('sets the Enter key label from enter, over a kind default', () => {
		expect(inputHints('one-time-code', { enter: 'done' }).enterkeyhint).toBe('done');
		expect(inputHints('search', { enter: 'go' }).enterkeyhint).toBe('go');
		expect(inputHints('email')).not.toHaveProperty('enterkeyhint');
	});

	it('never sets type, pattern or validation', () => {
		for (const kind of ['email', 'url', 'tel', 'numeric', 'new-password'] as const) {
			for (const attribute of ['type', 'pattern', 'required', 'min', 'max']) {
				expect(inputHints(kind)).not.toHaveProperty(attribute);
			}
		}
	});

	it('returns a fresh object each call', () => {
		const first = inputHints('email');
		first.autocomplete = 'off';
		expect(inputHints('email').autocomplete).toBe('email');
	});
});
