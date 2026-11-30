import { type JsxCustomElementAttributes, type JsxElementProps, type JsxRenderable } from '@ecopages/jsx';
import { withDefaultAriaLabel } from '@/lib/aria';
import { cx } from '@/lib/cx';
import { RuiIconX } from '@/lib/icons';
import type { NativeButtonProps } from '@/lib/native-element-props';
import { RuiTagGroup as RuiTagGroupElement, type RuiTagGroupProps } from './tag-group.script';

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
};

/**
 * A single tag. Stamps `[data-tag]`, `data-value`, `data-label`, and `aria-label`
 * (from `label`).
 *
 * @cssclass rui-tag - Tag chip; selected state via `[aria-selected='true']`.
 *
 * @remarks `listitem` has an author-only accessible name, so the chip needs
 * `aria-label` for assistive tech and `getByRole('listitem', { name })`.
 * Always appends `RuiTagRemove`. For a non-removable tag, stamp
 * `[data-tag]` yourself without `[data-tag-remove]`. Tags built in
 * `createManagedTag` always include a remove control — edit both together.
 */
export function RuiTag({ value, label, children, class: className, disabled, aria, ...props }: RuiTagProps) {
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
			<RuiTagRemove disabled={disabled} />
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

function TagGroupShell({ children }: { children: JsxRenderable }) {
	return (
		<div class="rui-tag-group" data-ref="root">
			{children}
		</div>
	);
}

/**
 * Tag group view. Pass `tags` for the simple API, or compose `RuiTagList` /
 * `RuiTag` children. Either path wraps content in `[data-ref="root"]`.
 *
 * @remarks With `embedded`, the view stamps a plain `[data-tag-group]` wrapper without the `<rui-tag-group>`
 * host, for the chips of a select or combobox: the parent paints and removes them, and a host would be a
 * form-associated control of its own.
 *
 * Raw markup that already matches the host contract can be passed as `children`.
 *
 * @cssclass rui-tag-group - Root wrapper around the tag list (`data-ref="root"`).
 */
export function RuiTagGroup({
	tags,
	children,
	value,
	embedded,
	...props
}: JsxCustomElementAttributes<
	RuiTagGroupElement,
	RuiTagGroupProps & {
		tags?: RuiTagData[];
		/** Renders the tags without a host, for the chips of a select or combobox. Default: `false`. */
		embedded?: boolean;
	}
>) {
	if (embedded) {
		return (
			<div class="rui-tag-group" data-tag-group data-label={props.label || undefined}>
				{tags != null ? (
					<RuiTagList>
						{tags.map((tag) => (
							<RuiTag
								value={tag.value}
								label={typeof tag.label === 'string' ? tag.label : undefined}
								disabled={tag.disabled}
							>
								{tag.label}
							</RuiTag>
						))}
					</RuiTagList>
				) : (
					children
				)}
			</div>
		);
	}

	if (tags != null) {
		return (
			<RuiTagGroupElement {...props} value={value}>
				<TagGroupShell>
					<RuiTagList>
						{tags.map((tag) => (
							<RuiTag
								value={tag.value}
								label={typeof tag.label === 'string' ? tag.label : undefined}
								disabled={tag.disabled}
							>
								{tag.label}
							</RuiTag>
						))}
					</RuiTagList>
				</TagGroupShell>
			</RuiTagGroupElement>
		);
	}

	return (
		<RuiTagGroupElement {...props} value={value}>
			<TagGroupShell>{children}</TagGroupShell>
		</RuiTagGroupElement>
	);
}
