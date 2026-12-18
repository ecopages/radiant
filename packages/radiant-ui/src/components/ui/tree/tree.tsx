import type { JsxCustomElementAttributes, JsxRenderable } from '@ecopages/jsx';
import { treeFromNested, type NestedTreeNode, type TreeCollection } from '@/lib/tree-collection';
import { RuiTree as RuiTreeElement, type RuiTreeProps } from './tree.script';

export type RuiTreeNode = {
	/** The node's `data-value`; unique across the whole tree, nested nodes included. */
	id: string;
	label: JsxRenderable;
	children?: RuiTreeNode[];
	expanded?: boolean;
};

type TreeModel = TreeCollection<string, NestedTreeNode<RuiTreeNode>>;

/** The ARIA attributes of a node's place in the tree, from the model rather than from DOM nesting. */
function treePlacement(tree: TreeModel, id: string) {
	const { index, size } = tree.position(id);
	return { 'aria-level': tree.level(id), 'aria-setsize': size, 'aria-posinset': index };
}

const TreeNodes = ({ nodes, tree }: { nodes: RuiTreeNode[]; tree: TreeModel }) => (
	<>
		{nodes.map((node) => (
			<li class="rui-tree__item" role="none">
				{node.children?.length ? (
					<>
						<button
							type="button"
							class="rui-tree__node"
							role="treeitem"
							data-value={node.id}
							{...treePlacement(tree, node.id)}
							aria-expanded={node.expanded ?? false}
							aria-selected="false"
							tabindex={-1}
						>
							{node.label}
						</button>
						<ul role="group">
							<TreeNodes nodes={node.children} tree={tree} />
						</ul>
					</>
				) : (
					<button
						type="button"
						class="rui-tree__node"
						role="treeitem"
						data-value={node.id}
						{...treePlacement(tree, node.id)}
						aria-selected="false"
						tabindex={-1}
					>
						{node.label}
					</button>
				)}
			</li>
		))}
	</>
);

/**
 * Tree view. Pass `nodes` for a data-driven tree, or `children` inside the stamped root list.
 *
 * @cssclass rui-tree - Root list (`role="tree"`).
 * @cssclass rui-tree__item - List item wrapping a node.
 * @cssclass rui-tree__node - Node button (`role="treeitem"`).
 *
 * @remarks Stamps `[role="tree"]` with `data-ref="root"`. Branch `nodes` render
 * `[role="treeitem"]` + optional `[role="group"]` with `data-value` and `aria-expanded`.
 * Every node from `nodes` carries `aria-level`, `aria-setsize` and `aria-posinset`, so a tree
 * reports positions without the browser deriving them from the nesting.
 */
export function RuiTree({
	nodes,
	label,
	children,
	...props
}: JsxCustomElementAttributes<RuiTreeElement, RuiTreeProps & { nodes?: RuiTreeNode[] }>) {
	const content = nodes != null ? <TreeNodes nodes={nodes} tree={treeFromNested(nodes)} /> : children;

	return (
		<RuiTreeElement {...props} label={label}>
			<ul
				class="rui-tree"
				data-ref="root"
				role="tree"
				aria-label={label || undefined}
				aria-multiselectable="false"
			>
				{content}
			</ul>
		</RuiTreeElement>
	);
}
