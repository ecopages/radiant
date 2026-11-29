import { parseMaskPattern, readMask, slotRanges, walkMasked, type MaskDefinitions, type MaskToken } from './input-mask';

/** The input value and its DOM selection before the browser applies the edit. */
export interface MaskSelection {
	value: string;
	start: number;
	end: number;
}

/** A text edit of a masked input, as the `input` event reports it. */
export interface MaskEdit {
	/** The text in the input after the edit. */
	raw: string;
	/** The caret after the edit. */
	caret: number;
	before?: MaskSelection;
	/**
	 * Set when the edit was a Delete or a Backspace: the direction of the key and the value before the edit.
	 */
	deletion?: { direction: 'backward' | 'forward'; previous: string };
	/**
	 * Set when the edit inserted text: typing, a paste or a drop. Only an insertion shows the fixed prefix its
	 * text matched.
	 */
	insertion?: boolean;
}

/** The masked value an edit leads to, and where its caret goes. */
export interface MaskEditResult {
	value: string;
	caret: number;
}

function caretAfterSlots(value: string, tokens: MaskToken[], count: number): number {
	const slots = slotRanges(value, tokens);
	if (count <= 0) {
		return slots[0]?.start ?? 0;
	}
	return count >= slots.length ? value.length : slots[count - 1].end;
}

/**
 * Identifies retained display characters in the edited text, using UTF-16 offsets throughout.
 *
 * @remarks An insertion or deletion can move a literal past the slot that produced it. Its original token
 * keeps the reader from accepting that literal as slot data.
 */
function retainedTokens(
	previous: MaskSelection,
	insertedLength: number,
	tokens: MaskToken[],
): ReadonlyMap<number, MaskToken> {
	const { value, start, end } = previous;
	const delta = insertedLength - (end - start);
	const origins = new Map<number, MaskToken>();
	walkMasked(value, tokens, (token, taken, offset) => {
		const from = offset - taken.length;
		if (offset <= start) origins.set(from, token);
		else if (from >= end) origins.set(from + delta, token);
	});
	return origins;
}

/**
 * Widens a UTF-16 range to whole code points.
 *
 * @remarks A browser can report a removed range that starts or ends between the halves of a surrogate pair.
 * Keeping the other half would leave a lone surrogate in the field, so the whole character goes.
 */
function snapToCodePoints(text: string, start: number, end: number): { start: number; end: number } {
	const isHigh = (index: number) => (text.charCodeAt(index) & 0xfc00) === 0xd800;
	const isLow = (index: number) => (text.charCodeAt(index) & 0xfc00) === 0xdc00;
	return {
		start: start > 0 && isLow(start) && isHigh(start - 1) ? start - 1 : start,
		end: end > 0 && end < text.length && isLow(end) && isHigh(end - 1) ? end + 1 : end,
	};
}

/**
 * Applies a Delete or Backspace to the slots in the browser's removed range. Only a collapsed edit aimed at
 * fixed text or a literal falls through to the adjoining slot.
 */
function applyDeletion(
	edit: MaskEdit & { deletion: NonNullable<MaskEdit['deletion']> },
	tokens: MaskToken[],
): MaskEditResult | undefined {
	const { previous, direction } = edit.deletion;
	const removed = previous.length - edit.raw.length;
	const start = edit.caret;
	const end = start + removed;
	if (removed <= 0 || `${previous.slice(0, start)}${previous.slice(end)}` !== edit.raw) {
		return undefined;
	}

	const ranges = slotRanges(previous, tokens);
	const covered = ranges.some((slot) => slot.start < end && slot.end > start);
	const before = ranges.filter((slot) => slot.end <= start).length;
	const keep = (): MaskEditResult => ({
		value: previous,
		caret: Math.min(Math.max(start, ranges[0]?.start ?? 0), previous.length),
	});
	let cut = snapToCodePoints(previous, start, end);
	let slotsBefore = before;
	if (!covered) {
		const selected = edit.before?.value === previous && edit.before.start !== edit.before.end;
		const aimed = direction === 'backward' ? before - 1 : before;
		const slot = ranges[aimed];
		if (selected || (!slot && ranges.length > 0)) return keep();
		if (!slot) return { value: '', caret: 0 };
		cut = slot;
		if (direction === 'backward') slotsBefore = aimed;
	}

	const text = `${previous.slice(0, cut.start)}${previous.slice(cut.end)}`;
	const origins = retainedTokens({ value: previous, ...cut }, 0, tokens);
	const { value } = readMask(text, tokens, origins);
	return value === previous ? keep() : { value, caret: caretAfterSlots(value, tokens, slotsBefore) };
}

function insertionOrigins(edit: MaskEdit, tokens: MaskToken[]): ReadonlyMap<number, MaskToken> | undefined {
	if (!edit.insertion || !edit.before) return undefined;
	const { value, start, end } = edit.before;
	const prefix = value.slice(0, start);
	const suffix = value.slice(end);
	const insertedLength = edit.raw.length - prefix.length - suffix.length;
	if (insertedLength <= 0 || !edit.raw.startsWith(prefix) || !edit.raw.endsWith(suffix)) return undefined;
	return retainedTokens(edit.before, insertedLength, tokens);
}

/**
 * Applies the mask to an edited input and maps its caret.
 *
 * @remarks
 * The caret follows the number of filled slots before it. After the last filled slot it goes to the end, past
 * any trailing literals. Before the first filled slot it goes to the first editable position.
 *
 * Backspace or Delete over a literal or fixed text with a collapsed selection removes the adjoining slot in
 * the direction of the edit. A range selection removes only the slots it covers.
 *
 * A leading literal appears once the first slot is filled. Typing fixed text can show its prefix before the
 * first slot is filled, such as `+7` for `7` typed into `+{7} 000`. Deleting can clear that prefix.
 */
export function applyMaskEdit(edit: MaskEdit, pattern: string, definitions?: MaskDefinitions): MaskEditResult {
	const tokens = parseMaskPattern(pattern, definitions);
	if (edit.deletion) {
		const deleted = applyDeletion({ ...edit, deletion: edit.deletion }, tokens);
		if (deleted) return deleted;
	}

	const origins = insertionOrigins(edit, tokens);
	const read = readMask(edit.raw, tokens, origins);
	if (!read.value && edit.insertion && read.prefix) {
		return { value: read.prefix, caret: read.prefix.length };
	}
	const before = Array.from(readMask(edit.raw.slice(0, edit.caret), tokens, origins).input).length;
	return { value: read.value, caret: caretAfterSlots(read.value, tokens, before) };
}
