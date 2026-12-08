import { RuiIconSearch } from '@/lib/icons';
import { RuiButton } from '../button/button';
import { RuiDialog, RuiDialogClose } from '../dialog/dialog';
import { RuiInput } from '../input/input';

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
			aria-label={label}
			aria-keyshortcuts={shortcutHint ? 'Control+K Meta+K' : undefined}
		>
			<RuiIconSearch />
			{shortcutHint ? <kbd class="rui-command-palette__shortcut">{shortcutHint}</kbd> : null}
		</RuiButton>
	);
}

export type CommandPaletteDialogProps = {
	label: string;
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
 * Stamps the targets the host paints into: `data-ref` `input`, `status`, `error`, `error-message` and `listbox`.
 * The options and groups are created by the host from its results, not here. The input starts with
 * `aria-expanded="false"` and the listbox `hidden`; the host owns both from the first paint.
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
						aria-expanded="false"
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
					<div class="rui-command-palette__status" data-ref="status" data-kind="none" role="status" />
					<div class="rui-command-palette__error" data-ref="error" hidden>
						<p data-ref="error-message" role="alert" />
						<RuiButton type="button" variant="outline" size="sm" on:click={props.onRetry}>
							{props.retryText}
						</RuiButton>
					</div>
					<div
						class="rui-command-palette__listbox"
						data-ref="listbox"
						id={props.listboxId}
						role="listbox"
						aria-label={props.label}
						hidden
					/>
				</div>
				<div class="rui-command-palette__hints">
					<span>
						<kbd>{'↑'}</kbd>
						<kbd>{'↓'}</kbd> {props.navigateHint}
					</span>
					<span>
						<kbd>{'↵'}</kbd> {props.selectHint}
					</span>
					<span>
						<kbd>Esc</kbd> {props.closeHint}
					</span>
				</div>
			</div>
		</RuiDialog>
	);
}
