/**
 * Pattern mask utilities, with a pattern syntax modelled on
 * [IMask](https://imask.js.org/guide.html#masked-pattern).
 *
 * Default slot definitions:
 * - `0` — digit
 * - `a` — letter
 * - `*` — any character
 *
 * Other syntax:
 * - `{text}` — fixed text that is part of the unmasked value (see {@link extractUnmaskedValue}); every
 *   character between the braces is text, so `{380}` holds no slot
 * - `[…]` — optional section
 * - `\` — escape the next character (e.g. `\0` for a literal zero)
 * - all other characters — fixed literals (`+`, `(`, `-`, …)
 *
 * @remarks
 * IMask reads a slot character inside braces as a slot, treats `[` `]` as a toggle and a backtick as a stop
 * character; this syntax does not. A pattern inside the common grammar (slots, `\x`, `{text}` of literal
 * characters, non-nested `[…]` and no backtick) means the same in both.
 */

export type MaskInputKind = 'digit' | 'letter' | 'any';

/**
 * One element of a parsed mask: an input slot, a fixed text or a literal. `optional` is set on every token inside
 * an optional section, so a literal there is shown only once the section is entered.
 */
export type MaskToken =
	| { type: 'literal'; value: string; optional?: boolean }
	| { type: 'fixed'; value: string; optional?: boolean }
	| { type: 'input'; definition: string; kind: MaskInputKind; pattern?: RegExp; optional?: boolean };

/**
 * Custom slot characters, mapped to an input kind or a regular expression.
 */
export type MaskDefinitions = Record<string, MaskInputKind | RegExp>;

const DEFAULT_DEFINITIONS: Record<string, MaskInputKind> = {
	'0': 'digit',
	a: 'letter',
	'*': 'any',
};

const LETTER = /\p{L}/u;

/**
 * A copy of `pattern` without the `g` and `y` flags.
 *
 * @remarks
 * `test()` on a RegExp with either flag reads and writes `lastIndex`, so one call changes the next: a pattern
 * that fits `A` rejects the next `B`. A slot tests one character at a time, so the flags have no use here.
 */
function stateless(pattern: RegExp): RegExp {
	return pattern.global || pattern.sticky ? new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, '')) : pattern;
}

function resolveDefinition(
	char: string,
	definitions?: MaskDefinitions,
): { kind: MaskInputKind; pattern?: RegExp } | null {
	const custom = definitions?.[char];
	if (custom instanceof RegExp) {
		return { kind: 'any', pattern: stateless(custom) };
	}
	if (custom) {
		return { kind: custom };
	}
	const builtIn = DEFAULT_DEFINITIONS[char];
	return builtIn ? { kind: builtIn } : null;
}

function matchesInput(char: string, kind: MaskInputKind, pattern?: RegExp): boolean {
	if (pattern) {
		return pattern.test(char);
	}
	if (kind === 'digit') {
		return /\d/.test(char);
	}
	if (kind === 'letter') {
		return LETTER.test(char);
	}
	return char.length > 0;
}

function characterAt(text: string, offset: number): string {
	const codePoint = text.codePointAt(offset);
	return codePoint === undefined ? '' : String.fromCodePoint(codePoint);
}

function textToken(type: 'literal' | 'fixed', value: string, optional: boolean): MaskToken {
	return optional ? { type, value, optional } : { type, value };
}

function parseMaskPatternInternal(pattern: string, definitions?: MaskDefinitions, optional = false): MaskToken[] {
	const tokens: MaskToken[] = [];
	let index = 0;

	while (index < pattern.length) {
		const char = characterAt(pattern, index);

		if (char === '\\') {
			const next = characterAt(pattern, index + 1);
			if (next) {
				tokens.push(textToken('literal', next, optional));
			}
			index += 1 + next.length;
			continue;
		}

		if (char === '{') {
			const end = pattern.indexOf('}', index + 1);
			if (end < 0) {
				tokens.push(textToken('literal', '{', optional));
				index += 1;
				continue;
			}
			tokens.push(textToken('fixed', pattern.slice(index + 1, end), optional));
			index = end + 1;
			continue;
		}

		if (char === '[') {
			const end = findClosingBracket(pattern, index + 1);
			if (end < 0) {
				tokens.push(textToken('literal', '[', optional));
				index += 1;
				continue;
			}
			const inner = parseMaskPatternInternal(pattern.slice(index + 1, end), definitions, true);
			tokens.push(...inner);
			index = end + 1;
			continue;
		}

		if (char === ']') {
			break;
		}

		const definition = char.length === 1 ? resolveDefinition(char, definitions) : null;
		if (definition) {
			tokens.push({
				type: 'input',
				definition: char,
				kind: definition.kind,
				pattern: definition.pattern,
				optional,
			});
			index += char.length;
			continue;
		}

		tokens.push(textToken('literal', char, optional));
		index += char.length;
	}

	return tokens;
}

function findClosingBracket(pattern: string, start: number): number {
	let depth = 1;
	for (let index = start; index < pattern.length; index += 1) {
		if (pattern[index] === '[' && pattern[index - 1] !== '\\') {
			depth += 1;
		}
		if (pattern[index] === ']' && pattern[index - 1] !== '\\') {
			depth -= 1;
			if (depth === 0) {
				return index;
			}
		}
	}
	return -1;
}

/** Parses a pattern string into tokens. */
export function parseMaskPattern(pattern: string, definitions?: MaskDefinitions): MaskToken[] {
	return parseMaskPatternInternal(pattern, definitions);
}

/**
 * How many characters a mask takes; `requiredOnly` leaves out optional sections.
 */
export function maskInputSlotCount(tokens: MaskToken[], options: { requiredOnly?: boolean } = {}): number {
	return tokens.filter((token) => token.type === 'input' && (!options.requiredOnly || !token.optional)).length;
}

/**
 * Placeholder with `_` for each input slot.
 *
 * @example
 * ```ts
 * maskToPlaceholder('(000) 000-0000'); // '(___) ___-____'
 * ```
 */
export function maskToPlaceholder(pattern: string, definitions?: MaskDefinitions): string {
	const tokens = parseMaskPattern(pattern, definitions);
	let result = '';

	for (const token of tokens) {
		if (token.type === 'literal' || token.type === 'fixed') {
			result += token.value;
			continue;
		}
		result += '_';
	}

	return result;
}

/**
 * Walks a masked display value against its tokens and reports what each token took from it.
 *
 * @remarks
 * A literal or fixed text is taken when it stands at the cursor; a slot takes the character at the cursor only
 * when it fits. A token that takes nothing is skipped without moving the cursor.
 */
export function walkMasked(
	masked: string,
	tokens: MaskToken[],
	visit: (token: MaskToken, taken: string, end: number) => void,
): void {
	let cursor = 0;

	for (const token of tokens) {
		if (token.type === 'fixed' || token.type === 'literal') {
			if (masked.startsWith(token.value, cursor)) {
				cursor += token.value.length;
				visit(token, token.value, cursor);
			}
			continue;
		}

		if (cursor >= masked.length) {
			continue;
		}

		const char = characterAt(masked, cursor);
		if (matchesInput(char, token.kind, token.pattern)) {
			cursor += char.length;
			visit(token, char, cursor);
		}
	}
}

/**
 * Extracts the characters the user typed into the slots of a masked value. Fixed text, `{text}` included, is not
 * part of the result.
 *
 * @remarks
 * Slots only, because {@link formatWithMask} and {@link applyInputMask} work on that. For the value IMask calls
 * unmasked, which holds the `{text}` too, use {@link extractUnmaskedValue}.
 *
 * @example
 * ```ts
 * extractMaskInput('+12 345', parseMaskPattern('+00 000')); // '12345'
 * extractMaskInput('+7 123', parseMaskPattern('+{7} 000')); // '123'
 * ```
 */
export function extractMaskInput(masked: string, tokens: MaskToken[]): string {
	let input = '';
	walkMasked(masked, tokens, (token, taken) => {
		if (token.type === 'input') {
			input += taken;
		}
	});
	return input;
}

/**
 * Extracts the unmasked value of a masked display value: the slot characters and the `{text}` fixed text, in
 * order, as IMask's `unmaskedValue` reads it. {@link formatUnmaskedValue} is its inverse.
 *
 * @example
 * ```ts
 * extractUnmaskedValue('+7 123', parseMaskPattern('+{7} 000')); // '7123'
 * ```
 */
export function extractUnmaskedValue(masked: string, tokens: MaskToken[]): string {
	let unmasked = '';
	walkMasked(masked, tokens, (token, taken) => {
		if (token.type !== 'literal') {
			unmasked += taken;
		}
	});
	return unmasked;
}

function nextInputAccepts(tokens: MaskToken[], from: number, input: string, inputIndex: number): boolean {
	const next = tokens.slice(from).find((token) => token.type === 'input');
	return (
		next?.type === 'input' &&
		inputIndex < input.length &&
		matchesInput(characterAt(input, inputIndex), next.kind, next.pattern)
	);
}

function formatTokens(input: string, tokens: MaskToken[], fixedInInput: boolean): string {
	if (!input) {
		return '';
	}

	let inputIndex = 0;
	let result = '';

	for (const [index, token] of tokens.entries()) {
		if (token.type === 'fixed' || token.type === 'literal') {
			if (token.optional && !nextInputAccepts(tokens, index + 1, input, inputIndex)) {
				continue;
			}
			result += token.value;
			if (fixedInInput && token.type === 'fixed' && input.startsWith(token.value, inputIndex)) {
				inputIndex += token.value.length;
			}
			continue;
		}

		if (inputIndex >= input.length) {
			if (token.optional) {
				continue;
			}
			break;
		}

		const char = characterAt(input, inputIndex);
		if (!matchesInput(char, token.kind, token.pattern)) {
			if (token.optional) {
				continue;
			}
			break;
		}

		result += char;
		inputIndex += char.length;
	}

	return result;
}

/**
 * Formats extracted input characters into a masked display string.
 *
 * Returns `''` when `input` is empty. Fixed text is always shown and is not read from `input`.
 *
 * @example
 * ```ts
 * formatWithMask('12345', parseMaskPattern('+00 000')); // '+12 345'
 * ```
 */
export function formatWithMask(input: string, tokens: MaskToken[]): string {
	return formatTokens(input, tokens, false);
}

/**
 * Formats an unmasked value, the kind {@link extractUnmaskedValue} returns, into a masked display string.
 *
 * Returns `''` when `unmasked` is empty. A `{text}` that stands where the pattern puts it is consumed from the
 * value; one that does not is shown all the same.
 *
 * @example
 * ```ts
 * formatUnmaskedValue('7123', parseMaskPattern('+{7} 000')); // '+7 123'
 * ```
 */
export function formatUnmaskedValue(unmasked: string, tokens: MaskToken[]): string {
	return formatTokens(unmasked, tokens, true);
}

/** What {@link readMask} found in raw text. */
export interface MaskRead {
	/** The slot characters, in order. */
	input: string;
	/** The masked display value the text reads as. */
	value: string;
	/**
	 * The visible prefix when the read consumed a fixed text token and filled no slot, such as `+7` for `7`
	 * typed into `+{7} 000`. A read that consumed only literals has an empty prefix.
	 */
	prefix: string;
}

type TextToken = MaskToken & { type: 'literal' | 'fixed' };

/** How many characters of `token` stand at `at` in `raw`; a fixed text may stand in part, a literal only whole. */
function standingLength(raw: string, at: number, token: TextToken): number {
	if (token.type === 'literal') {
		return raw.startsWith(token.value, at) ? token.value.length : 0;
	}
	let length = 0;
	while (length < token.value.length && raw[at + length] === token.value[length]) {
		length += 1;
	}
	return length;
}

/**
 * Where the character at `at` goes, looking from token `from`: the token that takes it and where the read
 * continues, or `undefined` when no token takes it.
 */
function placeAt(
	raw: string,
	at: number,
	from: number,
	tokens: MaskToken[],
	origin: MaskToken | undefined,
): { index: number; end: number } | undefined {
	const char = characterAt(raw, at);
	for (let index = from; index < tokens.length; index += 1) {
		const token = tokens[index];
		if (token.type === 'input') {
			if ((!origin || origin.type === 'input') && matchesInput(char, token.kind, token.pattern)) {
				return { index, end: at + char.length };
			}
			if (!token.optional) {
				return undefined;
			}
			continue;
		}
		if (origin && origin !== token) continue;
		const length = standingLength(raw, at, token);
		if (length > 0) {
			return { index, end: at + length };
		}
	}
	return undefined;
}

/**
 * Reads the slot characters out of raw text the user typed, pasted or edited, which is not yet a masked value,
 * and the display value they make.
 *
 * @remarks
 * Unlike {@link extractMaskInput}, which reads a well-formed display value, it places the characters one by
 * one, as IMask does: a character goes to the first token that takes it, an optional slot that does not fit is
 * passed, and a character that no token takes is dropped without moving on, so a character inserted in the
 * middle of a display value shifts the rest instead of ending the read. Fixed text and literals are consumed
 * where they stand, so the `{7}` of a pattern is not read again from `+7(912)`; the start of a fixed text,
 * such as the `1` of `{17}`, counts as the whole of it, and a character that does not continue it goes on to
 * the next token. The display value is built from where each character went, so a character is never moved to
 * an optional slot that comes before a fixed text it follows. Characters beyond the last slot are dropped. Not
 * exported from the package: callers use {@link applyInputMask}.
 *
 * When the input comes from an edit, `origins` identifies the tokens of retained display characters.
 * Retained slot characters can move to another slot. Fixed text and literals can only match their original token.
 */
export function readMask(raw: string, tokens: MaskToken[], origins?: ReadonlyMap<number, MaskToken>): MaskRead {
	const placed = new Map<number, string>();
	const consumed = new Set<number>();
	let at = 0;
	let next = 0;
	let prefixEnd = -1;
	let matchedFixedPrefix = false;

	while (at < raw.length && next < tokens.length) {
		const origin = origins?.get(at);
		const place = placeAt(raw, at, next, tokens, origin);
		if (!place) {
			at += origin && origin.type !== 'input' ? origin.value.length : characterAt(raw, at).length;
			continue;
		}
		const token = tokens[place.index];
		if (token.type === 'input') {
			placed.set(place.index, raw.slice(at, place.end));
		} else {
			consumed.add(place.index);
			if (placed.size === 0) {
				prefixEnd = place.index;
				matchedFixedPrefix ||= token.type === 'fixed';
			}
		}
		at = place.end;
		next = place.index + 1;
	}

	const prefix =
		placed.size > 0 || !matchedFixedPrefix
			? ''
			: tokens
					.slice(0, prefixEnd + 1)
					.map((token, index) =>
						token.type !== 'input' && (!token.optional || consumed.has(index)) ? token.value : '',
					)
					.join('');
	return { input: [...placed.values()].join(''), value: renderPlaced(tokens, placed), prefix };
}

/**
 * The display value for characters placed on slots, shown the way {@link formatWithMask} shows slot characters:
 * fixed text and literals up to the next required slot that holds none, and an optional literal only once a
 * later slot holds a character.
 */
function renderPlaced(tokens: MaskToken[], placed: Map<number, string>): string {
	if (placed.size === 0) {
		return '';
	}
	const last = Math.max(...placed.keys());
	let value = '';
	for (const [index, token] of tokens.entries()) {
		if (token.type !== 'input') {
			if (!token.optional || index < last) {
				value += token.value;
			}
			continue;
		}
		const char = placed.get(index);
		if (char !== undefined) {
			value += char;
		} else if (!token.optional) {
			break;
		}
	}
	return value;
}

/** The slot characters of {@link readMask}. */
export function readMaskInput(raw: string, tokens: MaskToken[]): string {
	return readMask(raw, tokens).input;
}

/** The slot character ranges in a masked display, measured in UTF-16 DOM offsets. */
export function slotRanges(masked: string, tokens: MaskToken[]): { start: number; end: number }[] {
	const ranges: { start: number; end: number }[] = [];
	walkMasked(masked, tokens, (token, taken, end) => {
		if (token.type === 'input') {
			ranges.push({ start: end - taken.length, end });
		}
	});
	return ranges;
}

/**
 * Normalizes user input to a masked display value.
 *
 * @remarks
 * Reads the text with {@link readMask}: no character that fits is lost, and none that does not fit is kept.
 *
 * @example
 * ```ts
 * applyInputMask('5551234567', '(000) 000-0000'); // '(555) 123-4567'
 * applyInputMask('(5595) 123-4567', '(000) 000-0000'); // '(559) 512-3456'
 * ```
 */
export function applyInputMask(raw: string, pattern: string, definitions?: MaskDefinitions): string {
	const tokens = parseMaskPattern(pattern, definitions);
	return readMask(raw, tokens).value;
}
