import { cx } from '@/lib/cx';
import { inputHints } from '@/lib/input-hints';
import { maskToPlaceholder, parseMaskPattern, type MaskDefinitions } from '@/lib/mask';
import { applyMaskEdit, type MaskSelection } from '@/lib/mask/mask-edit';
import type { NativeInputProps } from '@/lib/native-element-props';
import { RUI_CONTROL_ATTR } from '@/lib/form/control-protocol';

export type RuiInputProps = NativeInputProps & {
	value?: string;
	type?: string;
	placeholder?: string;
	disabled?: boolean;
	name?: string;
	/**
	 * Pattern mask. `0` = digit, `a` = letter, `*` = any char, `{text}` = fixed text, `[...]` = optional section,
	 * `\` escapes the next character. See `parseMaskPattern`.
	 *
	 * @example `+{7}(000)000-00-00`
	 */
	mask?: string;
	/** Extra slot characters for `mask`, each mapped to a kind or a regular expression. */
	definitions?: MaskDefinitions;
};

/**
 * What a masked input keeps between the events of an IME composition.
 *
 * @remarks Held per element, not per render: a re-render between `compositionstart` and `compositionend` rebinds
 * the handlers, and state in their closure would be lost.
 */
interface CompositionState {
	/** The selection when the composition started, so its commit is read as one insertion. */
	selection?: MaskSelection;
	/**
	 * The value the composition was published with on `compositionend`.
	 *
	 * @remarks Safari fires an `input` event after `compositionend`. Compare its DOM value with the published
	 * value before masking, since the DOM can already contain generated literals. Chrome fires no such event, so the
	 * value stays set until the next `input`, which is skipped only when it leaves the DOM equal to the published
	 * value: a no-op edit, so nothing is lost.
	 */
	published?: string;
}

const compositions = new WeakMap<HTMLInputElement, CompositionState>();

function compositionOf(input: HTMLInputElement): CompositionState {
	let state = compositions.get(input);
	if (!state) {
		state = {};
		compositions.set(input, state);
	}
	return state;
}

function callHandler(
	handler: RuiInputProps['on:input' | 'on:beforeinput' | 'on:compositionstart' | 'on:compositionend'],
	event: Event,
) {
	if (typeof handler === 'function') {
		(handler as (event: Event) => void)(event);
	} else if (handler != null && typeof handler === 'object' && 'handleEvent' in handler) {
		(handler as { handleEvent(event: Event): void }).handleEvent(event);
	}
}

/**
 * Presentational wrapper around a native `<input>`.
 *
 * Pass `mask` to format entry as a pattern. The text the user types, pastes or edits is read with the mask,
 * so no character that fits a slot is lost and the caret stays after the character just typed. Typing the
 * start of a fixed prefix displays the part that matched. Typing an optional separator such as the
 * `-` in `000[-00]` opens the section. The mask formats IME text on `compositionend` and passes the
 * event to `on:input`.
 * No custom element — Field owns labeling, `aria-*`, and validation wiring.
 * Native `<input>` attributes (`required`, `autocomplete`, `pattern`, …) are part of the props type.
 *
 * @remarks
 * Sets `data-rui-control` for `RuiField` discovery. Height uses `--size-control-md`
 * (shared with `RuiButton`) and `--radius-control` corners so form rows align.
 * Invalid state styles key off `aria-invalid` via the `error` role. An authored `placeholder` and an authored
 * `inputmode` win over the ones the mask would give; without `inputmode`, a mask whose slots are all digits
 * sets `numeric`.
 *
 * @cssclass rui-input - Input root; control-height, rounded, bordered surface.
 */
export function RuiInput(props: RuiInputProps) {
	const {
		class: className,
		type = 'text',
		mask,
		definitions,
		placeholder,
		inputmode,
		'on:input': onInput,
		'on:beforeinput': onBeforeInput,
		'on:compositionstart': onCompositionStart,
		'on:compositionend': onCompositionEnd,
		...host
	} = props;

	const tokens = mask ? parseMaskPattern(mask, definitions) : undefined;
	const resolvedPlaceholder = placeholder ?? (mask ? maskToPlaceholder(mask, definitions) : undefined);
	const digitsOnly = tokens?.every((token) => token.type !== 'input' || token.kind === 'digit') ?? false;
	const resolvedInputmode = inputmode ?? (digitsOnly ? inputHints('numeric').inputmode : undefined);

	let before: MaskSelection | undefined;
	const selectionOf = (event: Event): MaskSelection | undefined => {
		const { value, selectionStart, selectionEnd } = event.target as HTMLInputElement;
		return selectionStart === null || selectionEnd === null
			? undefined
			: { value, start: selectionStart, end: selectionEnd };
	};

	const handleBeforeInput = (event: Event) => {
		before = selectionOf(event);
		callHandler(onBeforeInput, event);
	};

	const handleCompositionStart = (event: Event) => {
		compositionOf(event.target as HTMLInputElement).selection = selectionOf(event);
		callHandler(onCompositionStart, event);
	};

	const commit = (event: Event, inputType?: string) => {
		if (!mask) return;
		const input = event.target as HTMLInputElement;
		const direction = inputType?.startsWith('delete')
			? inputType.includes('Backward')
				? 'backward'
				: 'forward'
			: undefined;
		const { value, caret } = applyMaskEdit(
			{
				raw: input.value,
				caret: input.selectionStart ?? input.value.length,
				before,
				deletion: direction && before ? { direction, previous: before.value } : undefined,
				insertion: inputType?.startsWith('insert') ?? false,
			},
			mask,
			definitions,
		);
		before = undefined;
		if (input.value !== value) {
			input.value = value;
		}
		if (input.selectionStart !== null && (input.selectionStart !== caret || input.selectionEnd !== caret)) {
			input.setSelectionRange(caret, caret);
		}
		callHandler(onInput, event);
	};

	const handleInput = (event: Event) => {
		const { inputType, isComposing } = event as InputEvent;
		if (isComposing) {
			before = undefined;
			return;
		}
		const input = event.target as HTMLInputElement;
		const state = compositionOf(input);
		const { published } = state;
		state.published = undefined;
		if (input.value === published) {
			before = undefined;
			return;
		}
		commit(event, inputType);
	};

	const handleCompositionEnd = (event: Event) => {
		const input = event.target as HTMLInputElement;
		const state = compositionOf(input);
		before = state.selection;
		state.selection = undefined;
		commit(event, 'insertFromComposition');
		state.published = input.value;
		callHandler(onCompositionEnd, event);
	};

	return (
		<input
			{...host}
			type={type}
			placeholder={resolvedPlaceholder}
			on:beforeinput={mask ? handleBeforeInput : onBeforeInput}
			on:input={mask ? handleInput : onInput}
			on:compositionstart={mask ? handleCompositionStart : onCompositionStart}
			on:compositionend={mask ? handleCompositionEnd : onCompositionEnd}
			inputmode={resolvedInputmode}
			{...{ [RUI_CONTROL_ATTR]: '' }}
			data-rui-control-type="text"
			class={cx('rui-input', className)}
		/>
	);
}
