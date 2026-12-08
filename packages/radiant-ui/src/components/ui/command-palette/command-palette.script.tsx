import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, event, onEvent, prop, query, ref, state } from '@ecopages/radiant';
import { isServer } from '@ecopages/radiant/is-server';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { uniqueId } from '@/lib/unique-id';
import type { WithoutChildren } from '../../../lib/without-children';
import { clearCollectionActive, setCollectionActive } from '../../../controllers/collection-navigation';
import { wrapCollectionIndex } from '../../../controllers/collection-index';
import { CommandPaletteDialog, CommandPaletteTrigger } from './command-palette';
import { createResultNodes } from './command-palette-dom';
import {
	flattenGroups,
	groupItems,
	type CommandPaletteGroup,
	type CommandPaletteItem,
	type CommandPaletteSearch,
} from './command-palette-items';
import { addRecent, readRecents, writeRecents, type RecentItem } from './command-palette-recents';

export type { CommandPaletteGroup, CommandPaletteItem, CommandPaletteSearch } from './command-palette-items';

export type RuiCommandPaletteProps = {
	/** Accessible name of the trigger, the dialog, the input and the results. Default: `Search`. */
	label?: string;
	/** Placeholder of the search input. Default: `Search...`. */
	placeholder?: string;
	/** Milliseconds to wait after the last keystroke before searching. Default: `150`. */
	debounce?: number;
	/** Shortest trimmed query that runs a search; a shorter one clears the results and shows recents. Default: `1`. */
	minQueryLength?: number;
	/** Whether Cmd or Ctrl plus K toggles the palette. Default: `true`. */
	shortcut?: boolean;
	/** Whether `/` opens the palette. Default: `false`. */
	slashShortcut?: boolean;
	/** `localStorage` key that keeps recent selections. Recents are off when it is empty. */
	recentStorageKey?: string;
	/** Most recent selections to keep and show. Default: `5`. */
	maxRecent?: number;
	/** Finds the items for a query. Property only. */
	search?: CommandPaletteSearch;
	/** Status text while a search runs. Default: `Searching...`. */
	searchingText?: string;
	/** Status text when a search finds nothing; `{query}` is replaced by the query. Default: `No results for "{query}"`. */
	noResultsText?: string;
	/** Announcement of the result count; `{count}` is replaced by the number. Default: `{count} results`. */
	resultCountText?: string;
	/** Announcement for exactly one result. Default: `1 result`. */
	resultCountOneText?: string;
	/** Message when `search` rejects. Default: `Search failed.`. */
	errorText?: string;
	/** Label of the button that runs the failed search again. Default: `Retry`. */
	retryText?: string;
	/** Accessible name of the close button. Default: `Close`. */
	closeText?: string;
	/** Heading of the recent selections. Default: `Recent`. */
	recentText?: string;
	/** Key hint for moving through results. Default: `Navigate`. */
	navigateHint?: string;
	/** Key hint for choosing a result. Default: `Select`. */
	selectHint?: string;
	/** Key hint for closing. Default: `Close`. */
	closeHint?: string;
};

export type RuiCommandPaletteSelectDetail = { item: CommandPaletteItem };

type Phase = 'idle' | 'searching' | 'done' | 'error';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function isEditable(target: EventTarget | null): boolean {
	return target instanceof HTMLElement && (EDITABLE_TAGS.has(target.tagName) || target.isContentEditable);
}

function isToggleKey(event: KeyboardEvent): boolean {
	return (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k';
}

function isSlashKey(event: KeyboardEvent): boolean {
	return !event.metaKey && !event.ctrlKey && !event.altKey && event.key === '/';
}

function usesCommandKey(): boolean {
	if (typeof navigator === 'undefined') {
		return false;
	}
	const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform;
	return /mac|iphone|ipad/i.test(platform ?? navigator.platform ?? '');
}

/**
 * `<rui-command-palette>` — a search-engine-agnostic command palette: a trigger and a modal dialog with a search
 * input and grouped results.
 *
 * The host never searches and never navigates. It calls the `search` property for each query, lists what comes back,
 * and emits `rui-select` when the visitor chooses an item; the page decides what that means (follow `item.href`
 * through its router, run a command). The host `render()`s the trigger and, while open, the dialog, so the server
 * output is the trigger alone and there is no authored child contract.
 *
 * Implements the WAI-ARIA APG Combobox pattern (list autocomplete with manual selection) inside the Dialog (Modal)
 * pattern. DOM focus stays in the input: it carries `role="combobox"`, `aria-expanded`, `aria-controls`,
 * `aria-autocomplete="list"` and `aria-activedescendant`, and Arrow Down and Arrow Up move the active option, wrapping
 * at both ends. Enter chooses the active option, or the first one when none is active. Escape closes. Home and End
 * keep their text-editing meaning. Options have stable ids and `aria-selected` on the active one, a group is a
 * `role="group"` named by its visible heading, and an option is named by its plain label then description, so the
 * `<mark>` that highlights a match never reaches its name.
 *
 * ## Search
 *
 * `search(query, { signal })` returns `Promise<readonly CommandPaletteItem[]>`. Items group by `group` in order of
 * first appearance, and items with no group come first, ungrouped. Searches start `debounce` ms after the last
 * keystroke and only for a trimmed query of at least `min-query-length`; a shorter query clears the results and
 * shows the recents. Starting a search aborts the previous one through its `signal`, and a result that is not for the
 * latest search is dropped even when `search` ignores the signal. A rejection shows `error-text` and a Retry button
 * that runs the current query again; nothing is remembered about the failure. While the results are not for the text
 * in the input, Enter does nothing, so a choice never lands on a stale list.
 *
 * ## Shortcuts
 *
 * Cmd or Ctrl plus K toggles the palette (`shortcut`, on by default) and `/` opens it (`slash-shortcut`). Both are
 * ignored while composing text (IME) and when the key press comes from an input, textarea, select or
 * content-editable element, except Cmd or Ctrl plus K from the palette's own input, which closes it. Each element
 * adds one `keydown` listener on `window` while connected, and one that already handled a key press makes the
 * others skip it. Enable `shortcut` on one palette only. To open it from another control, call `open()` on that one
 * palette.
 *
 * ## Recents
 *
 * With `recent-storage-key`, a selected item is stored as `{ id, label, description, group, href }` (newest first,
 * one entry per `id`, at most `max-recent`) and listed under `recent-text` while the query is empty. Reading and
 * writing storage never throws, and an entry that is not of that shape is ignored.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 *
 * @element rui-command-palette
 * @attr {string} label - Accessible name of the trigger, dialog, input and results. Default: `Search`.
 * @attr {string} placeholder - Placeholder of the search input. Default: `Search...`.
 * @attr {number} debounce - Milliseconds after the last keystroke before searching. Default: `150`.
 * @attr {number} min-query-length - Shortest trimmed query that searches. Default: `1`.
 * @attr {boolean} shortcut - Cmd or Ctrl plus K toggles the palette. Default: `true`.
 * @attr {boolean} slash-shortcut - `/` opens the palette. Default: `false`.
 * @attr {string} recent-storage-key - `localStorage` key for recents; off when empty.
 * @attr {number} max-recent - Most recents kept and shown. Default: `5`.
 * @attr {string} searching-text - Default: `Searching...`.
 * @attr {string} no-results-text - `{query}` is replaced. Default: `No results for "{query}"`.
 * @attr {string} result-count-text - `{count}` is replaced. Default: `{count} results`.
 * @attr {string} result-count-one-text - Default: `1 result`.
 * @attr {string} error-text - Default: `Search failed.`.
 * @attr {string} retry-text - Default: `Retry`.
 * @attr {string} close-text - Accessible name of the close button. Default: `Close`.
 * @attr {string} recent-text - Heading of the recents. Default: `Recent`.
 * @attr {string} navigate-hint - Default: `Navigate`.
 * @attr {string} select-hint - Default: `Select`.
 * @attr {string} close-hint - Default: `Close`.
 * @fires rui-select - A result was chosen; `detail.item` is the `CommandPaletteItem`. Bubbles and is composed. The
 * palette closes right after the event, and it never sets `window.location` or follows `item.href`.
 *
 * @cssprop --rui-command-palette-max-width - Dialog surface max inline size. Default: `36rem`.
 * @cssprop --rui-command-palette-results-max-height - Results list max block size. Default: `min(24rem, 60vh)`.
 * @cssprop --rui-command-palette-top - Space above the dialog surface. Default: `min(12vh, 6rem)`.
 *
 * @remarks
 * Derived Tree: the host owns the tree, so the dialog and its input are created on open and removed on close, which
 * also resets the query and results. The results are painted imperatively from private state, because the list
 * changes on every response and a re-render must not replace the input; `updated()` paints again after any render.
 * Search is not a form control, so the input is not form-associated and the host has no `value`.
 *
 * @cssclass rui-command-palette__option - One result; `data-active` marks the active one.
 * @cssclass rui-command-palette__option-label - The label of a result, with `<mark>` around matches.
 * @cssclass rui-command-palette__option-description - The description of a result.
 * @cssclass rui-command-palette__group-heading - The visible name of a group.
 * @cssclass rui-command-palette__group - A `role="group"` of results under a heading.
 */
@customElement('rui-command-palette')
export class RuiCommandPalette extends RadiantElement {
	declare readonly [JSX_PROPS]?: WithoutChildren<RuiCommandPaletteProps>;

	@prop({ type: String, defaultValue: 'Search' }) label: string;
	@prop({ type: String, defaultValue: 'Search...' }) placeholder: string;
	@prop({ type: Number, defaultValue: 150 }) debounce: number;
	@prop({ type: Number, defaultValue: 1 }) minQueryLength: number;
	@prop({ type: Boolean, defaultValue: true }) shortcut: boolean;
	@prop({ type: Boolean, defaultValue: false }) slashShortcut: boolean;
	@prop({ type: String, defaultValue: '' }) recentStorageKey: string;
	@prop({ type: Number, defaultValue: 5 }) maxRecent: number;
	@prop({ type: Object, attribute: false }) search?: CommandPaletteSearch;
	@prop({ type: String, defaultValue: 'Searching...' }) searchingText: string;
	@prop({ type: String, defaultValue: 'No results for "{query}"' }) noResultsText: string;
	@prop({ type: String, defaultValue: '{count} results' }) resultCountText: string;
	@prop({ type: String, defaultValue: '1 result' }) resultCountOneText: string;
	@prop({ type: String, defaultValue: 'Search failed.' }) errorText: string;
	@prop({ type: String, defaultValue: 'Retry' }) retryText: string;
	@prop({ type: String, defaultValue: 'Close' }) closeText: string;
	@prop({ type: String, defaultValue: 'Recent' }) recentText: string;
	@prop({ type: String, defaultValue: 'Navigate' }) navigateHint: string;
	@prop({ type: String, defaultValue: 'Select' }) selectHint: string;
	@prop({ type: String, defaultValue: 'Close' }) closeHint: string;

	@state opened = false;
	@state shortcutHint = 'Ctrl K';

	@ref('trigger') triggerTarget: HTMLElement | null;
	@query('[data-ref="input"]') inputTarget: HTMLInputElement | null;
	@query('[data-ref="listbox"]') listboxTarget: HTMLElement | null;
	@query('[data-ref="status"]') statusTarget: HTMLElement | null;
	@query('[data-ref="error"]') errorTarget: HTMLElement | null;
	@query('[data-ref="error-message"]') errorMessageTarget: HTMLElement | null;

	@event({ name: 'rui-select', bubbles: true, composed: true })
	selectEvent: EventEmitter<RuiCommandPaletteSelectDetail>;

	private readonly uid = uniqueId('rui-command-palette');
	private wasOpened = false;
	private returnFocus: HTMLElement | null = null;
	private query = '';
	private phase: Phase = 'idle';
	private items: CommandPaletteItem[] = [];
	private resultsFor = '';
	private recents: RecentItem[] = [];
	private activeIndex = -1;
	private requestId = 0;
	private controller: AbortController | null = null;
	private timer: ReturnType<typeof setTimeout> | undefined;

	constructor() {
		super();
		this.registerCleanupCallback(() => {
			this.resetSession();
			this.opened = false;
		});
	}

	/** Whether the dialog is open. */
	get isOpen(): boolean {
		return this.opened;
	}

	/**
	 * Opens the dialog and focuses the input. Does nothing while open.
	 *
	 * @remarks Focus returns to the element that had it, or to the trigger when that is the page itself, on close.
	 */
	open(): void {
		if (this.opened) {
			return;
		}
		const active = document.activeElement;
		this.returnFocus = active instanceof HTMLElement && active !== document.body ? active : null;
		this.opened = true;
	}

	/** Closes the dialog and resets the query and results. Does nothing while closed. */
	close(): void {
		if (!this.opened) {
			return;
		}
		this.resetSession();
		this.opened = false;
	}

	/** Opens the dialog when it is closed and closes it when it is open. */
	toggle(): void {
		if (this.opened) {
			this.close();
		} else {
			this.open();
		}
	}

	protected override onConnected(): void {
		if (!isServer && usesCommandKey()) {
			this.shortcutHint = '⌘K';
		}
	}

	protected override updated(): void {
		if (this.opened !== this.wasOpened) {
			this.wasOpened = this.opened;
			if (this.opened) {
				this.onOpened();
			} else {
				this.onClosed();
			}
		}
		this.syncView();
	}

	private onOpened(): void {
		this.recents = readRecents(this.recentStorageKey, this.maxRecent);
		this.inputTarget?.focus();
		this.applyQuery(true);
	}

	/**
	 * @remarks
	 * The dialog's focus trap puts focus back on the element it remembered when the dialog leaves the document. A
	 * browser that does not focus a button on click (Safari) leaves nothing to remember, so focus is put on the
	 * element that had it before opening, or on the trigger, only when it would otherwise be lost.
	 */
	private onClosed(): void {
		const active = document.activeElement;
		if (active && active !== document.body) {
			return;
		}
		const target = this.returnFocus?.isConnected ? this.returnFocus : this.triggerTarget;
		target?.focus();
	}

	private resetSession(): void {
		clearTimeout(this.timer);
		this.cancelSearch();
		this.query = '';
		this.phase = 'idle';
		this.items = [];
		this.resultsFor = '';
		this.activeIndex = -1;
	}

	private cancelSearch(): void {
		this.controller?.abort();
		this.controller = null;
		this.requestId += 1;
	}

	private trimmedQuery(): string {
		return this.query.trim();
	}

	/**
	 * @remarks
	 * A query shorter than `min-query-length` is not searched: the results clear at once, with no debounce, and the
	 * recents show. Otherwise the search starts after `debounce` ms, or now when `immediate`.
	 */
	private applyQuery(immediate: boolean): void {
		clearTimeout(this.timer);
		const query = this.trimmedQuery();
		if (query.length < this.minQueryLength) {
			this.cancelSearch();
			this.phase = 'idle';
			this.items = [];
			this.resultsFor = '';
			this.activeIndex = -1;
			this.syncView();
			return;
		}
		if (immediate || this.debounce <= 0) {
			void this.runSearch(query);
			return;
		}
		this.timer = setTimeout(() => void this.runSearch(this.trimmedQuery()), this.debounce);
	}

	/**
	 * @remarks
	 * `requestId` is the guard against out-of-order results: every search and every cancel moves it on, so a
	 * response, or a rejection such as the `AbortError` of an aborted search, is applied only while it belongs to the
	 * latest search. The guard does not rely on `search` honouring the signal.
	 */
	private async runSearch(query: string): Promise<void> {
		this.cancelSearch();
		const controller = new AbortController();
		this.controller = controller;
		const requestId = this.requestId;
		this.phase = 'searching';
		this.items = [];
		this.activeIndex = -1;
		this.syncView();
		try {
			const found = this.search ? await this.search(query, { signal: controller.signal }) : [];
			if (requestId !== this.requestId) {
				return;
			}
			this.items = [...found];
			this.phase = 'done';
			this.resultsFor = query;
		} catch {
			if (requestId !== this.requestId) {
				return;
			}
			this.items = [];
			this.phase = 'error';
		}
		this.activeIndex = -1;
		this.syncView();
	}

	private currentGroups(): CommandPaletteGroup[] {
		if (this.phase === 'idle') {
			return this.recents.length > 0 ? [{ label: this.recentText, items: this.recents }] : [];
		}
		return groupItems(this.items);
	}

	private currentItems(): CommandPaletteItem[] {
		return flattenGroups(this.currentGroups());
	}

	/** Whether the listed items belong to the text in the input. */
	private isCurrent(): boolean {
		return this.phase === 'idle' || (this.phase === 'done' && this.resultsFor === this.trimmedQuery());
	}

	private statusMessage(): { text: string; kind: 'searching' | 'empty' | 'count' | 'none' } {
		if (this.phase === 'searching') {
			return { text: this.searchingText, kind: 'searching' };
		}
		if (this.phase !== 'done') {
			return { text: '', kind: 'none' };
		}
		if (this.items.length === 0) {
			return { text: this.noResultsText.replaceAll('{query}', this.resultsFor), kind: 'empty' };
		}
		const template = this.items.length === 1 ? this.resultCountOneText : this.resultCountText;
		return { text: template.replaceAll('{count}', String(this.items.length)), kind: 'count' };
	}

	/**
	 * Paints the status, the error and the results from the private state. Idempotent, so a render that follows
	 * can call it again.
	 */
	private syncView(): void {
		const input = this.inputTarget;
		const listbox = this.listboxTarget;
		const status = this.statusTarget;
		const error = this.errorTarget;
		const errorMessage = this.errorMessageTarget;
		if (!this.opened || !input || !listbox || !status || !error || !errorMessage) {
			return;
		}

		const message = this.statusMessage();
		if (status.textContent !== message.text) {
			status.textContent = message.text;
		}
		status.dataset.kind = message.kind;

		const failed = this.phase === 'error';
		error.hidden = !failed;
		errorMessage.textContent = failed ? this.errorText : '';

		const groups = this.currentGroups();
		const count = flattenGroups(groups).length;
		const highlight = this.phase === 'idle' ? '' : this.resultsFor;
		listbox.replaceChildren(...createResultNodes(groups, this.uid, highlight));
		listbox.hidden = count === 0;
		input.setAttribute('aria-expanded', String(count > 0));
		this.activeIndex = Math.min(this.activeIndex, count - 1);
		this.applyActive();
	}

	private options(): HTMLElement[] {
		return Array.from(this.listboxTarget?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
	}

	private applyActive(): void {
		const input = this.inputTarget;
		const options = this.options();
		for (const option of options) {
			option.setAttribute('aria-selected', 'false');
		}
		const active = options[this.activeIndex];
		if (!active) {
			clearCollectionActive(options, input);
			return;
		}
		setCollectionActive(options, options, this.activeIndex, input, `${this.uid}-active`);
		active.setAttribute('aria-selected', 'true');
	}

	private setActive(index: number): void {
		if (index === this.activeIndex) {
			return;
		}
		this.activeIndex = index;
		this.applyActive();
	}

	private move(direction: 1 | -1): void {
		const count = this.options().length;
		if (count === 0) {
			return;
		}
		this.setActive(wrapCollectionIndex(this.activeIndex, direction, count));
	}

	private choose(item: CommandPaletteItem): void {
		this.selectEvent.emit({ item });
		this.remember(item);
		this.close();
	}

	private remember(item: CommandPaletteItem): void {
		if (!this.recentStorageKey) {
			return;
		}
		const stored = readRecents(this.recentStorageKey, this.maxRecent);
		writeRecents(this.recentStorageKey, addRecent(stored, item, this.maxRecent));
	}

	private readonly onInput = (event: Event): void => {
		this.query = (event.target as HTMLInputElement).value;
		this.applyQuery(false);
	};

	private readonly onInputKeydown = (event: KeyboardEvent): void => {
		if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			this.move(event.key === 'ArrowDown' ? 1 : -1);
			return;
		}
		if (event.key === 'Enter') {
			event.preventDefault();
			const items = this.currentItems();
			const item = items[this.activeIndex] ?? items[0];
			if (item && this.isCurrent()) {
				this.choose(item);
			}
		}
	};

	private readonly onRetry = (): void => {
		void this.runSearch(this.trimmedQuery());
	};

	@onEvent({ ref: 'trigger', type: 'click' })
	onTriggerClick(): void {
		this.open();
	}

	@onEvent({ selector: 'rui-dialog', type: 'rui-close' })
	onDialogClose(): void {
		this.close();
	}

	@onEvent({ selector: '[role="listbox"] [role="option"]', type: 'pointermove' })
	onOptionPointerMove(event: Event): void {
		const option = (event.target as Element).closest<HTMLElement>('[role="option"]');
		if (option) {
			this.setActive(Number(option.dataset.index));
		}
	}

	@onEvent({ selector: '[role="listbox"]', type: 'mousedown' })
	onListboxMouseDown(event: Event): void {
		event.preventDefault();
	}

	@onEvent({ selector: '[role="listbox"] [role="option"]', type: 'click' })
	onOptionClick(event: Event): void {
		const option = (event.target as Element).closest<HTMLElement>('[role="option"]');
		const item = option ? this.currentItems()[Number(option.dataset.index)] : undefined;
		if (item) {
			this.choose(item);
		}
	}

	/**
	 * @remarks
	 * The key press that comes from the palette's own input is the one editable source that still toggles, so the
	 * shortcut that opened the palette also closes it. A key press another element already handled, such as a second
	 * palette with the shortcut on, is left alone.
	 */
	@onEvent({ window: true, type: 'keydown' })
	onWindowKeydown(event: KeyboardEvent): void {
		if (event.isComposing || event.defaultPrevented || typeof event.key !== 'string') {
			return;
		}
		const source = event.composedPath()[0] ?? event.target;
		const own = this.opened && source === this.inputTarget;
		if (isEditable(source) && !own) {
			return;
		}
		if (this.shortcut && isToggleKey(event)) {
			event.preventDefault();
			this.toggle();
		} else if (this.slashShortcut && isSlashKey(event) && !isEditable(source)) {
			event.preventDefault();
			this.open();
		}
	}

	override render() {
		return (
			<>
				<CommandPaletteTrigger
					label={this.label}
					shortcutHint={this.shortcut ? this.shortcutHint : undefined}
				/>
				{this.opened ? (
					<CommandPaletteDialog
						label={this.label}
						placeholder={this.placeholder}
						listboxId={`${this.uid}-listbox`}
						retryText={this.retryText}
						closeText={this.closeText}
						navigateHint={this.navigateHint}
						selectHint={this.selectHint}
						closeHint={this.closeHint}
						onInput={this.onInput}
						onKeydown={this.onInputKeydown}
						onRetry={this.onRetry}
					/>
				) : null}
			</>
		);
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'rui-command-palette': RuiCommandPalette;
	}
}
