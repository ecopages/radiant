import type { JsxCustomElementAttributes, JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';
import { RuiIconCheck } from '@/lib/icons';
import { parseViewValue } from '@/lib/multi-value';
import { RuiListbox as RuiListboxElement, type RuiListboxProps, type RuiListboxSelectionMode } from './listbox.script';

export type RuiListboxOptionProps = JsxElementProps<HTMLDivElement> & {
	value: string;
	/** Text used for accessibility and parent display when selected. Defaults to `children` text. */
	label?: string;
	disabled?: boolean;
};

/** Option placed inside `RuiListbox`. Stamps `[role="option"]`, `data-value`, and optional `data-label`.
 *
 * @cssclass rui-listbox__option - Selectable list option.
 */
export function RuiListboxOption({
	value,
	label,
	children,
	class: className,
	disabled,
	...props
}: RuiListboxOptionProps) {
	return (
		<div
			{...props}
			class={cx('rui-listbox__option', className)}
			role="option"
			data-value={value}
			data-label={label}
			aria-disabled={disabled ? 'true' : undefined}
			tabindex={-1}
		>
			{children}
		</div>
	);
}

export type RuiListboxOptionIndicatorProps = JsxElementProps<HTMLSpanElement>;

/**
 * Decorative selected-state indicator within `RuiListboxOption`.
 *
 * Supply children to replace the default check icon. The listbox owns visibility
 * through the option's `aria-selected` state.
 *
 * @cssclass rui-listbox__option-indicator - Selected-state indicator.
 */
export function RuiListboxOptionIndicator({ children, class: className, ...props }: RuiListboxOptionIndicatorProps) {
	return (
		<span
			{...props}
			data-listbox-option-indicator
			aria-hidden="true"
			class={cx('rui-listbox__option-indicator', className)}
		>
			{children ?? <RuiIconCheck />}
		</span>
	);
}

export type RuiListboxOptionData = {
	value: string;
	label: JsxRenderable;
	/** A second line of explanation, read as the option's description and kept out of its name. */
	description?: string;
	disabled?: boolean;
};

function listboxIsBordered(embedded?: boolean, bordered?: boolean): boolean {
	if (bordered != null) {
		return bordered;
	}

	return !embedded;
}

type ListboxShellProps = {
	bordered: boolean;
	children: JsxRenderable;
	disabled?: boolean;
	embedded?: boolean;
	label?: string;
	selectionMode?: RuiListboxSelectionMode;
};

function ListboxShell({ bordered, children, disabled, embedded, label, selectionMode = 'single' }: ListboxShellProps) {
	return (
		<div
			class={cx('rui-listbox', bordered && 'rui-listbox--bordered')}
			role="listbox"
			data-rui-control={embedded ? undefined : true}
			data-rui-control-type={embedded ? undefined : 'text'}
			aria-label={label || undefined}
			aria-disabled={disabled ? 'true' : undefined}
			aria-multiselectable={selectionMode === 'multiple' ? 'true' : undefined}
		>
			{children}
		</div>
	);
}

/**
 * Listbox with an `options` convenience API or composed children. Stamps
 * `<rui-listbox>` and a `[role="listbox"]` shell via `ListboxShell`.
 *
 * @cssclass rui-listbox__option-text - Label and description of an option that has a `description`.
 * @cssclass rui-listbox__option-description - Second line of that option.
 *
 * @remarks With `embedded`, the listbox sits inside a select or combobox popup and the view stamps only the
 * `[role="listbox"]` shell, without the `<rui-listbox>` host: the parent owns selection, keyboard and form state,
 * and a host would be a form-associated control of its own. `name`, `required` and the other host props do not apply.
 */
export function RuiListbox({
	options,
	children,
	value,
	embedded,
	bordered,
	label,
	disabled,
	selectionMode = 'single',
	...props
}: JsxCustomElementAttributes<
	RuiListboxElement,
	RuiListboxProps & {
		options?: RuiListboxOptionData[];
		/** Renders the options without a host, for a listbox inside a select or combobox popup. Default: `false`. */
		embedded?: boolean;
	}
>) {
	const isBordered = listboxIsBordered(embedded, bordered);
	const selectedValues = parseViewValue(value);
	const selected = new Set(selectedValues);

	const items =
		options != null
			? options.map((option) => (
					<RuiListboxOption
						value={option.value}
						label={typeof option.label === 'string' ? option.label : undefined}
						disabled={option.disabled}
						aria-selected={selected.has(option.value) ? 'true' : undefined}
					>
						{option.description ? (
							<span class="rui-listbox__option-text">
								{option.label}
								<span
									class="rui-listbox__option-description"
									data-option-description
									aria-hidden="true"
								>
									{option.description}
								</span>
							</span>
						) : (
							option.label
						)}
						{selectionMode === 'multiple' ? <RuiListboxOptionIndicator /> : null}
					</RuiListboxOption>
				))
			: children;

	if (embedded) {
		return (
			<ListboxShell
				bordered={isBordered}
				disabled={disabled}
				embedded
				label={label}
				selectionMode={selectionMode}
			>
				{items}
			</ListboxShell>
		);
	}

	return (
		<RuiListboxElement
			{...props}
			value={selectedValues}
			bordered={bordered}
			label={label}
			disabled={disabled}
			selectionMode={selectionMode}
		>
			<ListboxShell bordered={isBordered} disabled={disabled} label={label} selectionMode={selectionMode}>
				{items}
			</ListboxShell>
		</RuiListboxElement>
	);
}
