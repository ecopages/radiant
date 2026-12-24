import type { JsxRenderable, SubscribableJsxValueWithAccess } from '@ecopages/jsx';
import { RuiIconSearch } from '@/lib/icons';
import { RuiButton } from '../button/button';
import { RuiDialog, RuiDialogClose } from '../dialog/dialog';
import { RuiInput } from '../input/input';
import { RuiKbd } from '../kbd/kbd';
import type { CommandPaletteGroup, CommandPaletteItem } from './command-palette-items';
import { highlightText } from './highlight';

/** A value the host can hand over as is, or as a binding that patches the attribute or text in place. */
type Bound<Value extends string | boolean | undefined> = Value | SubscribableJsxValueWithAccess<Value>;

export type CommandPaletteTriggerProps = {
	label: string;
	/** The shortcut shown inside the trigger; omit it when the shortcut is off. */
	shortcutHint?: string;
};

/**
 * The button that opens the palette; the server renders it, so it shows before the element upgrades.
 *
 * @cssclass rui-command-palette__trigger - The trigger button.
 * @cssclass rui-command-palette__shortcut - The shortcut hint inside the trigger.
 *
 * @remarks Stamps `data-ref="trigger"`, which the host listens to. It has no `aria-expanded`, because the dialog is
 * not mounted while closed.
 */
export function CommandPaletteTrigger({ label, shortcutHint }: CommandPaletteTriggerProps) {
	return (
		<RuiButton
			type="button"
			variant="outline"
			size="sm"
			class="rui-command-palette__trigger"
			data-ref="trigger"
			aria-haspopup="dialog"
			aria-label={shortcutHint ? `${label} ${shortcutHint}` : label}
			aria-keyshortcuts={shortcutHint ? 'Control+K Meta+K' : undefined}
		>
			<RuiIconSearch />
			{shortcutHint ? <RuiKbd class="rui-command-palette__shortcut">{shortcutHint}</RuiKbd> : null}
		</RuiButton>
	);
}

export type CommandPaletteDialogProps = {
	label: string;
	/** `aria-expanded` of the input: whether the listbox has options. */
	expanded: Bound<boolean>;
	/** `aria-activedescendant` of the input: the id of the active option, or `undefined`. */
	activeId: Bound<string | undefined>;
	/** Text of the polite live region. */
	statusText: JsxRenderable;
	/** What the live region says: `searching`, `empty`, `count` or `none`; styles hide a count and `none`. */
	statusKind: Bound<string>;
	errorHidden: Bound<boolean>;
	errorText: JsxRenderable;
	listboxHidden: Bound<boolean>;
	/** The options and groups, as a {@link CommandPaletteResults} binding. */
	results: JsxRenderable;
	placeholder: string;
	listboxId: string;
	retryText: string;
	closeText: string;
	navigateHint: string;
	selectHint: string;
	closeHint: string;
	onInput: (event: Event) => void;
	onKeydown: (event: KeyboardEvent) => void;
	onRetry: () => void;
};

/**
 * The open dialog: search input, status, error, results and key hints.
 *
 * @cssclass rui-command-palette - Dialog content column.
 * @cssclass rui-command-palette__search - Row with the icon, the input and the close button.
 * @cssclass rui-command-palette__input - The combobox input.
 * @cssclass rui-command-palette__body - Wrapper of status, error and results.
 * @cssclass rui-command-palette__status - The polite live region.
 * @cssclass rui-command-palette__error - The failure message and its Retry button.
 * @cssclass rui-command-palette__listbox - The results listbox.
 * @cssclass rui-command-palette__hints - The key hints row.
 *
 * @remarks
 * Stamps `data-ref="input"`, which the host focuses. The status, error and results are bindings the host owns, so
 * a response patches only its own region and never touches the input. The host also owns `aria-expanded` and
 * `aria-activedescendant` on the input and `hidden` on the listbox and the error.
 */
export function CommandPaletteDialog(props: CommandPaletteDialogProps) {
	return (
		<RuiDialog open label={props.label} class="rui-command-palette__dialog">
			<div class="rui-command-palette">
				<div class="rui-command-palette__search">
					<RuiIconSearch />
					<RuiInput
						type="text"
						class="rui-command-palette__input"
						data-ref="input"
						role="combobox"
						aria-label={props.label}
						aria-autocomplete="list"
						aria-expanded={props.expanded}
						aria-activedescendant={props.activeId}
						aria-controls={props.listboxId}
						placeholder={props.placeholder}
						autocomplete="off"
						autocapitalize="off"
						spellcheck={false}
						on:input={props.onInput}
						on:keydown={props.onKeydown}
					/>
					<RuiDialogClose aria={{ label: props.closeText }} />
				</div>
				<div class="rui-command-palette__body">
					<div class="rui-command-palette__status" data-kind={props.statusKind} role="status">
						{props.statusText}
					</div>
					<div class="rui-command-palette__error" hidden={props.errorHidden}>
						<p role="alert">{props.errorText}</p>
						<RuiButton type="button" variant="outline" size="sm" on:click={props.onRetry}>
							{props.retryText}
						</RuiButton>
					</div>
					<div
						class="rui-command-palette__listbox"
						id={props.listboxId}
						role="listbox"
						aria-label={props.label}
						hidden={props.listboxHidden}
					>
						{props.results}
					</div>
				</div>
				<div class="rui-command-palette__hints">
					<span>
						<RuiKbd>{'↑'}</RuiKbd>
						<RuiKbd>{'↓'}</RuiKbd> {props.navigateHint}
					</span>
					<span>
						<RuiKbd>{'↵'}</RuiKbd> {props.selectHint}
					</span>
					<span>
						<RuiKbd>Esc</RuiKbd> {props.closeHint}
					</span>
				</div>
			</div>
		</RuiDialog>
	);
}

export type CommandPaletteResultsProps = {
	groups: readonly CommandPaletteGroup[];
	/** Prefix of the option and heading ids, so they are unique on the page and stable across renders. */
	uid: string;
	/** Index in the flat list of the active option, or `-1`. */
	activeIndex: number;
	/** The query to highlight in labels and descriptions. */
	query: string;
};

/** The option's accessible name: plain text, label then description, so `<mark>` never reaches it. */
function optionName(item: CommandPaletteItem): string {
	return item.description ? `${item.label}, ${item.description}` : item.label;
}

/**
 * The options of the listbox: ungrouped ones directly, each group as a `role="group"` named by its visible heading.
 *
 * @cssclass rui-command-palette__option - One result; `data-active` marks the active one.
 * @cssclass rui-command-palette__option-label - The label, with `<mark>` around matches.
 * @cssclass rui-command-palette__option-description - The description.
 * @cssclass rui-command-palette__group - A group of results under a heading.
 * @cssclass rui-command-palette__group-heading - The visible name of a group.
 *
 * @remarks
 * Option ids come from `uid` and the position in the flat list, so they stay the same while the list does, and
 * `aria-selected` and `data-active` follow `activeIndex`. The option is named from its plain label and
 * description by `aria-label`, whatever the highlight does to its content.
 */
export function CommandPaletteResults({ groups, uid, activeIndex, query }: CommandPaletteResultsProps) {
	let position = 0;
	return (
		<>
			{groups.map((group, groupIndex) => {
				const options = group.items.map((item) => {
					const index = position++;
					return (
						<div
							id={`${uid}-option-${index}`}
							class="rui-command-palette__option"
							role="option"
							aria-selected={index === activeIndex}
							aria-label={optionName(item)}
							data-active={index === activeIndex ? 'true' : undefined}
							data-index={String(index)}
						>
							<span class="rui-command-palette__option-label">{highlightText(item.label, query)}</span>
							{item.description ? (
								<span class="rui-command-palette__option-description">
									{highlightText(item.description, query)}
								</span>
							) : null}
						</div>
					);
				});
				if (group.label === null) {
					return options;
				}
				const headingId = `${uid}-group-${groupIndex}`;
				return (
					<div class="rui-command-palette__group" role="group" aria-labelledby={headingId}>
						<div id={headingId} class="rui-command-palette__group-heading">
							{group.label}
						</div>
						{options}
					</div>
				);
			})}
		</>
	);
}
