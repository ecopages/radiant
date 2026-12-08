import type { JSX_PROPS } from '@ecopages/jsx';
import { RadiantElement, customElement, event, onEvent, prop, query, ref, state } from '@ecopages/radiant';
import { isServer } from '@ecopages/radiant/is-server';
import type { EventEmitter } from '@ecopages/radiant/tools/event-emitter';
import { uniqueId } from '@/lib/unique-id';
import type { WithoutChildren } from '../../../lib/without-children';
import { wrapCollectionIndex } from '../../../controllers/collection-index';
import { CommandPaletteDialog, CommandPaletteResults, CommandPaletteTrigger } from './command-palette';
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

/**
 * Everything the dialog paints from: the one reactive value the status, the error, the options and the input's
 * `aria-*` bindings derive from. Replaced, never mutated.
 */
type Panel = {
	phase: Phase;
	items: readonly CommandPaletteItem[];
	/** The trimmed query `items` answer; only meaningful when `phase` is `done`. */
	resultsFor: string;
	/** The recents listed while `phase` is `idle`. */
	recents: readonly RecentItem[];
	/** Index in the listed items of the active option, or `-1`. */
	activeIndex: number;
};

type PaletteBindings = { panel: Panel };

const EMPTY_PANEL: Panel = { phase: 'idle', items: [], resultsFor: '', recents: [], activeIndex: -1 };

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
 * Implements the WAI-ARIA APG Combobox pattern (list autocomplete) inside the Dialog (Modal)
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
 * palette. `isOpen` tells whether the dialog is open, and `close()` and `toggle()` complete `open()`.
 *
 * ## Recents
 *
 * With `recent-storage-key`, a selected item is stored as `{ id, label, description, group, href, data }` (newest first,
 * one entry per `id`, at most `max-recent`) and listed under `recent-text` while the trimmed query is shorter than `min-query-length`. Reading and
 * writing storage never throws, and an entry that is not of that shape is ignored. `data` is kept only when it is JSON; any
 * other `data` is left out and the item stays.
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
 * also resets the query and results. The status, error and options are bindings derived from one `panel` state
 * (`this.$.panel.map(...)`), hoisted into fields: a response or an arrow key patches only its own region, so the
 * input is never re-created and keeps its focus, value and caret. Search is not a form control, so the input is not
 * form-associated and the host has no `value`.
 */
@customElement('rui-command-palette')
export class RuiCommandPalette extends RadiantElement<PaletteBindings> {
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
	@state panel: Panel = EMPTY_PANEL;

	@ref('trigger') triggerTarget: HTMLElement | null;
	@query('[data-ref="input"]') inputTarget: HTMLInputElement | null;

	@event({ name: 'rui-select', bubbles: true, composed: true })
	selectEvent: EventEmitter<RuiCommandPaletteSelectDetail>;

	private readonly uid = uniqueId('rui-command-palette');
	private wasOpened = false;
	private returnFocus: HTMLElement | null = null;
	private query = '';
	private requestId = 0;
	private controller: AbortController | null = null;
	private timer: ReturnType<typeof setTimeout> | undefined;

	/**
	 * Derived bindings, created once: a binding is keyed by identity, so building one inside `render()` would
	 * subscribe a new region on every render.
	 */
	private readonly expanded = this.$.panel.map((panel) => this.listedItems(panel).length > 0);
	private readonly activeId = this.$.panel.map((panel) =>
		panel.activeIndex >= 0 ? this.optionId(panel.activeIndex) : undefined,
	);
	private readonly statusText = this.$.panel.map((panel) => this.statusMessage(panel).text);
	private readonly statusKind = this.$.panel.map((panel) => this.statusMessage(panel).kind);
	private readonly errorHidden = this.$.panel.map((panel) => panel.phase !== 'error');
	private readonly errorMessage = this.$.panel.map((panel) => (panel.phase === 'error' ? this.errorText : ''));
	private readonly listboxHidden = this.$.panel.map((panel) => this.listedItems(panel).length === 0);
	private readonly results = this.$.panel.map((panel) => (
		<CommandPaletteResults
			groups={this.groupsOf(panel)}
			uid={this.uid}
			activeIndex={panel.activeIndex}
			query={panel.phase === 'idle' ? '' : panel.resultsFor}
		/>
	));

	constructor() {
		super();
		this.registerCleanupCallback(() => {
			this.resetSession();
			this.opened = false;
		});
	}

	get isOpen(): boolean {
		return this.opened;
	}

	/**
	 * Opens the dialog and focuses the input. Does nothing while open.
	 *
	 * @remarks On close, focus returns to the element that had it before opening, or to the trigger when nothing was
	 * focused.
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
	}

	private onOpened(): void {
		this.panel = { ...this.panel, recents: readRecents(this.recentStorageKey, this.maxRecent) };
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
		this.returnFocus = null;
		target?.focus();
	}

	private resetSession(): void {
		clearTimeout(this.timer);
		this.cancelSearch();
		this.query = '';
		this.panel = { ...EMPTY_PANEL, recents: this.panel.recents };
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
	 * recents show. Otherwise the search starts after `debounce` ms, or now when `immediate`. A search still running
	 * for the previous text is cancelled as soon as the text changes, so its response cannot land during the debounce.
	 */
	private applyQuery(immediate: boolean): void {
		clearTimeout(this.timer);
		const query = this.trimmedQuery();
		if (query.length < this.minQueryLength) {
			this.cancelSearch();
			this.panel = { ...EMPTY_PANEL, recents: this.panel.recents };
			return;
		}
		if (immediate || this.debounce <= 0) {
			void this.runSearch(query);
			return;
		}
		this.cancelSearch();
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
		this.panel = { ...this.panel, phase: 'searching', items: [], activeIndex: -1 };
		try {
			const found = this.search ? await this.search(query, { signal: controller.signal }) : [];
			if (requestId !== this.requestId) {
				return;
			}
			this.panel = { ...this.panel, phase: 'done', items: [...found], resultsFor: query, activeIndex: -1 };
		} catch {
			if (requestId !== this.requestId) {
				return;
			}
			this.panel = { ...this.panel, phase: 'error', items: [], activeIndex: -1 };
		}
	}

	private optionId(index: number): string {
		return `${this.uid}-option-${index}`;
	}

	private groupsOf(panel: Panel): CommandPaletteGroup[] {
		if (panel.phase === 'idle') {
			return panel.recents.length > 0 ? [{ label: this.recentText, items: panel.recents }] : [];
		}
		return groupItems(panel.items);
	}

	/** The items in the order the options are listed, which is the order of keyboard movement. */
	private listedItems(panel: Panel): CommandPaletteItem[] {
		return flattenGroups(this.groupsOf(panel));
	}

	/** Whether the listed items belong to the text in the input. */
	private isCurrent(): boolean {
		const { phase, resultsFor } = this.panel;
		const query = this.trimmedQuery();
		return phase === 'idle' ? query.length < this.minQueryLength : phase === 'done' && resultsFor === query;
	}

	private statusMessage(panel: Panel): { text: string; kind: 'searching' | 'empty' | 'count' | 'none' } {
		if (panel.phase === 'searching') {
			return { text: this.searchingText, kind: 'searching' };
		}
		if (panel.phase !== 'done') {
			return { text: '', kind: 'none' };
		}
		if (panel.items.length === 0) {
			return { text: this.noResultsText.replaceAll('{query}', panel.resultsFor), kind: 'empty' };
		}
		const template = panel.items.length === 1 ? this.resultCountOneText : this.resultCountText;
		return { text: template.replaceAll('{count}', String(panel.items.length)), kind: 'count' };
	}

	/**
	 * @remarks
	 * Only keyboard movement scrolls the option into view: scrolling under a hovering pointer would move another
	 * option beneath it and make the list creep.
	 */
	private setActive(index: number, scroll = false): void {
		if (index === this.panel.activeIndex) {
			return;
		}
		this.panel = { ...this.panel, activeIndex: index };
		if (scroll) {
			document.getElementById(this.optionId(index))?.scrollIntoView({ block: 'nearest' });
		}
	}

	private move(direction: 1 | -1): void {
		const count = this.listedItems(this.panel).length;
		if (count === 0) {
			return;
		}
		this.setActive(wrapCollectionIndex(this.panel.activeIndex, direction, count), true);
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
			const items = this.listedItems(this.panel);
			const item = items[this.panel.activeIndex] ?? items[0];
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
		const item = option ? this.listedItems(this.panel)[Number(option.dataset.index)] : undefined;
		if (item) {
			this.choose(item);
		}
	}

	/**
	 * @remarks
	 * The key press that comes from the palette's own input is the one editable source that still toggles, so the
	 * shortcut that opened the palette also closes it. A key press another element already handled, such as a second
	 * palette with the shortcut on, is left alone. A key press without a string `key`, such as the synthetic
	 * `keydown` some browsers dispatch when autofill fills a field, is ignored.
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
						expanded={this.expanded}
						activeId={this.activeId}
						statusText={this.statusText}
						statusKind={this.statusKind}
						errorHidden={this.errorHidden}
						errorText={this.errorMessage}
						listboxHidden={this.listboxHidden}
						results={this.results}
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
