import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, event, onEvent, onUpdated, prop, query, ref } from '@ecopages/radiant';
import { warnOnceInDevelopment } from '@ecopages/radiant/helpers/dev-warnings';
import { isServer } from '@ecopages/radiant/is-server';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { createMutationController } from '../../../controllers/mutation-controller';

export type RuiComposerStatus = 'ready' | 'sending' | 'streaming' | 'error';

export type RuiComposerProps = {
	/**
	 * What the app is doing with the last message. Default: `ready`.
	 *
	 * @remarks `sending` and `streaming` hold back another send and show the stop button, and `error` shows `error`.
	 */
	status?: RuiComposerStatus;
	/** Why sending failed, shown while `status` is `error`. */
	error?: string;
	/** Sends with no text and no file too. Default: `false`. */
	allowEmpty?: boolean;
};

const GROWS_IN_CSS = 'field-sizing';

/** The usual limit of browsers and systems for the pause in a double press. */
const DOUBLE_PRESS_MS = 500;

/**
 * `<rui-composer>` — a form that writes a message: a growing text field, tools, and send and stop.
 *
 * The custom element is a behavior host: it does not render the form. Place light-DOM children that match the contract
 * below, or use the `RuiComposer` view and its parts, which stamp the same targets.
 *
 * ## Light-DOM contract
 *
 * Required:
 * - `<form data-ref="form">` — a native form, so it sends before the script runs.
 * - `[data-composer-input]` — what the reader writes in, and the only one: a `<textarea>`, or an editor of your own. Host
 *   reads its `value`, or its text when it has none.
 * - `[data-ref="send"]` — submit button. Host sets `aria-disabled` while a send is held back, and hides it while the
 *   stop button shows.
 *
 * Optional:
 * - `[data-ref="stop"]` — button shown while sending and streaming. Leave it out when a send cannot be stopped: then
 *   the send button stays, held back.
 * - `[data-ref="error"]` — `role="alert"`; host writes the error, and sets `aria-live="polite"` while it updates a reason.
 *
 * A chosen file in a file input of the form is something to send too. While such an input holds the form back, as
 * `rui-attachment-list` does during an upload, the element writes the reason in `[data-ref="error"]` and keeps it up
 * to date, and focus stays where it is.
 *
 * An editor of your own takes part in the form as a form-associated element or through a hidden input.
 *
 * @element rui-composer
 *
 * @attr {('ready'|'sending'|'streaming'|'error')} status - What the app is doing with the last message. Default: `ready`.
 * @attr {string} error - Why sending failed. Default: `''`.
 * @attr {boolean} allow-empty - Sends with no text and no file too. Default: `false`.
 *
 * @fires rui-stop - The stop button was pressed.
 *
 * @remarks
 * Listen to the form's own `submit`, which bubbles. Prevent it, read `new FormData(form)`, and call `form.reset()` once
 * the text is no longer needed. The element holds back a `submit` with nothing in it, or during a send.
 *
 * Enter sends and Shift+Enter adds a line. Enter that ends a composition, as in Japanese, only ends it.
 */
@customElement('rui-composer')
export class RuiComposer extends RadiantElement {
	declare readonly [JSX_PROPS]?: RuiComposerProps;

	@prop({ type: String, reflect: true, defaultValue: 'ready' }) status: RuiComposerStatus;
	@prop({ type: String, defaultValue: '' }) error: string;
	@prop({ type: Boolean, defaultValue: false }) allowEmpty: boolean;

	@ref('form') formTarget: HTMLFormElement | null;
	@ref('send') sendTarget: HTMLButtonElement | null;
	@ref('stop') stopTarget: HTMLButtonElement | null;
	@ref('error') errorTarget: HTMLElement | null;

	@query('[data-composer-input]') inputTarget: HTMLElement | null;

	@event({ name: 'rui-stop', bubbles: true, composed: true })
	stopEvent: EventEmitter<void>;

	/** When send or stop was last pressed, on the clock of `event.timeStamp`. */
	private lastPress = -Infinity;

	/** The file input whose reason to hold the send back is in the error line. */
	private blockingInput: HTMLInputElement | null = null;

	/** @remarks The app can add or replace a part at any time, such as the stop button once it can cancel. */
	private readonly partChanges = createMutationController(this, {
		getTarget: () => this.formTarget,
		options: { childList: true, subtree: true },
		onMutate: () => this.syncParts(),
	});

	/** @remarks The element can connect before its parts are in it, so what watches them attaches here again. */
	protected override onConnected(): void {
		this.partChanges.attach();
		this.syncParts();
	}

	private syncParts(): void {
		this.syncStatus();
		this.syncBlocked();
		this.grow();
		if (this.formTarget && this.querySelectorAll('[data-composer-input]').length !== 1) {
			warnOnceInDevelopment('rui-composer:input', () => {
				return '[@ecopages/radiant-ui] A rui-composer needs one text field. Place one RuiComposerInput, or mark one element with `data-composer-input`.';
			});
		}
	}

	/**
	 * @remarks
	 * Focus on the button that hides goes to the text field, not to the button that takes its place: a second press
	 * there would stop the reply just asked for.
	 *
	 * Not on the server: without the script nothing can be stopped, and only send has to show.
	 */
	@onUpdated('status')
	syncStatus(): void {
		if (isServer) return;
		const { sendTarget: send, stopTarget: stop } = this;
		const [shown, hidden] = stop && this.isBusy() ? [stop, send] : [send, stop];
		if (shown) shown.hidden = false;
		if (hidden) {
			const { activeElement } = this.getRootNode() as Document | ShadowRoot;
			if (hidden === activeElement) this.inputTarget?.focus();
			hidden.hidden = true;
		}
		for (const button of [send, stop]) button?.toggleAttribute('data-busy', this.status === 'sending');
		this.syncSendable();
	}

	@onUpdated(['status', 'error'])
	syncError(): void {
		this.showError(this.status === 'error' ? this.error : '');
	}

	private showError(text: string): void {
		this.errorTarget?.removeAttribute('aria-live');
		if (this.errorTarget) this.errorTarget.textContent = text;
		this.blockingInput = null;
	}

	/**
	 * Says here why a file input holds the send back, in place of the browser, which would move focus to that input.
	 *
	 * @remarks Another field that is not valid is left to the browser.
	 */
	@onEvent({ host: true, type: 'invalid', options: { capture: true } })
	onInvalid(event: Event): void {
		const input = event.target;
		if (!isFileInput(input) || input.form !== this.formTarget || !input.validity.customError) return;
		event.preventDefault();
		this.showError(input.validationMessage);
		this.blockingInput = input;
	}

	/**
	 * @remarks
	 * The reason changes without an event when a failed upload is tried again; the list of files changes then. A later
	 * reason is polite: only a send that is held back may interrupt, and the outcome of each upload is read out as well.
	 */
	private syncBlocked(): void {
		const { blockingInput: input, errorTarget } = this;
		if (!input) return;
		if (!input.validity.customError || input.form !== this.formTarget) this.syncError();
		else if (errorTarget && errorTarget.textContent !== input.validationMessage) {
			errorTarget.setAttribute('aria-live', 'polite');
			errorTarget.textContent = input.validationMessage;
		}
	}

	@onEvent({ ref: 'form', type: 'input' })
	onInput(event: Event): void {
		if (!isFileInput(event.target)) this.lastPress = -Infinity;
		this.syncBlocked();
		this.grow();
		this.syncSendable();
	}

	/** @remarks The event fires before the browser empties the fields, hence the timeout. */
	@onEvent({ ref: 'form', type: 'reset' })
	onReset(): void {
		setTimeout(() => {
			if (this.blockingInput) this.syncError();
			this.grow();
			this.syncSendable();
		}, 0);
	}

	/**
	 * @remarks
	 * Safari ends the composition before its Enter arrives, and marks that Enter with the key code `229`.
	 *
	 * An Enter that is held down since it pressed stop, or the second of two quick ones, arrives here because focus moved
	 * to the text field. It does not send the draft in it.
	 */
	@onEvent({ selector: '[data-composer-input]', type: 'keydown' })
	onInputKeydown(event: KeyboardEvent): void {
		const composing = event.isComposing || event.keyCode === 229;
		if (event.key !== 'Enter' || event.shiftKey || event.altKey || composing || event.defaultPrevented) return;
		event.preventDefault();
		if (event.repeat || this.isSoonAfterPress(event)) return;
		if (this.isSendable()) this.formTarget?.requestSubmit(this.sendTarget);
	}

	/** @remarks A capture listener, so a held back send never reaches the app's own listener. */
	@onEvent({ host: true, type: 'submit', options: { capture: true } })
	onSubmit(event: SubmitEvent): void {
		if (event.target !== this.formTarget || this.isSendable()) return;
		event.preventDefault();
		event.stopPropagation();
	}

	/**
	 * @remarks
	 * A press with a pointer leaves focus where it is, so the text field keeps it, and a touch keyboard stays open or
	 * closed as it was.
	 */
	@onEvent({ selector: '[data-ref="send"], [data-ref="stop"]', type: 'mousedown' })
	onButtonPress(event: MouseEvent): void {
		event.preventDefault();
	}

	/**
	 * @remarks
	 * Send and stop take each other's place at once, so the second half of a double click or tap lands on the other one.
	 * It is ignored: it would stop the reply just asked for, or send the draft after a stop. For a mouse the browser
	 * tells it by `detail`, which follows the user's double click speed. Not every browser counts taps there, so for
	 * those the time tells. Somebody who keeps pressing does stop: with the third click of a mouse, or the first tap after
	 * half a second. A key has `detail` 0.
	 */
	@onEvent({ selector: '[data-ref="send"], [data-ref="stop"]', type: 'click' })
	onButtonClick(event: PointerEvent): void {
		const isSecond =
			event.pointerType === 'mouse' ? event.detail === 2 : event.detail > 0 && this.isSoonAfterPress(event);
		if (isSecond) {
			event.preventDefault();
			return;
		}
		this.lastPress = event.timeStamp;
		if (this.stopTarget?.contains(event.target as Node)) this.stopEvent.emit();
	}

	private isSoonAfterPress(event: Event): boolean {
		return event.timeStamp - this.lastPress < DOUBLE_PRESS_MS;
	}

	private isBusy(): boolean {
		return this.status === 'sending' || this.status === 'streaming';
	}

	private isSendable(): boolean {
		if (this.isBusy() || !this.formTarget) return false;
		return this.allowEmpty || this.readText().trim() !== '' || this.hasFiles();
	}

	private hasFiles(): boolean {
		return Array.from(this.formTarget?.elements ?? []).some((control) => {
			return isFileInput(control) && !control.disabled && control.files!.length > 0;
		});
	}

	private readText(): string {
		const input = this.inputTarget as (HTMLElement & { value?: unknown }) | null;
		return typeof input?.value === 'string' ? input.value : (input?.textContent ?? '');
	}

	/** @remarks Not on the server: without the script the button has to look usable, because the browser sends the form. */
	@onUpdated('allowEmpty')
	syncSendable(): void {
		if (isServer) return;
		this.sendTarget?.setAttribute('aria-disabled', String(!this.isSendable()));
	}

	/** Grows the text field with its text where CSS cannot. */
	private grow(): void {
		const field = this.querySelector('textarea[data-composer-input]');
		if (!(field instanceof HTMLTextAreaElement) || CSS.supports(GROWS_IN_CSS, 'content')) return;
		field.style.blockSize = 'auto';
		field.style.blockSize = `${field.scrollHeight}px`;
	}
}

function isFileInput(target: EventTarget | null): target is HTMLInputElement {
	return target instanceof HTMLInputElement && target.type === 'file';
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-composer': RuiComposer;
	}
}
