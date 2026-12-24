import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, onEvent, prop, ref } from '@ecopages/radiant';
import { emitValueEvents } from '@/lib/form/value-events';
import { createEventListenerController } from '../../../controllers/event-listener-controller';

export type RuiOneTimeCodeCharacters = 'digits' | 'letters-and-digits';

export type RuiOneTimeCodeElementProps = {
	/** Which characters the code can have. The rest are left out as the user types or pastes. Default: `digits`. */
	characters?: RuiOneTimeCodeCharacters;
};

/** Detail of `rui-complete`. */
export type RuiOneTimeCodeCompleteDetail = { value: string };

const NOT_IN_CODE: Record<RuiOneTimeCodeCharacters, RegExp> = {
	digits: /\D/g,
	'letters-and-digits': /[^a-z\d]/gi,
};

/**
 * `<rui-one-time-code>` — cleans up what goes into a one-time code field and marks the cell the user is at.
 *
 * The custom element is a behavior host: it does not render the field. Place light-DOM children that match the
 * contract below, or use the `RuiOneTimeCode` view, which stamps the same targets.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `[data-ref="input"]` — one native `<input>` with `maxlength`. It holds the value, the name, the validity and the
 *   label, so it is the form control; the host is not.
 *
 * Optional:
 * - `[data-code-cell]` — one per character, decorative. Host sets `data-active` on the one the next character goes to.
 *
 * @element rui-one-time-code
 *
 * @attr {('digits'|'letters-and-digits')} characters - Which characters the code can have. Default: `digits`.
 *
 * @fires rui-complete - The input just became full. A bubbling, composed `CustomEvent` whose `detail` is `{ value }`,
 *   dispatched on the host after the input's own `input` event.
 *
 * @remarks
 * The field works before this script runs and without it: the browser fills it from a message, pastes into it and
 * validates it. The script adds that spaces and dashes in a pasted code are dropped instead of taking the place of
 * its last characters, and the mark on the current cell.
 */
@customElement('rui-one-time-code')
export class RuiOneTimeCode extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiOneTimeCodeElementProps;

	@prop({ type: String, defaultValue: 'digits' }) characters: RuiOneTimeCodeCharacters;

	@ref('input') inputTarget: HTMLInputElement | null;

	/** What the input held when an input method started writing in it, and `null` while none does. */
	private valueBeforeComposition: string | null = null;

	constructor() {
		super();
		const markCell = () => this.markCell();
		createEventListenerController(this, {
			getTarget: () => document,
			type: 'selectionchange',
			listener: markCell,
		});
		createEventListenerController(this, {
			getTarget: () => this,
			type: ['focusin', 'focusout'],
			listener: markCell,
		});
	}

	/**
	 * @remarks `beforeinput` comes before the browser cuts the text to `maxlength`, for typing, pasting and dropping
	 * alike, so a cleaned code keeps all its characters. Text from an input method is cleaned once it is final.
	 */
	@onEvent({ ref: 'input', type: 'beforeinput' })
	onBeforeInput(event: InputEvent): void {
		const input = this.inputTarget;
		if (!input || event.isComposing || event.data === null) {
			return;
		}
		const text = this.clean(event.data);
		if (text === event.data) {
			return;
		}
		event.preventDefault();
		const start = input.selectionStart ?? input.value.length;
		const end = input.selectionEnd ?? start;
		const room = input.maxLength - input.value.length + (end - start);
		const inserted = text.slice(0, Math.max(0, room));
		if (inserted === '') {
			return;
		}
		input.setRangeText(inserted, start, end, 'end');
		emitValueEvents(input, { commit: true });
	}

	@onEvent({ ref: 'input', type: 'input' })
	onInput(): void {
		this.markCell();
		if (this.valueBeforeComposition === null) {
			this.announceComplete();
		}
	}

	@onEvent({ ref: 'input', type: 'compositionstart' })
	onCompositionStart(): void {
		this.valueBeforeComposition = this.inputTarget?.value ?? null;
	}

	@onEvent({ ref: 'input', type: 'compositionend' })
	onCompositionEnd(): void {
		const input = this.inputTarget;
		const before = this.valueBeforeComposition;
		this.valueBeforeComposition = null;
		if (!input || input.value === before) {
			return;
		}
		const code = this.clean(input.value);
		if (code === input.value) {
			this.announceComplete();
			return;
		}
		input.value = code;
		emitValueEvents(input, { commit: true });
	}

	/** @remarks An input method can write full-width characters, which are the same characters to a reader. */
	private clean(text: string): string {
		return text.normalize('NFKC').replace(NOT_IN_CODE[this.characters], '');
	}

	private announceComplete(): void {
		const input = this.inputTarget;
		if (input && input.value.length === input.maxLength) {
			this.dispatchEvent(
				new CustomEvent<RuiOneTimeCodeCompleteDetail>('rui-complete', {
					bubbles: true,
					composed: true,
					detail: { value: input.value },
				}),
			);
		}
	}

	private markCell(): void {
		const input = this.inputTarget;
		const cells = this.querySelectorAll('[data-code-cell]');
		const active = input?.matches(':focus') ? Math.min(input.selectionStart ?? 0, cells.length - 1) : -1;
		cells.forEach((cell, index) => cell.toggleAttribute('data-active', index === active));
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-one-time-code': RuiOneTimeCode;
	}
}
