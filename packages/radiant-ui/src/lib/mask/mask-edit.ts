import {
	maskDisplayParts,
	parseMaskPattern,
	readMask,
	type MaskDefinitions,
	type MaskDisplayPart,
	type MaskToken,
} from './input-mask';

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
	const slots = maskDisplayParts(value, tokens).filter(({ token }) => token.type === 'input');
	if (count <= 0) {
		return slots[0]?.start ?? 0;
	}
	return count >= slots.length ? value.length : slots[count - 1].end;
}

function caretBeforeSlot(value: string, tokens: MaskToken[], count: number): number {
	const slots = maskDisplayParts(value, tokens).filter(({ token }) => token.type === 'input');
	return slots[count]?.start ?? value.length;
}

/**
 * Identifies retained display characters in the edited text, using UTF-16 offsets throughout.
 *
 * @remarks An insertion or deletion can move a literal past the slot that produced it. Its original token
 * keeps the reader from accepting that literal as slot data.
 */
function insertionOrigins(
	edit: MaskEdit,
	previous: MaskSelection,
	parts: MaskDisplayPart[],
): ReadonlyMap<number, MaskToken> | undefined {
	const { value, start, end } = previous;
	const prefix = value.slice(0, start);
	const suffix = value.slice(end);
	const insertedLength = edit.raw.length - prefix.length - suffix.length;
	if (insertedLength <= 0 || !edit.raw.startsWith(prefix) || !edit.raw.endsWith(suffix)) return undefined;

	const delta = insertedLength - (end - start);
	const origins = new Map<number, MaskToken>();
	for (const part of parts) {
		if (part.end <= start) origins.set(part.start, part.token);
		else if (part.start >= end) origins.set(part.start + delta, part.token);
	}
	return origins;
}

/**
 * Moves an insertion made inside fixed text, at a caret or over a selection within it, to the end of that text.
 *
 * @remarks As IMask does, typing neither splits nor replaces fixed text: the text is read as if typed after it,
 * so `0` typed between `3` and `4` of `+34(7` for `+{34}(000` gives `+34(07`, and a character no slot takes
 * leaves the value as it is with the caret before the next slot. A selection of the whole value is replaced as usual.
 */
function afterFixedText(edit: MaskEdit, previous: MaskSelection, parts: MaskDisplayPart[]): MaskEdit {
	const { value, start, end } = previous;
	if (start === 0 && end === value.length) return edit;
	const fixed = parts.find(
		(part) =>
			part.token.type === 'fixed' &&
			start >= part.start &&
			end <= part.end &&
			start < part.end &&
			end > part.start,
	);
	const prefix = value.slice(0, start);
	const suffix = value.slice(end);
	if (
		!fixed ||
		edit.raw.length < prefix.length + suffix.length ||
		!edit.raw.startsWith(prefix) ||
		!edit.raw.endsWith(suffix)
	) {
		return edit;
	}
	const inserted = edit.raw.slice(start, edit.raw.length - suffix.length);
	return {
		...edit,
		raw: `${value.slice(0, fixed.end)}${inserted}${value.slice(fixed.end)}`,
		caret: fixed.end + inserted.length,
		before: { value, start: fixed.end, end: fixed.end },
	};
}

/**
 * Replays the retained slots with their original literals. Even when the selection covered a
 * literal, it still marks the boundary between the slots, such as the skipped optional slot and
 * the digits after `AB-` in `[0]{AB}-00`. A covered literal of an optional section goes with the selection,
 * as in IMask, so it shows again only while a later slot holds a character: deleting `-4` from `123-4` for
 * `000[-00]` leaves `123`.
 */
function readAfterCut(
	previous: string,
	cut: { start: number; end: number },
	parts: MaskDisplayPart[],
	tokens: MaskToken[],
): string {
	const origins = new Map<number, MaskToken>();
	let text = '';
	for (const { token, start, end } of parts) {
		const removed =
			token.type === 'input'
				? start < cut.end && end > cut.start
				: token.optional === true && start >= cut.start && end <= cut.end;
		if (removed) continue;
		origins.set(text.length, token);
		text += previous.slice(start, end);
	}
	return readMask(text, tokens, origins).value;
}

/**
 * The display left when the removed range lies within the optional literals that end it and touches a separator:
 * the section it opens closes, with the sections nested in it and the ones after it. The literals of the
 * enclosing section and of the sections before keep their place.
 *
 * @remarks Sections are numbered in pattern order, an outer section before the sections nested in it, so the
 * sections to close are those numbered from the touched one on.
 */
function displayAfterClosingSection(
	parts: MaskDisplayPart[],
	previous: string,
	start: number,
	end: number,
): string | undefined {
	let first = parts.length;
	while (first > 0 && parts[first - 1].token.type === 'literal' && parts[first - 1].token.optional === true) {
		first -= 1;
	}
	const run = parts.slice(first);
	if (run.length === 0 || start < run[0].start || end > run[run.length - 1].end) return undefined;
	const touched = run.find((part) => start >= part.start && start < part.end);
	const section = touched && sectionOf(touched.token);
	if (section === undefined) return undefined;
	const kept = run.filter((part) => (sectionOf(part.token) ?? 0) < section);
	return `${previous.slice(0, run[0].start)}${kept.map((part) => previous.slice(part.start, part.end)).join('')}`;
}

function sectionOf(token: MaskToken): number | undefined {
	return token.type === 'input' ? undefined : token.section;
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

	const parts = maskDisplayParts(previous, tokens);
	const ranges = parts.filter(({ token }) => token.type === 'input');
	const covered = ranges.some((slot) => slot.start < end && slot.end > start);
	const before = ranges.filter((slot) => slot.end <= start).length;
	const keep = (): MaskEditResult => ({
		value: previous,
		caret: Math.min(Math.max(start, ranges[0]?.start ?? 0), previous.length),
	});
	let cut = { start, end };
	let slotsBefore = before;
	if (!covered) {
		const closed = displayAfterClosingSection(parts, previous, start, end);
		if (closed !== undefined) {
			return { value: closed, caret: closed.length };
		}
		const selected = edit.before?.value === previous && edit.before.start !== edit.before.end;
		const aimed = direction === 'backward' ? before - 1 : before;
		const slot = ranges[aimed];
		if (selected || (!slot && ranges.length > 0)) return keep();
		if (!slot) return { value: '', caret: 0 };
		cut = slot;
		if (direction === 'backward') slotsBefore = aimed;
	}

	const value = readAfterCut(previous, cut, parts, tokens);
	return value === previous ? keep() : { value, caret: caretAfterSlots(value, tokens, slotsBefore) };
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
 * first slot is filled, such as `+7` for `7` typed into `+{7} 000`. A partial match shows only its typed
 * characters. Deleting can clear that prefix.
 */
export function applyMaskEdit(edit: MaskEdit, pattern: string, definitions?: MaskDefinitions): MaskEditResult {
	const tokens = parseMaskPattern(pattern, definitions);
	if (edit.deletion) {
		const deleted = applyDeletion({ ...edit, deletion: edit.deletion }, tokens);
		if (deleted) return deleted;
	}

	let origins: ReadonlyMap<number, MaskToken> | undefined;
	let current = edit;
	if (edit.insertion && edit.before) {
		const parts = maskDisplayParts(edit.before.value, tokens);
		current = afterFixedText(edit, edit.before, parts);
		if (current.before) origins = insertionOrigins(current, current.before, parts);
	}
	const read = readMask(current.raw, tokens, origins);
	if (!read.value && current.insertion && read.prefix) {
		return { value: read.prefix, caret: read.prefix.length };
	}
	const before = Array.from(readMask(current.raw.slice(0, current.caret), tokens, origins).input).length;
	if (current !== edit && current.before) {
		const kept = Array.from(readMask(current.raw.slice(0, current.before.start), tokens, origins).input).length;
		if (before === kept) return { value: read.value, caret: caretBeforeSlot(read.value, tokens, kept) };
	}
	return { value: read.value, caret: caretAfterSlots(read.value, tokens, before) };
}
