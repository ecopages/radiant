import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { withDefaultAriaLabel } from '@/lib/aria';
import { cx } from '@/lib/cx';
import { RuiIconX } from '@/lib/icons';
import type { NativeButtonProps } from '@/lib/native-element-props';
import { formatRemoveLabel } from '../shared/remove-label';

export type RuiTagListProps = JsxElementProps<HTMLDivElement>;

/**
 * Flex-wrapped container for `RuiTag` children. Stamps `[data-tag-list]`.
 *
 * @cssclass rui-tag-group__list - Tag row (flex-wrap container).
 */
export function RuiTagList({ children, class: className, ...props }: RuiTagListProps) {
	return (
		<div {...props} data-tag-list class={cx('rui-tag-group__list', className)}>
			{children}
		</div>
	);
}

export type RuiTagProps = JsxElementProps<HTMLSpanElement> & {
	value?: string;
	label?: string;
	/** Stamps `aria-disabled` and disables the remove control: the tag is skipped by arrow keys and cannot be selected or removed. */
	disabled?: boolean;
	/** Template for the remove button's name, where `{label}` is this tag's label. Default: `'Remove {label}'`. */
	removeLabel?: string;
};

/**
 * A single tag. Stamps `[data-tag]`, `data-value`, `data-label`, and `aria-label`
 * (from `label`).
 *
 * @cssclass rui-tag - Tag chip; selected state via `[data-selected]`.
 *
 * @remarks `listitem` has an author-only accessible name, so the chip needs
 * `aria-label` for assistive tech and `getByRole('listitem', { name })`.
 * Always appends `RuiTagRemove`. For a non-removable tag, stamp
 * `[data-tag]` yourself without `[data-tag-remove]`. Tags built in
 * `createManagedTag` always include a remove control — edit both together.
 */
export function RuiTag({
	value,
	label,
	children,
	class: className,
	disabled,
	aria,
	removeLabel,
	...props
}: RuiTagProps) {
	return (
		<span
			{...props}
			data-tag
			data-value={value}
			data-label={label}
			class={cx('rui-tag', className)}
			aria={withDefaultAriaLabel(aria, label)}
			aria-disabled={disabled ? 'true' : undefined}
		>
			{children}
			<RuiTagRemove
				disabled={disabled}
				aria={{
					label: formatRemoveLabel(removeLabel, label || (typeof children === 'string' ? children : '')),
				}}
			/>
		</span>
	);
}

export type RuiTagRemoveProps = NativeButtonProps;

/**
 * Remove control inside a tag. Stamps `[data-tag-remove]`.
 *
 * @cssclass rui-tag__remove - Tag remove control.
 */
export function RuiTagRemove({ children, class: className, aria, ...props }: RuiTagRemoveProps) {
	return (
		<button
			{...props}
			aria={withDefaultAriaLabel(aria, 'Remove')}
			type="button"
			data-tag-remove
			class={cx('rui-tag__remove', className)}
		>
			{children ?? <RuiIconX />}
		</button>
	);
}

export type RuiTagData = { value: string; label: JsxRenderable; disabled?: boolean };

/** The list of `tags`, one removable `RuiTag` each. */
export function renderTagList(tags: RuiTagData[], removeLabel?: string) {
	return (
		<RuiTagList>
			{tags.map((tag) => (
				<RuiTag
					value={tag.value}
					label={typeof tag.label === 'string' ? tag.label : undefined}
					disabled={tag.disabled}
					removeLabel={removeLabel}
				>
					{tag.label}
				</RuiTag>
			))}
		</RuiTagList>
	);
}

export type RuiEmbeddedTagGroupProps = {
	tags?: RuiTagData[];
	label?: string;
	/** Template for the chips' remove button names, where `{label}` is the chip's label. Default: `'Remove {label}'`. */
	removeLabel?: string;
	children?: JsxRenderable;
};

/**
 * The chips of a select or combobox: a `[data-tag-group]` wrapper without the `<rui-tag-group>` host.
 *
 * @remarks This module imports no element, so a view that draws only these chips does not load the tag group.
 */
export function RuiEmbeddedTagGroup({ tags, label, removeLabel, children }: RuiEmbeddedTagGroupProps) {
	return (
		<div
			class="rui-tag-group"
			data-tag-group
			data-label={label || undefined}
			data-remove-label={removeLabel || undefined}
		>
			{tags != null ? renderTagList(tags, removeLabel) : children}
		</div>
	);
}
