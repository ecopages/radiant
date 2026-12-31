import { warnFunctionPosition } from '../warnings/dev-warnings.ts';
import { forEachNormalizedAttribute } from './attribute-normalize.ts';
import { shouldUseAttributeBindingByDefaultForElement, shouldUseBooleanAttributeBinding } from './binding-defaults.ts';
import {
	isIterableJsxChild,
	isKeyedJsxValue,
	isSignalLikeValue,
	isSubscribableJsxValue,
} from '../types/renderable-guards.ts';
import { getCustomElementTagName } from '../custom-element-tag-name.ts';
import {
	CUSTOM_ELEMENT_CHILDREN_SYMBOL,
	KEYED_VALUE_SYMBOL,
	RADIANT_MARKUP_NODE_SYMBOL,
	RADIANT_TEMPLATE_RESULT,
} from '../types/index.ts';
import { ignorePromiseRejection } from '../loading.ts';
import { voidElementNames } from './void-element-names.ts';
import type {
	JsxAsyncComponent,
	JsxComponent,
	JsxNodeLike,
	JsxPropsWithChildren,
	JsxRenderable,
	TemplatePartDescriptor,
	TemplateResultLike,
} from '../types/index.ts';

/** Well-known symbol that identifies a JSX fragment in the Radiant runtime. */
declare const fragmentSymbolType: unique symbol;
export const fragmentSymbol = Symbol.for('@ecopages/jsx.fragment') as typeof fragmentSymbolType;

export type JsxFragment = typeof fragmentSymbol;

export { voidElementNames } from './void-element-names.ts';

type ChildSlotMode = 'multiple' | 'single';

/**
 * Custom-element class constructor accepted as a JSX type.
 *
 * @remarks `any[]` lets classes with different constructor signatures share
 * the public JSX element type.
 */
type JsxClassElement = abstract new (...args: any[]) => Element;

/**
 * @remarks Walks the prototype chain to the nearest global `HTML*` constructor; any such base other than
 * `HTMLElement` makes the class a customized built-in.
 */
function isCustomizedBuiltIn(type: Function): boolean {
	let prototype: object | null = Object.getPrototypeOf((type as Function & { prototype: object }).prototype);
	while (prototype) {
		const constructor = (prototype as { constructor: Function }).constructor;
		const name = constructor.name;
		if (name.startsWith('HTML') && (globalThis as unknown as Record<string, unknown>)[name] === constructor) {
			return name !== 'HTMLElement';
		}
		prototype = Object.getPrototypeOf(prototype);
	}
	return false;
}

/**
 * @remarks Every function JSX type passes through here on every render. A class constructor's `prototype` is
 * not writable, unlike a `function` or generator's, and an arrow function has none, so the class check never
 * stringifies the function source.
 */
function resolveCustomElementTagName(type: Function): string | undefined {
	const tagName = getCustomElementTagName(type as CustomElementConstructor);
	if (tagName) {
		if (isCustomizedBuiltIn(type)) {
			throw new TypeError(`Class ${type.name} (<${tagName}>): customized built-ins are unsupported.`);
		}

		return tagName;
	}

	if (Object.getOwnPropertyDescriptor(type, 'prototype')?.writable === false) {
		throw new TypeError(`Class ${type.name}: use @customElement(...) or customElements.define() before rendering.`);
	}

	return undefined;
}

/**
 * Core element factory called by both {@link jsx} and {@link jsxs}.
 *
 * @remarks An element gets child parts only when `props` has a `children` key, which
 * the JSX transform sets for every authored child expression (`<p>{x}</p>`) and omits
 * for `<p />`. The key, not the value, decides, so `undefined` still keeps its part
 * and the template shape follows the authored markup. Children from `jsxs` (`multiple`) get one slot per sibling, so
 * the renderer reconciles them by position; `single` children share one slot. A slot that renders nothing holds `null`:
 * dropping it would change the shape key and make the renderer replace the element.
 *
 * A custom element whose class takes its children as a value
 * ({@link CUSTOM_ELEMENT_CHILDREN_SYMBOL}) gets one `children` binding instead of child
 * parts, unless `childrenAsDom` is set. The class is looked up when the element is created.
 *
 * `key` is the automatic runtime's third argument, read from `props` when absent. Only a function component receives
 * it in its props, so an element's props are never copied to carry it.
 */
export function createJsxElement<Props extends object>(
	type: string | JsxFragment | JsxComponent<Props> | JsxAsyncComponent<Props> | JsxClassElement,
	props: Props,
	childSlotMode: ChildSlotMode,
	childrenAsDom = false,
	key: unknown = (props as { key?: unknown }).key,
): JsxRenderable {
	const keyedValue = key;

	if (typeof type === 'function') {
		const tagName = resolveCustomElementTagName(type);
		if (!tagName) {
			return renderComponent(type as JsxComponent<Props>, props, key);
		}

		return createJsxElement(tagName, props, childSlotMode, childrenAsDom, key);
	}

	if (type === fragmentSymbol) {
		const fragmentChildren = (props as JsxPropsWithChildren).children;

		return wrapKeyedValue((toChildSlot(fragmentChildren, 'Fragment') ?? '') as JsxRenderable, keyedValue);
	}

	if (typeof type !== 'string') {
		throw new TypeError('Expected a JSX element type string.');
	}

	return wrapKeyedValue(createElementTemplate(type, props, childSlotMode, childrenAsDom), keyedValue);
}

function createElementTemplate(
	type: string,
	props: object,
	childSlotMode: ChildSlotMode,
	childrenAsDom: boolean,
): TemplateResultLike {
	const root = getRootShape(type);
	const builder: TemplateBuilder = { shape: root, type };
	const firstValue = attributeValueCount;
	let slots: readonly unknown[] | undefined;
	let singleChild: unknown;
	let slotCount = 0;
	let attributeCount: number;
	let values: unknown[];

	try {
		forEachNormalizedAttribute(props as Record<string, unknown>, appendBinding, builder);
		const children = (props as JsxPropsWithChildren).children;

		if ('children' in props) {
			if (!childrenAsDom && root.custom && takesChildrenValue(type)) {
				appendAttribute(builder, CHILDREN_PART, toChildSlot(children));
			} else if (!root.isVoid) {
				if (childSlotMode === 'multiple' && isIterableJsxChild(children)) {
					slots = Array.from(children);
					slotCount = slots.length;
				} else {
					singleChild = children;
					slotCount = 1;
				}
			}
		}

		attributeCount = attributeValueCount - firstValue;
		values = new Array<unknown>(attributeCount + slotCount);

		for (let index = 0; index < attributeCount; index += 1) {
			values[index] = attributeValues[firstValue + index];
			attributeValues[firstValue + index] = undefined;
		}
	} finally {
		attributeValueCount = firstValue;
	}

	let shape = builder.shape;

	for (let index = 0; index < slotCount; index += 1) {
		const child = slots ? slots[index] : singleChild;
		values[attributeCount + index] = toChildSlot(child as JsxRenderable, type);
		shape = stepShape(shape, CHILD_PART);
	}

	return {
		_$rType$: RADIANT_TEMPLATE_RESULT,
		parts: (shape.parts ??= readShapeParts(shape)),
		rootLocalName: type,
		shapeKey: shape.key,
		ssrIntrinsicProps: root.custom ? (props as Record<string, unknown>) : undefined,
		strings: (shape.strings ??= createFactoryStrings(type, shape.parts)),
		values,
	};
}

/**
 * Calls a function component with `key` in its props, as the automatic runtime passed it.
 *
 * @remarks An async component's promise gets a rejection handler here, where it first exists: a view that awaits
 * something else before it renders would otherwise end a server process with an unhandled rejection. The render that
 * places the content still receives the error.
 */
function renderComponent<Props extends object>(
	component: JsxComponent<Props> | JsxAsyncComponent<Props>,
	props: Props,
	key: unknown,
): JsxRenderable {
	const componentProps = key === (props as { key?: unknown }).key ? props : { ...props, key };
	const value = component(componentProps);
	ignorePromiseRejection(value);
	return wrapKeyedValue(value as JsxRenderable, key);
}

export function createMarkupNodeLike(outerHTML: string): JsxNodeLike {
	return {
		[RADIANT_MARKUP_NODE_SYMBOL]: true,
		nodeType: 1,
		outerHTML,
	};
}

/** Whether the class registered for `type` takes its JSX children as a value ({@link CUSTOM_ELEMENT_CHILDREN_SYMBOL}). */
export function takesChildrenValue(type: string): boolean {
	const constructor =
		type.includes('-') && typeof customElements !== 'undefined' ? customElements.get(type) : undefined;

	return (
		(constructor as { [CUSTOM_ELEMENT_CHILDREN_SYMBOL]?: unknown } | undefined)?.[
			CUSTOM_ELEMENT_CHILDREN_SYMBOL
		] === true
	);
}

/** Prop names whose function value is not text, so it is not skipped from an attribute position. */
const FUNCTION_VALUE_NAMES = new Set<string>(['ref']);

/**
 * @remarks A function in an `attr`, `bool` or `style` binding, or in a child, is skipped and
 * warned about in development: stringified, it would write its source code. `prop:`, event bindings and a
 * custom element's property bindings keep their function, which is a value there.
 *
 * `className` on a native element is skipped: it is not an HTML attribute, and writing it would leave the
 * element without its class. `jsxDEV` from `@ecopages/jsx/jsx-dev-runtime` warns about it. A custom element keeps it
 * as a property binding.
 */
function appendBinding(name: string, value: unknown, builder: TemplateBuilder): void {
	const elementName = builder.type;

	if (value === undefined) {
		return;
	}

	if (name === 'className' && !elementName.includes('-')) {
		return;
	}

	const part = getBindingPart(elementName, name, value);

	if (
		typeof value === 'function' &&
		(part.kind === 'attr' || part.kind === 'bool') &&
		!FUNCTION_VALUE_NAMES.has(name)
	) {
		warnFunctionPosition(`<${elementName} ${name}>`);
		return;
	}

	appendAttribute(builder, part, value);
}

/** An element being created, and the shape reached so far. */
type TemplateBuilder = {
	shape: ShapeNode;
	readonly type: string;
};

/**
 * Attribute values of the elements being created, copied into each one's `values` once their number is known.
 *
 * @remarks Growing an array with `push` reserves many more slots than an element uses, once per element. It is a stack:
 * reading a prop getter or a lazy list of children can create another element, whose values sit above these and are
 * gone when it returns.
 */
const attributeValues: unknown[] = [];
let attributeValueCount = 0;

function appendAttribute(builder: TemplateBuilder, part: TemplatePartDescriptor, value: unknown): void {
	attributeValues[attributeValueCount] = value;
	attributeValueCount += 1;
	builder.shape = stepShape(builder.shape, part);
}

type AttributePartDescriptor = Extract<TemplatePartDescriptor, { type: 'attribute' }>;

type BooleanShape = (typeof BOOLEAN_SHAPES)[number];

const BOOLEAN_SHAPES = ['other', 'boolean', 'reactive'] as const;

/**
 * Attribute part descriptors shared by every element that binds the same name the same way.
 *
 * @remarks A descriptor depends only on the authored name, whether the element is a custom element, and, for a
 * standard boolean attribute, whether the value is a boolean or reactive (see {@link resolveBindingPart}), so one
 * frozen object serves every render. Sharing them keeps {@link stepShape} on identity lookups. The map stops growing at {@link MAX_BINDING_PARTS}: names that come
 * from data, such as the keys of a `data` object, would otherwise grow it for as long as a server runs. Past the cap a
 * descriptor is created per use and the shape key is built as a string. Each name holds its six variants by index,
 * so a lookup builds no key string.
 */
const BINDING_PARTS = new Map<string, (AttributePartDescriptor | undefined)[]>();
const MAX_BINDING_PARTS = 2048;

const CHILD_PART: TemplatePartDescriptor = { type: 'child' };
const CHILDREN_PART: AttributePartDescriptor = { kind: 'children', name: 'children', type: 'attribute' };

/** Binding descriptors that are shared, and so can key a node of the shape tree. */
const SHARED_PARTS = new WeakSet<TemplatePartDescriptor>();

function isSharedPart(part: TemplatePartDescriptor): boolean {
	return part === CHILD_PART || part === CHILDREN_PART || SHARED_PARTS.has(part);
}

/**
 * @remarks Never reads a reactive value. The factory runs inside a tracking computation such as a Radiant host's
 * `render()`, and reading a signal there made that computation depend on it, so `hidden={this.$.open}` re-ran the
 * render on every change and a computed list re-ran whenever a row's attribute changed.
 */
function getBindingPart(elementName: string, name: string, value: unknown): AttributePartDescriptor {
	const booleanShape: BooleanShape = !shouldUseBooleanAttributeBinding(name)
		? 'other'
		: typeof value === 'boolean'
			? 'boolean'
			: isSubscribableJsxValue(value) || isSignalLikeValue(value)
				? 'reactive'
				: 'other';
	const variant = (elementName.includes('-') ? 3 : 0) + BOOLEAN_SHAPES.indexOf(booleanShape);
	let variants = BINDING_PARTS.get(name);

	if (!variants && BINDING_PARTS.size < MAX_BINDING_PARTS) {
		variants = [];
		BINDING_PARTS.set(name, variants);
	}

	let part = variants?.[variant];

	if (!part) {
		part = Object.freeze(resolveBindingPart(elementName, name, booleanShape));
		if (variants) {
			variants[variant] = part;
			SHARED_PARTS.add(part);
		}
	}

	return part;
}

/**
 * Resolves an authored prop name to the binding kind and attribute name it denotes.
 *
 * The reserved name `ref` is always a `ref` binding. Explicit prefixes (`on-native:`, `on:`, `prop:`, `attr:`, `bool:`) select a kind directly.
 * Unprefixed names fall back to per-element defaults: a standard boolean attribute binds by
 * presence for a boolean, and custom elements bind by property unless the name is a known attribute. A signal or
 * binding on a standard boolean attribute binds as `bool-or-attr` or `bool-or-prop`, so each of its values binds as a
 * static value of that type would.
 *
 * @param elementName Lowercase tag name, including custom-element names with `-`.
 * @param name Authored prop name, possibly carrying an explicit prefix.
 * @param booleanShape For a standard boolean attribute, whether the bound value is a boolean or reactive.
 */
function resolveBindingPart(
	elementName: string,
	name: string,
	booleanShape: BooleanShape,
): Extract<TemplatePartDescriptor, { type: 'attribute' }> {
	if (name === 'ref') {
		return { kind: 'ref', name, type: 'attribute' };
	}

	if (name.startsWith('on-native:')) {
		return { kind: 'native-event', name: name.slice('on-native:'.length), type: 'attribute' };
	}

	if (name.startsWith('on:')) {
		return { kind: 'event', name: name.slice(3), type: 'attribute' };
	}

	if (name.startsWith('prop:')) {
		return { kind: 'prop', name: name.slice(5), type: 'attribute' };
	}

	if (name.startsWith('attr:')) {
		return { kind: 'attr', name: name.slice(5), type: 'attribute' };
	}

	if (name.startsWith('bool:')) {
		return { kind: 'bool', name: name.slice(5), type: 'attribute' };
	}

	if (booleanShape === 'boolean') {
		return { kind: 'bool', name, type: 'attribute' };
	}

	if (booleanShape === 'reactive') {
		return {
			kind: shouldUseAttributeBindingByDefaultForElement(elementName, name) ? 'bool-or-attr' : 'bool-or-prop',
			name,
			type: 'attribute',
		};
	}

	if (!shouldUseAttributeBindingByDefaultForElement(elementName, name)) {
		return { kind: 'prop', name, type: 'attribute' };
	}

	return { kind: 'attr', name, type: 'attribute' };
}

/**
 * Resolves one child to its slot value, or `null` when it renders nothing.
 *
 * A fragment's value comes from here too: its children are a list, and a lone non-list
 * child renders as itself. Iterables stay arrays even when they hold a single entry, so
 * the renderer keeps treating them as lists.
 *
 * @remarks A list keeps one entry per item: an empty item is a `null` hole and a
 * nested list stays one nested entry, so an item's position never depends on the
 * values before it. A value that flipped between a single child and a list, or a list
 * whose positions shifted, would make the renderer rebuild items that did not change.
 * A nested list is never merged into its parent, even when it is all keyed: a keyed
 * group such as `rows.map(...)` keeps its own range whatever its siblings hold. When
 * every filled item is itself keyed, the list is those keyed items without the holes:
 * keyed reconciliation matches by key, so positions do not matter. An empty list is
 * `null`, like any other empty child.
 *
 * A function child is skipped and warned about when `owner` names the element or `Fragment` that holds it. Without
 * `owner` (a custom element that takes its children as a value) it passes through as that value.
 */
function toChildSlot(child: JsxRenderable | undefined, owner?: string): unknown {
	if (child === undefined || child === null || child === false) {
		return null;
	}

	if (typeof child === 'function' && owner !== undefined) {
		warnFunctionPosition(`child of <${owner}>`);
		return null;
	}

	if (typeof child !== 'object' || child === null || !(Symbol.iterator in child)) {
		return child;
	}

	return toListSlot(child as Iterable<JsxRenderable>, owner);
}

/** The slot of a list child, see {@link toChildSlot}. */
function toListSlot(child: Iterable<JsxRenderable>, owner: string | undefined): unknown {
	const slots: unknown[] = [];
	let filledCount = 0;
	let allKeyed = true;

	for (const entry of child) {
		const slot = toChildSlot(entry, owner);
		slots.push(slot);

		if (slot !== null) {
			filledCount += 1;
			if (allKeyed && !isKeyedJsxValue(slot)) allKeyed = false;
		}
	}

	if (filledCount === 0) {
		return null;
	}

	return allKeyed && filledCount !== slots.length ? slots.filter((slot) => slot !== null) : slots;
}

/** A template shape, reached from its tag through one shared part descriptor at a time. */
type ShapeNode = {
	readonly key: string;
	next?: Map<TemplatePartDescriptor, ShapeNode>;
	readonly parent?: ShapeNode;
	readonly part?: TemplatePartDescriptor;
	/** Part descriptors shared by every template of this shape, built when the first one is created. */
	parts?: readonly TemplatePartDescriptor[];
	/** Static strings shared by every template of this shape, built when the first one is created. */
	strings?: readonly string[];
	/** Whether the node is in the tree, so its children may be too. */
	readonly shared: boolean;
	/** Set on a root: whether its tag names a custom element. */
	readonly custom?: boolean;
	/** Set on a root: whether its tag is a void element. */
	readonly isVoid?: boolean;
};

/** Shapes of factory templates, as a tree from the tag through each shared part descriptor. */
const SHAPE_ROOTS = new Map<string, ShapeNode>();
const MAX_SHAPE_NODES = 8192;
let shapeNodeCount = 0;

/** Returns the shape of `type` before any part is added. */
function getRootShape(type: string): ShapeNode {
	let root = SHAPE_ROOTS.get(type);

	if (!root) {
		const shared = shapeNodeCount < MAX_SHAPE_NODES;
		root = { custom: type.includes('-'), isVoid: voidElementNames.has(type), key: `\u0001${type}`, shared };
		if (shared) {
			SHAPE_ROOTS.set(type, root);
			shapeNodeCount += 1;
		}
	}

	return root;
}

/**
 * Returns the shape that adds `part` to `shape`.
 *
 * @remarks A factory template's static strings follow from its tag and its parts: one empty string per binding,
 * `>`, one per child, and the closing tag. So the tag and the part sequence identify the shape, and walking a tree
 * keyed by the shared descriptors finds the key without building a string per render. Keys start with `\u0001`,
 * which the strings-based `getTemplateShapeKey` keys of transported templates never do, so the two never
 * collide.
 *
 * The tree stops growing at {@link MAX_SHAPE_NODES} nodes, so shapes built from data cannot grow it without bound on
 * a server. Past the cap, or at a descriptor that is not shared (created past {@link MAX_BINDING_PARTS}), the rest
 * of the shape is built for one use with a key in the same format, so equal shapes still get equal keys and no node is
 * added that a later lookup could not match.
 */
function stepShape(shape: ShapeNode, part: TemplatePartDescriptor): ShapeNode {
	const known = shape.next?.get(part);
	if (known) return known;

	const shared = shape.shared && shapeNodeCount < MAX_SHAPE_NODES && isSharedPart(part);
	const next: ShapeNode = { key: `${shape.key}\u0002${describeShapePart(part)}`, parent: shape, part, shared };

	if (shared) {
		(shape.next ??= new Map()).set(part, next);
		shapeNodeCount += 1;
	}

	return next;
}

function readShapeParts(shape: ShapeNode): readonly TemplatePartDescriptor[] {
	const parts: TemplatePartDescriptor[] = [];
	for (let node: ShapeNode | undefined = shape; node?.part; node = node.parent) parts.push(node.part);
	return parts.reverse();
}

/**
 * Builds the static strings of a factory template: one empty string per binding, `>`, one per child, and the closing
 * tag, which a void element does not have.
 */
function createFactoryStrings(type: string, parts: readonly TemplatePartDescriptor[]): readonly string[] {
	const strings = [`<${type}`];
	let open = true;

	for (const part of parts) {
		if (open && part.type === 'child') {
			strings[strings.length - 1] += '>';
			open = false;
		}
		strings.push('');
	}

	if (open) strings[strings.length - 1] += '>';
	if (!voidElementNames.has(type)) strings[strings.length - 1] += `</${type}>`;
	return strings;
}

function describeShapePart(part: TemplatePartDescriptor): string {
	return part.type === 'child' ? 'c' : `${part.kind}:${part.name}`;
}

/**
 * @remarks A component that passes its props on has given its content the same key already, so that is not wrapped again.
 * Content with another key keeps it: a change of either key renders the content anew.
 */
function wrapKeyedValue(value: JsxRenderable, key: unknown): JsxRenderable {
	if (typeof key !== 'string' && typeof key !== 'number') {
		return value;
	}

	if (isKeyedJsxValue(value) && [value.key].includes(key)) {
		return value;
	}

	return {
		key,
		value,
		[KEYED_VALUE_SYMBOL]: true,
	};
}
