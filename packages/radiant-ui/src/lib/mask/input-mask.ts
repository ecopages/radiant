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
 * an optional section, so a literal there is shown only once the section is entered. A literal or fixed text in
 * an optional section also carries the `section` it belongs to, which tells adjacent sections apart.
 */
export type MaskToken =
	| { type: 'literal'; value: string; optional?: boolean; section?: number }
	| { type: 'fixed'; value: string; optional?: boolean; section?: number }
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

function textToken(type: 'literal' | 'fixed', value: string, section: number | undefined): MaskToken {
	return section === undefined ? { type, value } : { type, value, optional: true, section };
}

/** Parses one level of the pattern; `section` is the optional section being parsed, numbered from `sections`. */
function parseMaskPatternInternal(
	pattern: string,
	definitions?: MaskDefinitions,
	section?: number,
	sections = { next: 0 },
): MaskToken[] {
	const optional = section !== undefined;
	const tokens: MaskToken[] = [];
	let index = 0;

	while (index < pattern.length) {
		const char = characterAt(pattern, index);

		if (char === '\\') {
			const next = characterAt(pattern, index + 1);
			if (next) {
				tokens.push(textToken('literal', next, section));
			}
			index += 1 + next.length;
			continue;
		}

		if (char === '{') {
			const end = pattern.indexOf('}', index + 1);
			if (end < 0) {
				tokens.push(textToken('literal', '{', section));
				index += 1;
				continue;
			}
			tokens.push(textToken('fixed', pattern.slice(index + 1, end), section));
			index = end + 1;
			continue;
		}

		if (char === '[') {
			const end = findClosingBracket(pattern, index + 1);
			if (end < 0) {
				tokens.push(textToken('literal', '[', section));
				index += 1;
				continue;
			}
			const inner = parseMaskPatternInternal(
				pattern.slice(index + 1, end),
				definitions,
				sections.next++,
				sections,
			);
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

		tokens.push(textToken('literal', char, section));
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

export interface MaskDisplayPart {
	token: MaskToken;
	start: number;
	end: number;
}

function displayedLength(masked: string, cursor: number, token: MaskToken): number {
	if (token.type === 'input') {
		const char = characterAt(masked, cursor);
		return char && matchesInput(char, token.kind, token.pattern) ? char.length : 0;
	}
	const length = standingLength(masked, cursor, token);
	return length === token.value.length || cursor + length === masked.length ? length : 0;
}

/**
 * One step of the {@link matchDisplay} search, kept on an explicit stack so a long pattern cannot exhaust the call
 * stack. `stage` is the next branch to try for the token: consume it, then skip it.
 */
interface MatchFrame {
	index: number;
	start: number;
	hasInput: boolean;
	stage: 'enter' | 'consumed' | 'skipped';
	pushed: boolean;
}

/**
 * Resolves optional tokens against a formatted display. A slot that could consume a literal can only do
 * so if the remaining text still matches the pattern. For example, the `5` in `15` for `0[0]5*` is a
 * literal, since filling the optional slot would leave the required literal missing.
 */
function matchDisplay(masked: string, tokens: MaskToken[]): MaskDisplayPart[] | undefined {
	if (hasForeignCharacter(masked, tokens)) return undefined;
	const parts: MaskDisplayPart[] = [];
	const failed = new Set<string>();
	const stack: MatchFrame[] = [matchFrame(0, 0, false)];

	while (stack.length > 0) {
		const frame = stack[stack.length - 1];
		const { index, start, hasInput } = frame;
		const token = tokens[index];

		if (frame.stage === 'enter') {
			frame.stage = 'consumed';
			if (matchEnds(masked, token, start, hasInput)) return parts;
			if (!token || failed.has(`${index}:${start}:${hasInput}`)) {
				stack.pop();
				continue;
			}
			const length = displayedLength(masked, start, token);
			if (length > 0) {
				parts.push({ token, start, end: start + length });
				frame.pushed = true;
				stack.push(matchFrame(index + 1, start + length, hasInput || token.type === 'input'));
				continue;
			}
		}

		if (frame.stage === 'consumed') {
			frame.stage = 'skipped';
			if (frame.pushed) {
				parts.pop();
				frame.pushed = false;
			}
			if (token.optional || (token.type === 'fixed' && !token.value)) {
				stack.push(matchFrame(index + 1, start, hasInput));
				continue;
			}
		}

		failed.add(`${index}:${start}:${hasInput}`);
		stack.pop();
	}

	return undefined;
}

/**
 * Whether the display holds a character that no token of the pattern can take.
 *
 * @remarks The search of {@link matchDisplay} consumes every character, so such a character fails it. Finding
 * it first spares the search from trying every alignment of the optional slots, which grows with the product of
 * the display length and the token count. The literal characters of the pattern are collected once and the slots
 * are reduced to one per definition, so a character costs a set lookup plus a test for each distinct definition,
 * however many literals or slots the pattern has.
 */
function hasForeignCharacter(masked: string, tokens: MaskToken[]): boolean {
	const literals = new Set<string>();
	const slots = new Map<string, Extract<MaskToken, { type: 'input' }>>();
	for (const token of tokens) {
		if (token.type === 'input') {
			if (!slots.has(token.definition)) slots.set(token.definition, token);
			continue;
		}
		for (const char of token.value) literals.add(char);
	}
	const checked = new Map<string, boolean>();
	for (let at = 0; at < masked.length; ) {
		const char = characterAt(masked, at);
		let known = literals.has(char) || checked.get(char);
		if (known === undefined) {
			known = [...slots.values()].some((slot) => matchesInput(char, slot.kind, slot.pattern));
			checked.set(char, known);
		}
		if (!known) return true;
		at += char.length;
	}
	return false;
}

function matchFrame(index: number, start: number, hasInput: boolean): MatchFrame {
	return { index, start, hasInput, stage: 'enter', pushed: false };
}

/** Whether the parts matched so far already cover the display: no token is left, or only skippable ones are. */
function matchEnds(masked: string, token: MaskToken | undefined, start: number, hasInput: boolean): boolean {
	if (start !== masked.length) return false;
	return !token || !hasInput || (token.type === 'input' && !token.optional);
}

/**
 * Locates the displayed characters of each token using UTF-16 offsets.
 *
 * @remarks Values assigned by callers can omit literals or hold a separator the pattern does not know. Tokens that
 * match nothing at a position are skipped, and so is a character no remaining token takes, so the characters after
 * it are still located.
 */
export function maskDisplayParts(masked: string, tokens: MaskToken[]): MaskDisplayPart[] {
	if (tokens.some((token) => token.optional)) {
		const matched = matchDisplay(masked, tokens);
		if (matched) return matched;
	}
	const parts: MaskDisplayPart[] = [];
	let start = 0;
	let next = 0;
	while (start < masked.length && next < tokens.length) {
		let index = next;
		let length = 0;
		while (index < tokens.length && (length = displayedLength(masked, start, tokens[index])) === 0) index += 1;
		if (index >= tokens.length) {
			start += characterAt(masked, start).length;
			continue;
		}
		parts.push({ token: tokens[index], start, end: start + length });
		start += length;
		next = index + 1;
	}
	return parts;
}

/**
 * Extracts the characters the user typed into the slots of a masked value. Fixed text, `{text}` included, is not
 * part of the result.
 *
 * @remarks
 * The result is a flat string. When `{text}` distinguishes slots around an optional section, use
 * {@link extractUnmaskedValue} to retain that text.
 *
 * @example
 * ```ts
 * extractMaskInput('+12 345', parseMaskPattern('+00 000')); // '12345'
 * extractMaskInput('+7 123', parseMaskPattern('+{7} 000')); // '123'
 * ```
 */
export function extractMaskInput(masked: string, tokens: MaskToken[]): string {
	return maskDisplayParts(masked, tokens)
		.filter(({ token }) => token.type === 'input')
		.map(({ start, end }) => masked.slice(start, end))
		.join('');
}

/**
 * Extracts the unmasked value of a masked display value: the slot characters and the `{text}` fixed text, in
 * order, as IMask's `unmaskedValue` reads it. Use {@link formatUnmaskedValue} to format the result for display.
 *
 * @example
 * ```ts
 * extractUnmaskedValue('+7 123', parseMaskPattern('+{7} 000')); // '7123'
 * ```
 */
export function extractUnmaskedValue(masked: string, tokens: MaskToken[]): string {
	return maskDisplayParts(masked, tokens)
		.filter(({ token }) => token.type !== 'literal')
		.map(({ start, end }) => masked.slice(start, end))
		.join('');
}

function nextInputAccepts(tokens: MaskToken[], from: number, input: string, inputIndex: number): boolean {
	const next = tokens.slice(from).find((token) => token.type === 'input');
	return (
		next?.type === 'input' &&
		inputIndex < input.length &&
		matchesInput(characterAt(input, inputIndex), next.kind, next.pattern)
	);
}

function unmaskedFixedLength(input: string, offset: number, token: TextToken): number {
	return token.type === 'fixed' ? standingLength(input, offset, token) : 0;
}

/**
 * Whether the input ends inside the fixed text, so that only its typed part is shown.
 *
 * @remarks Before the first slot the typed part is a prefix. After a slot only an optional fixed text keeps its
 * typed part; a required one is shown whole.
 */
function endsInsideFixedText(token: TextToken, matched: number, atEnd: boolean, hasInput: boolean): boolean {
	return atEnd && matched > 0 && (!hasInput || (token.optional === true && matched < token.value.length));
}

function formatTokens(input: string, tokens: MaskToken[], fixedInInput: boolean): string {
	if (!input) {
		return '';
	}

	let inputIndex = 0;
	let result = '';
	let hasInput = false;

	for (const [index, token] of tokens.entries()) {
		if (token.type !== 'input') {
			const matched = fixedInInput ? unmaskedFixedLength(input, inputIndex, token) : 0;
			if (endsInsideFixedText(token, matched, inputIndex + matched === input.length, hasInput)) {
				return `${result}${input.slice(inputIndex)}`;
			}
			if (token.optional && !matched && !nextInputAccepts(tokens, index + 1, input, inputIndex)) {
				continue;
			}
			result += token.value;
			if (matched === token.value.length) inputIndex += matched;
			continue;
		}

		const char = characterAt(input, inputIndex);
		if (!char || !matchesInput(char, token.kind, token.pattern)) {
			if (token.optional) {
				continue;
			}
			break;
		}

		result += char;
		inputIndex += char.length;
		hasInput = true;
	}

	return result;
}

/**
 * Formats extracted input characters in pattern order, stopping at the first unmatched required slot.
 *
 * Returns `''` when `input` is empty. Fixed text comes from the pattern.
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
 * value. A value consisting of a matched fixed prefix displays that prefix.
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
	 * The visible prefix when the read matched fixed text and filled no slot, such as `+7` for `7`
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
	for (const char of token.value) {
		if (!raw.startsWith(char, at + length)) break;
		length += char.length;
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
 * where they stand, so the `{7}` of a pattern is not read again from `+7(912)`. A partial fixed prefix
 * displays its matched characters until the read advances to a later token.
 * The display value is built from where each character went, so a character is never moved to
 * an optional slot that comes before a fixed text it follows. Characters beyond the last slot are dropped. Not
 * exported from the package: callers use {@link applyInputMask}.
 *
 * When the input comes from an edit, `origins` identifies the tokens of retained display characters.
 * Retained slot characters can move to another slot. Fixed text and literals can only match their original token.
 */
export function readMask(raw: string, tokens: MaskToken[], origins?: ReadonlyMap<number, MaskToken>): MaskRead {
	const placed = new Map<number, string>();
	const matchedText = new Map<number, string>();
	let at = 0;
	let next = 0;

	while (at < raw.length && next < tokens.length) {
		const origin = origins?.get(at);
		const place = placeAt(raw, at, next, tokens, origin);
		if (!place) {
			const length = origin && origin.type !== 'input' ? standingLength(raw, at, origin) : 0;
			at += length || characterAt(raw, at).length;
			continue;
		}
		const token = tokens[place.index];
		const placement = token.type === 'input' ? placed : matchedText;
		placement.set(place.index, raw.slice(at, place.end));
		at = place.end;
		next = place.index + 1;
	}

	return {
		input: [...placed.values()].join(''),
		value: renderPlaced(tokens, placed, matchedText),
		prefix: placed.size === 0 ? renderPrefix(tokens, matchedText) : '',
	};
}

function renderPrefix(tokens: MaskToken[], matchedText: ReadonlyMap<number, string>): string {
	if (![...matchedText.keys()].some((index) => tokens[index].type === 'fixed')) return '';
	const last = Math.max(...matchedText.keys());
	return tokens
		.slice(0, last + 1)
		.map((token, index) => {
			if (token.type === 'input') return '';
			if (index === last) return matchedText.get(index);
			return token.optional && !matchedText.has(index) ? '' : token.value;
		})
		.join('');
}

/**
 * Renders the text up to the first empty required slot. Optional literals appear when matched in the
 * raw text or when a later slot is filled. A fixed text that only partly matched, and nothing after it was
 * accepted, shows the part that matched. It ends the value, so what follows it appears once the fixed text is
 * complete. When a later fixed text was accepted, as IMask does, the partly matched one is completed.
 */
function renderPlaced(
	tokens: MaskToken[],
	placed: ReadonlyMap<number, string>,
	matchedText: ReadonlyMap<number, string>,
): string {
	if (placed.size === 0) {
		return '';
	}
	const last = Math.max(...placed.keys());
	const lastMatched = Math.max(-1, ...matchedText.keys());
	let value = '';
	for (const [index, token] of tokens.entries()) {
		if (token.type !== 'input') {
			if (!token.optional || index < last) {
				value += token.value;
			} else if (matchedText.has(index)) {
				const shown = matchedText.get(index) as string;
				const followed = index < lastMatched;
				value += followed ? token.value : shown;
				if (!followed && shown.length < token.value.length) break;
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
	const { value, prefix } = readMask(raw, parseMaskPattern(pattern, definitions));
	return value || prefix;
}
