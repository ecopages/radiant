/** Runtime marker stamped on every Radiant template result object. */
export const RADIANT_TEMPLATE_RESULT = 1;
/** Property key written on every Radiant template result object. */
export const RADIANT_TEMPLATE_RESULT_FIELD = '_$rType$';
declare const KEYED_VALUE_SYMBOL_TYPE: unique symbol;
/** Symbol key present on keyed JSX wrapper objects. */
export const KEYED_VALUE_SYMBOL: typeof KEYED_VALUE_SYMBOL_TYPE = Symbol.for(
	'@ecopages/jsx.keyed-value',
) as typeof KEYED_VALUE_SYMBOL_TYPE;
declare const SUBSCRIBABLE_JSX_VALUE_SYMBOL_TYPE: unique symbol;
/** Symbol key present on subscribable JSX wrapper objects. */
export const SUBSCRIBABLE_JSX_VALUE_SYMBOL: typeof SUBSCRIBABLE_JSX_VALUE_SYMBOL_TYPE = Symbol.for(
	'@ecopages/jsx.subscribable-value',
) as typeof SUBSCRIBABLE_JSX_VALUE_SYMBOL_TYPE;
declare const CUSTOM_ELEMENT_CHILDREN_SYMBOL_TYPE: unique symbol;
/**
 * Custom-element protocol for taking JSX `children` as one value instead of DOM children.
 *
 * @remarks A custom element class whose static member under this key is `true` when a view creates the
 * element gets no children inside it: the renderer assigns the children, as one value, to the element's
 * member under this key, and assigns it again whenever the view renders new children. The element's own
 * renderer then decides where they go. Any other element, including one whose tag is defined only after
 * the view created it, gets its children as DOM nodes inside it.
 */
export const CUSTOM_ELEMENT_CHILDREN_SYMBOL: typeof CUSTOM_ELEMENT_CHILDREN_SYMBOL_TYPE = Symbol.for(
	'@ecopages/jsx.custom-element-children',
) as typeof CUSTOM_ELEMENT_CHILDREN_SYMBOL_TYPE;
declare const RADIANT_MARKUP_NODE_SYMBOL_TYPE: unique symbol;
/**
 * Symbol key present on trusted markup nodes created via `createMarkupNodeLike` /
 * `unsafeHtml`. Raw `outerHTML` is only emitted when this brand is present.
 */
export const RADIANT_MARKUP_NODE_SYMBOL: typeof RADIANT_MARKUP_NODE_SYMBOL_TYPE = Symbol.for(
	'@ecopages/jsx.markup-node',
) as typeof RADIANT_MARKUP_NODE_SYMBOL_TYPE;

/**
 * Core scalar child value that the renderer can mount directly.
 */
export type JsxPrimitive = boolean | bigint | number | null | string | undefined;

/**
 * Subset of DOM `Node.nodeType` values used by the JSX serialization layer.
 */
export type JsxNodeType = 1 | 3 | 11;

/**
 * Lightweight node-like value that can be serialized without a live DOM node.
 *
 * Raw `outerHTML` is only treated as trusted markup when the value also carries
 * {@link RADIANT_MARKUP_NODE_SYMBOL} (via `createMarkupNodeLike` / `unsafeHtml`).
 * Unbranded objects with `outerHTML` are serialized and mounted as escaped text.
 */
export interface JsxNodeLike {
	childNodes?: JsxNodeLike[];
	nodeType: JsxNodeType;
	outerHTML?: string;
	textContent?: string | null;
	readonly [RADIANT_MARKUP_NODE_SYMBOL]?: true;
}

/**
 * Kinds of dynamic bindings that the JSX runtime can encode into templates.
 *
 * @remarks `bool-or-attr` and `bool-or-prop` bind a signal or binding on a standard boolean attribute, whose kind
 * the factory cannot know without reading it: each value binds as `bool` when it is a boolean, and as `attr` or
 * `prop` otherwise, as a static value of that type would ({@link ValueBindingKind}).
 */
export type BindingKind =
	'attr' | 'bool' | 'bool-or-attr' | 'bool-or-prop' | 'children' | 'event' | 'native-event' | 'prop' | 'ref';

/** A binding kind that applies a value directly, with no per-value choice left. */
export type ValueBindingKind = Exclude<BindingKind, 'bool-or-attr' | 'bool-or-prop'>;

/**
 * Describes what one interpolation slot binds to.
 *
 * The factory knows each slot's kind at construction time and records it here, so
 * the DOM compiler, the SSR serializer, and hydration all read the same structured
 * metadata instead of re-deriving it from the surrounding markup.
 */
export type TemplatePartDescriptor =
	| { readonly type: 'child' }
	| {
			readonly type: 'attribute';
			readonly kind: BindingKind;
			readonly name: string;
	  };

/**
 * Radiant template result produced by the JSX runtime.
 *
 * `strings` holds plain static HTML chunks and carries no binding syntax: every
 * slot's kind and name lives in the parallel `parts` array, where `parts[i]`
 * describes `values[i]` and `strings[i]` is the markup preceding it.
 */
export interface TemplateResultLike {
	readonly ['_$rType$']: typeof RADIANT_TEMPLATE_RESULT;
	readonly rootLocalName?: string;
	readonly ssrIntrinsicProps?: Readonly<Record<string, unknown>>;
	readonly parts: readonly TemplatePartDescriptor[];
	/** Identity of the static template shape, used to reuse compiled blueprints. */
	readonly shapeKey: string;
	readonly strings: readonly string[];
	readonly values: readonly unknown[];
}

/**
 * Template payload shape that can be transported across process or integration
 * boundaries and later rehydrated into a standard template result.
 *
 * This is the wire format, and it is deliberately the *only* place that still
 * accepts binding syntax inside `strings` (` class=`, ` ?hidden=`, ` .value=`,
 * ` @focus=`, ` !click=`). Pass it through `toTemplateResultLike(...)` to convert
 * it into a branded {@link TemplateResultLike}; nothing renders it implicitly.
 */
export interface SerializableTemplateResultLike {
	readonly rootLocalName?: string;
	readonly ssrIntrinsicProps?: Readonly<Record<string, unknown>>;
	readonly strings: readonly string[];
	readonly values?: readonly unknown[];
}

/**
 * Stable identity used to preserve keyed child ownership.
 */
export type JsxKey = number | string;

/**
 * Internal wrapper for keyed child metadata.
 */
export interface KeyedJsxValue {
	readonly key: JsxKey;
	readonly value: JsxRenderable;
	readonly [KEYED_VALUE_SYMBOL]: true;
}

/**
 * Plain object or array state that may back a subscribable binding source when it
 * is not directly {@link JsxRenderable}, but can be projected through `map` or
 * member access.
 */
export type JsxBindingObjectValue = Record<string, unknown> | readonly unknown[];

/**
 * Value that may back a subscribable binding source, including non-renderable
 * object state projected through `map` or member access.
 */
export type JsxBindingSourceValue = JsxRenderable | JsxBindingObjectValue;

/**
 * Generic read/subscribe contract consumable as a JSX child binding.
 */
export interface SignalLike<Value extends JsxBindingSourceValue = JsxRenderable> {
	get: () => Value;
	subscribe: (notify: (value: Value) => void) => () => void;
}

/**
 * JSX child value backed by an external subscription source.
 */
export interface SubscribableJsxValue<Value extends JsxBindingSourceValue = JsxRenderable> {
	readonly [SUBSCRIBABLE_JSX_VALUE_SYMBOL]: true;
	getValue: () => Value;
	subscribe: (notify: (value: Value) => void) => () => void;
	/**
	 * Projects the current value through `project` into a new derived binding.
	 *
	 * The returned binding keeps the same `getValue`/`subscribe`/`SUBSCRIBABLE_JSX_VALUE_SYMBOL`
	 * contract, so it mounts through the existing reactive child/attribute engines with no
	 * special-casing. Because the result is itself a `SubscribableJsxValue`, derivations can be
	 * chained (`.map(a).map(b)`). Create the derived binding once (e.g. a host field) rather than
	 * inside `render()`, because the live-subscription fast path keys on source identity.
	 */
	map<Out extends JsxBindingSourceValue>(project: (value: Value) => Out): SubscribableJsxValueWithAccess<Out>;
}

/**
 * Maps a binding value to a subscribable per member key. For object-like values
 * this is the type behind ergonomic member access (`value.key`). JSX derives
 * each member from its source and updates it when that source notifies.
 */
type SubscribableMemberAccess<Value> = Value extends object
	? {
			readonly [K in keyof Value]: SubscribableJsxValueWithAccess<Extract<Value[K], JsxBindingSourceValue>>;
		}
	: Record<string, never>;

/**
 * `SubscribableJsxValue` enriched with ergonomic per-key member access
 * (`value.key`) for object-like values. Returned by `createSubscribableJsxValue`
 * and `mapSubscribable`; the runtime Proxy provides the matching behavior.
 */
export type SubscribableJsxValueWithAccess<Value extends JsxBindingSourceValue = JsxRenderable> =
	SubscribableJsxValue<Value> & SubscribableMemberAccess<Value>;

/**
 * Value that can be rendered by the JSX runtime.
 */
export type JsxRenderable =
	| JsxPrimitive
	| JsxNodeLike
	| KeyedJsxValue
	| Node
	| SignalLike
	| SubscribableJsxValue
	| TemplateResultLike
	| Iterable<JsxRenderable>;

/**
 * Minimal props contract shared by JSX components that accept children.
 */
export interface JsxPropsWithChildren {
	children?: JsxRenderable;
}

/**
 * Function component supported by the Radiant JSX runtime.
 */
export type JsxComponent<Props extends object = JsxPropsWithChildren> = (props: Props) => JsxRenderable;

/**
 * Function component that awaits its own data.
 *
 * @remarks Renders only on the server, with `renderToStream` or `renderToStringAsync`.
 */
export type JsxAsyncComponent<Props extends object = JsxPropsWithChildren> = (props: Props) => Promise<JsxRenderable>;
