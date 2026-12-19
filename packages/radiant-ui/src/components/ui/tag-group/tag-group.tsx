import { type JsxCustomElementAttributes, type JsxRenderable } from '@ecopages/jsx';
import { RuiTagGroup as RuiTagGroupElement, type RuiTagGroupProps } from './tag-group.script';
import { RuiEmbeddedTagGroup, renderTagList, type RuiTagData } from './tag-markup';

export {
	RuiTag,
	RuiTagList,
	RuiTagRemove,
	type RuiTagData,
	type RuiTagListProps,
	type RuiTagProps,
	type RuiTagRemoveProps,
} from './tag-markup';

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
	removeLabel,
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
			<RuiEmbeddedTagGroup tags={tags} label={props.label} removeLabel={removeLabel}>
				{children}
			</RuiEmbeddedTagGroup>
		);
	}

	if (tags != null) {
		return (
			<RuiTagGroupElement {...props} value={value} removeLabel={removeLabel}>
				<TagGroupShell>{renderTagList(tags, removeLabel)}</TagGroupShell>
			</RuiTagGroupElement>
		);
	}

	return (
		<RuiTagGroupElement {...props} value={value} removeLabel={removeLabel}>
			<TagGroupShell>{children}</TagGroupShell>
		</RuiTagGroupElement>
	);
}
