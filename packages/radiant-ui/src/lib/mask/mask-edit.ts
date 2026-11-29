import { parseMaskPattern, readMask, slotEnds, type MaskDefinitions, type MaskToken } from './input-mask';

/** A text edit of a masked input, as the `input` event reports it. */
export interface MaskEdit {
	/** The text in the input after the edit. */
	raw: string;
	/** The caret after the edit. */
	caret: number;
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
	const ends = slotEnds(value, tokens);
	if (count <= 0) {
		return ends.length > 0 ? ends[0] - 1 : 0;
	}
	return count >= ends.length ? value.length : ends[count - 1];
}

/**
 * Applies a Delete or Backspace to the value as it was before the key, not to the edited text, so that only
 * slot characters are removed: the fixed text and literals it passed over stay in place. Returns `undefined`
 * when the edited text is not the previous value minus the deleted range.
 */
function applyDeletion(
	edit: MaskEdit & { deletion: NonNullable<MaskEdit['deletion']> },
	tokens: MaskToken[],
): MaskEditResult | undefined {
	const { previous, direction } = edit.deletion;
	const removed = previous.length - edit.raw.length;
	if (removed <= 0 || `${previous.slice(0, edit.caret)}${previous.slice(edit.caret + removed)}` !== edit.raw) {
		return undefined;
	}

	const starts = slotEnds(previous, tokens).map((end) => end - 1);
	const dropped = new Set(starts.filter((start) => start >= edit.caret && start < edit.caret + removed));
	let before = starts.filter((start) => start < edit.caret).length;
	if (dropped.size === 0) {
		const aimed = direction === 'backward' ? before - 1 : before;
		if (aimed >= 0 && aimed < starts.length) {
			dropped.add(starts[aimed]);
			before = direction === 'backward' ? aimed : before;
		}
	}

	const text = [...previous].filter((_char, index) => !dropped.has(index)).join('');
	const { value } = readMask(text, tokens);
	if (value === previous) {
		return { value, caret: Math.min(Math.max(edit.caret, starts[0] ?? 0), value.length) };
	}
	return { value, caret: caretAfterSlots(value, tokens, before) };
}

/**
 * Applies the mask to an edited input and maps its caret.
 *
 * @remarks
 * The caret goes after the same number of slot characters that preceded it in the edited text, so typing a digit
 * in the middle keeps the caret after it however the display shifts. When that is every slot character, it goes
 * to the end, past the literals the display ends with, and when it is none, to the first slot.
 *
 * A Delete or Backspace removes slot characters only. One that removed only a literal or fixed text removes the
 * slot character the key was aimed at, when there is one; when there is none, as in a Backspace inside a
 * fixed prefix, the display stays and the caret goes to the first editable position.
 *
 * Typing a character the mask reads as its fixed prefix, such as `7` into an empty `+{7} 000`, shows that
 * prefix (`+7`) and keeps reading, so the next character fills the first slot. Only an insertion does that: after
 * a deletion the prefix is not put back, so Backspace can empty the field.
 */
export function applyMaskEdit(edit: MaskEdit, pattern: string, definitions?: MaskDefinitions): MaskEditResult {
	const tokens = parseMaskPattern(pattern, definitions);
	if (edit.deletion) {
		const deleted = applyDeletion({ ...edit, deletion: edit.deletion }, tokens);
		if (deleted) {
			return deleted;
		}
	}

	const read = readMask(edit.raw, tokens);
	if (!read.value && edit.insertion && read.prefix) {
		return { value: read.prefix, caret: read.prefix.length };
	}
	const before = readMask(edit.raw.slice(0, edit.caret), tokens).input.length;
	return { value: read.value, caret: caretAfterSlots(read.value, tokens, before) };
}
