/** What a field holds, which decides the keyboard, the Enter key label and the autofill a device offers. */
export type InputHintKind =
	| 'email'
	| 'url'
	| 'tel'
	| 'one-time-code'
	| 'numeric'
	| 'decimal'
	| 'search'
	| 'name'
	| 'username'
	| 'postal-code'
	| 'current-password'
	| 'new-password';

/** The label of the Enter key on a virtual keyboard. */
export type EnterKeyHint = 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';

/** The attributes `inputHints` returns, named as in HTML so they spread onto an `<input>`. */
export type InputHints = {
	inputmode?: 'text' | 'email' | 'url' | 'tel' | 'numeric' | 'decimal' | 'search';
	enterkeyhint?: EnterKeyHint;
	autocomplete?: string;
	autocapitalize: 'none' | 'words' | 'characters';
	/** Safari reads it; other browsers ignore it. */
	autocorrect: 'off';
	spellcheck: 'false';
};

/** Options of `inputHints`. */
export type InputHintsOptions = {
	/** The Enter key label. Default: `search` for `search`, else none, so the device decides. */
	enter?: EnterKeyHint;
};

/**
 * The keyboard, Enter key and autofill attributes for a field that holds `kind`, chosen to agree with each other.
 *
 * @remarks
 * Pure. Returns `inputmode`, `enterkeyhint`, `autocomplete`, `autocapitalize`, `autocorrect` and `spellcheck`, leaving
 * out those a kind has no value for: `numeric`, `decimal` and `search` name no autofill field, and the password kinds
 * keep the default text keyboard. Every kind turns off auto-capitalization (except `name`, by word, and
 * `postal-code`, by character), autocorrect and spell checking, which only get in the way of such values. It never
 * sets `type`, `pattern` or any validation: a `numeric` field still accepts any text unless the owner says otherwise.
 * Spread the result on the input; an attribute written after the spread wins. The table is built per call: a
 * module-level object built with spreads stays in a bundle that imports only another helper from the entry.
 *
 * @example
 * ```ts
 * inputHints('email'); // { inputmode: 'email', autocomplete: 'email', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' }
 * inputHints('one-time-code', { enter: 'done' }).enterkeyhint; // 'done'
 * ```
 */
export function inputHints(kind: InputHintKind, { enter }: InputHintsOptions = {}): InputHints {
	const plain = { autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' } as const;
	const hints: Record<InputHintKind, InputHints> = {
		email: { inputmode: 'email', autocomplete: 'email', ...plain },
		url: { inputmode: 'url', autocomplete: 'url', ...plain },
		tel: { inputmode: 'tel', autocomplete: 'tel', ...plain },
		'one-time-code': { inputmode: 'numeric', autocomplete: 'one-time-code', ...plain },
		numeric: { inputmode: 'numeric', ...plain },
		decimal: { inputmode: 'decimal', ...plain },
		search: { inputmode: 'search', enterkeyhint: 'search', ...plain },
		name: { inputmode: 'text', autocomplete: 'name', ...plain, autocapitalize: 'words' },
		username: { inputmode: 'text', autocomplete: 'username', ...plain },
		'postal-code': { inputmode: 'text', autocomplete: 'postal-code', ...plain, autocapitalize: 'characters' },
		'current-password': { autocomplete: 'current-password', ...plain },
		'new-password': { autocomplete: 'new-password', ...plain },
	};
	return enter ? { ...hints[kind], enterkeyhint: enter } : hints[kind];
}
