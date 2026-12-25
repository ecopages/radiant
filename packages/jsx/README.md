# Radiant JSX

Radiant JSX is the JSX authoring layer for the Radiant ecosystem.

Use `@ecopages/jsx` when you want TSX syntax, intrinsic element typing, SSR serialization, hydration support, and direct DOM mounting. Keep using `@ecopages/radiant` when you need component classes, decorators, lifecycle, and reactive host state.

[![Version](https://img.shields.io/npm/v/@ecopages/jsx.svg?style=flat-square)](https://www.npmjs.com/package/@ecopages/jsx)
[![License](https://img.shields.io/npm/l/@ecopages/jsx.svg?style=flat-square)](https://github.com/ecopages/radiant/blob/main/packages/jsx/LICENSE)

## Start Here

The shortest accurate mental model is:

1. JSX produces a renderer-neutral template result.
2. The same template result can go to the DOM renderer or the SSR renderer.
3. Fine-grained updates happen at bound child ranges, not through a hook scheduler.

The package surface is intentionally split by use case:

- `@ecopages/jsx` is the full authoring surface. Use it when a file needs both JSX primitives and rendering helpers.
- `@ecopages/jsx/client` is the browser mounting surface. Use it when code should stay client-only.
- `@ecopages/jsx/server` is the SSR surface. Use it when code should stay server-only.
- `@ecopages/jsx/jsx-runtime` and `@ecopages/jsx/jsx-dev-runtime` are the automatic runtime entry points used by TypeScript and bundlers. Importing either, or the first `jsx()` / `jsxs()` call, installs the DOM renderer on a global hook that `getDomRenderer()` reads, so a host library such as Radiant mounts JSX views without importing the renderer itself, and ships it only when the app compiles JSX.

## What This Package Does

`@ecopages/jsx` provides:

- automatic JSX runtime entry points through `@ecopages/jsx/jsx-runtime` and `@ecopages/jsx/jsx-dev-runtime`
- typed intrinsic HTML and SVG elements
- plain function components and fragments
- primary DOM event bindings with `on:*`
- explicit native escape-hatch bindings with `on-native:*`
- explicit property bindings with `prop:*`
- `ref` callbacks that hand a view the nodes it created
- boolean, `data`, `aria`, `class`, `classes`, and `style` normalization (`className` is a type error and is skipped on native elements; use `class`)
- a function in a child (of a native element or a Fragment), `attr`, `bool`, `class`, `classes` or `style` position, a `style` object value, or one that a signal or subscribable resolves to, is skipped, never written out as its source; `prop:`, event handlers and a custom element's properties keep a function as a value
- direct DOM mounting with `createRoot(...)`
- HTML string rendering with `renderToString(...)`, and async components with `renderToStringAsync(...)` and `renderToStream(...)`
- hydration markers and DOM hydration helpers
- direct signal-like child bindings through `get()` and `subscribe(...)`
- subscribable child adapters through `createSubscribableJsxValue(...)`

Use `@ecopages/jsx/server` for server-only helpers such as `renderToString(...)`, server custom-element render hooks, SSR render scope helpers, and hydration binding scope helpers for framework adapters.

`@ecopages/jsx` does not provide component state, hooks, decorators, or a standalone component model. Those stay in `@ecopages/radiant`.

Signal-like values that expose `get()` and `subscribe(...)` can be passed directly as child bindings. `createSubscribableJsxValue(...)` is the adapter case: use it when an external store, emitter, or subscription source does not already speak the signal-like shape but still needs fine-grained child updates. The package consumes reactive values here; it does not define its own full signal system.

## Package Scope

`@ecopages/jsx` owns the rendering primitives for JSX authoring and output.

- TSX authoring compiles to the package runtime entrypoints.
- The runtime produces a renderer-neutral template result and related renderable values.
- The DOM renderer mounts and hydrates those values in the browser.
- The server renderer serializes the same values to HTML.

## Entrypoints

Choose the narrowest entrypoint that matches the environment you are writing for.

| Entrypoint                      | Use it for                                                                | Includes                                                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@ecopages/jsx`                 | shared library code, examples, and app code that wants one import path    | JSX primitives, DOM mounting, hydration, framework-integration helpers, server render-hook types, and shared types                                                   |
| `@ecopages/jsx/client`          | browser entry files and DOM-only helpers                                  | JSX primitives, DOM mounting, hydration, and shared renderable types                                                                                                 |
| `@ecopages/jsx/server`          | SSR adapters, Node or Bun HTML rendering, and custom server-element hooks | `renderToString(...)`, `renderToStringAsync(...)`, `renderToStream(...)`, custom-element render hooks, SSR render scope helpers, and hydration binding scope helpers |
| `@ecopages/jsx/jsx-runtime`     | automatic JSX runtime wiring                                              | `jsx`, `jsxs`, `Fragment`, and runtime JSX types; installs the DOM renderer that `getDomRenderer()` returns                                                          |
| `@ecopages/jsx/jsx-dev-runtime` | dev-mode automatic JSX runtime wiring                                     | `jsxDEV(...)` for development toolchains, plus development-only warnings such as `className` on a native element                                                     |

If a module is environment-specific, prefer the subpath import even when the root barrel would also work. That keeps browser-only and server-only code obvious at the import site.

## SSR Integration Scopes

`renderToString(...)` runs inside an active SSR render scope. `@ecopages/jsx/server` is Node-only and stores that scope in `AsyncLocalStorage`, so concurrent requests and abandoned async work do not leak state across unrelated renders.

Most app code never touches scope directly. Framework adapters are the exception.

### Hydration binding scope

`renderToString(...)` emits hydration markers by consuming one hydrate binding sequence. Most app code should let the renderer own that sequence implicitly.

If an integration composes one page from multiple sibling `renderToString(...)` calls, those calls must share one binding namespace so the client sees one continuous marker stream for that hydration root. `withActiveSsrScopeValue(...)` does not share that namespace: each hydrate-mode `renderToString(...)` without explicit binding state starts at index 0.

Use `createServerHydrationBindingState()` and `withServerHydrationBindingState(...)` from `@ecopages/jsx/server` when you need that explicit control:

- share one binding state across sibling page, layout, and document-shell renders that belong to the same client-owned root
- fork a fresh binding state for a nested SSR root, such as an intrinsic custom-element host that hydrates independently

```ts
import {
	createServerHydrationBindingState,
	renderToString,
	withServerHydrationBindingState,
} from '@ecopages/jsx/server';

const html = withServerHydrationBindingState(createServerHydrationBindingState(), () => {
	const page = renderToString(pageView, { mode: 'hydrate' });
	const shell = renderToString(shellView(page), { mode: 'hydrate' });
	return shell;
});
```

At nested custom-element boundaries, the parent hydration root still owns the custom-element host itself. The nested root starts at the host's rendered internal subtree, not at the host tag.

If you only call `renderToString(...)` once for a root, you do not need these helpers.

### Ids in server markup

A custom element that points at one of its parts, with `aria-controls` or `for`, needs an id no other element has. `createRenderId()` from `@ecopages/jsx/server` gives its host one during a server render, and `undefined` outside it. A Radiant host takes its ids from `@ecopages/radiant/helpers/create-render-id`, which gives one in the browser too. The components of `@ecopages/radiant-ui` use it.

```tsx
const page = renderToString(<Page />, { idPrefix: 'page' });
const footer = renderToString(<Footer />, { idPrefix: 'footer' });
```

- **`idPrefix`** starts the ids. `renderToString`, `renderToStringAsync` and `renderToStream` take it. Give each render in one document its own, and the same one on each request: the same view then gives the same HTML, which keeps the `ETag` of a cached page. Start it with a letter and use only letters, digits, `-` and `_`: the render throws for another one, such as a path.
- **Without `idPrefix`**, or with an empty one, the ids of a render start with a random token. They stay unique, and change with each render.
- **Async content** counts from its place in the markup, so the order in which it becomes ready changes no id of a custom element. A function component runs when its element is created, so one an async component creates after an `await` gets a unique id that can differ between renders.
- **Nested renders** go on counting in the render around them.
- **In the browser** the ids are not counted along: elements hydrate in any order, and markup from several renders shares the page. Markup inserted twice, such as a fetched partial, repeats its ids until an element replaces them.

### Framework render scope

When framework code needs shared server state beyond hydration binding indexes, attach symbol-keyed values to the active JSX SSR scope:

- write with `withActiveSsrScopeValue(key, value, render)`
- read with `getActiveSsrScopeValue(key)`

Prefer `Symbol.for('@your-package.namespace')` keys so the state survives entrypoint boundaries. Scope is async-local so concurrent renders stay isolated. Await I/O outside the scope when you only need the scoped value during a synchronous render snapshot.

```ts
import { getActiveSsrScopeValue, renderToString, withActiveSsrScopeValue } from '@ecopages/jsx/server';

const SHARED_SCOPE_KEY = Symbol.for('@acme/ssr.shared-root');

const html = withActiveSsrScopeValue(SHARED_SCOPE_KEY, { started: true }, () => {
	const shared = getActiveSsrScopeValue<{ started: boolean }>(SHARED_SCOPE_KEY);
	return renderToString(pageView(shared), { mode: 'hydrate' });
});
```

Radiant integrations should prefer Radiant-owned SSR entrypoints when they exist. For example, custom-element SSR runtime state flows through the same JSX scope mechanism internally.

## Host Framework Hooks

`pauseSubscriptions(target)` and `resumeSubscriptions(target)` are for a framework that owns a render target, not for application code. A binding stays subscribed to its source while it is mounted, also when its target is out of the document. Pausing releases the source subscription of every binding mounted into `target` and keeps the bindings; resuming subscribes them again and applies each source that changed meanwhile. Radiant hosts pause their view on disconnect and resume it on connect, so a long-lived signal or store neither holds a detached view nor patches it.

## Install And Configure

Install Radiant with its peer dependencies:

```bash
npm install @ecopages/radiant @ecopages/jsx @ecopages/signals
```

`@ecopages/signals` is a peer dependency of both Radiant and JSX. Both packages must resolve the same Signals instance for shared reactivity.

Minimum TypeScript setup:

```json
{
	"compilerOptions": {
		"jsx": "react-jsx",
		"jsxImportSource": "@ecopages/jsx"
	}
}
```

Or enable it per file:

```tsx
/** @jsxImportSource @ecopages/jsx */
```

## Quick Start With Radiant

The most common path is a `RadiantElement` that returns JSX from `render()`.

```tsx
/** @jsxImportSource @ecopages/jsx */
import { RadiantElement, customElement, prop } from '@ecopages/radiant';

const CounterButton = ({ label, onPress }: { label: string; onPress: (event: MouseEvent) => void }) => (
	<button type="button" on:click={onPress} aria={{ label }}>
		{label}
	</button>
);

@customElement('radiant-counter')
export class RadiantCounter extends RadiantElement {
	@prop({ type: Number, reflect: true, defaultValue: 0 }) count!: number;

	private readonly increment = () => {
		this.count += 1;
	};

	private readonly decrement = () => {
		this.count -= 1;
	};

	override render() {
		return (
			<section class="counter" data={{ state: this.count > 0 ? 'active' : 'idle' }}>
				<h2>Count: {this.count}</h2>
				<div class="controls">
					<CounterButton label="Decrement" onPress={this.decrement} />
					<CounterButton label="Increment" onPress={this.increment} />
				</div>
			</section>
		);
	}
}
```

## Rendering Pipeline

There is one authoring output and two rendering targets.

```mermaid
flowchart TD
    View["JSX view"] --> Template["Template result"]
    Template --> Client["createRoot(...).render(...) or hydrate(...)"]
    Template --> Server["renderToString(...)"]
    Server --> Html["HTML string"]
    Html --> HydrateHtml["Optional hydration markers"]
    HydrateHtml --> Client
```

This is the key simplification:

- JSX authoring is shared.
- DOM rendering and SSR are different consumers of the same structure.
- Hydration is not a second authoring mode. It is an SSR output mode plus a client attach step.

## Internal Architecture

The public entrypoints stay small because the implementation is split by responsibility instead of bundling DOM and SSR behavior into one renderer file.

```mermaid
flowchart LR
	Runtime["jsx-runtime"] --> Values["template results and renderable values"]
	Values --> Client["dom-render"]
	Values --> Server["server-render"]
	Client --> DomInternals["dom-render/* reconciliation, hydration, namespaces, event listeners"]
	Server --> Html["HTML string output"]
```

Read it like this:

- `jsx-runtime` owns authoring output, child-slot semantics, attribute normalization, and runtime value wrappers.
- `dom-render` owns DOM mounting, reconciliation, and hydration.
- `server-render` owns HTML serialization of the same renderable values.
- `dom-render/*` holds the browser-only internals so the public surface can stay small.

Each JSX element is its own template, and a nested element is the value of its parent's child slot. A mount builds the DOM of a template and of the element templates nested in its slots once per combination of shapes, then clones it whole, so a table row and its cells cost one clone. Every nested template still owns its slot: a child that later renders a different shape replaces that slot alone, and its parent and siblings keep their nodes.

### From JSX to DOM

```mermaid
flowchart TD
	Source["JSX source"] -->|"automatic runtime (TypeScript, esbuild, Babel)"| Calls["jsx() / jsxs() calls"]
	Calls --> Factory["createJsxElement: normalize attributes,<br/>one part per binding and per child slot"]
	Factory --> Result["Template result:<br/>tag, parts, values, shape key"]
	Result -->|"a nested element is<br/>the value of a child slot"| Result
	Result --> Compile["getCompiledTemplate<br/>(once per shape key)"]
	Compile --> Blueprint["blueprint for hydration,<br/>clientContent and clientParts for mounts"]
	Blueprint --> Tree["getTemplateTree<br/>(once per namespace and combination of nested shapes)"]
	Tree --> Mount["mountTemplateTree:<br/>one clone, parts bound and first values applied in one pass"]
	Mount --> Update["updateTemplateInstance on later renders"]
	Update --> Attr["attribute parts:<br/>attr, bool, prop, event"]
	Update --> Range["child ranges:<br/>text, template, keyed list, signal subscription"]
```

The factory runs on every render and produces plain objects. Everything after it is cached by shape, so a render that repeats a shape only clones and binds, and an update only walks the parts of the instances it reaches.

A tree also keeps the plain attribute values and text of the template it was built from. A later mount writes only the values that differ, so constants of the markup, such as a class, cost nothing per row. A new list item enters the page in one insertion.

A list item that is one plain element marks its own place in the list. Any other item, such as a custom element, a fragment or text, sits between two empty text nodes. A plain item that other code moved out of the list, such as an open popup or a dragged item, stays where it is: later updates still patch it, and the list removes it when its item goes. A node that other code inserts beside a plain item is not part of the item, so it stays when the item is removed.

## Direct DOM Usage

If you need app-level mounting outside a `RadiantElement`, use the DOM root helper.

```tsx
/** @jsxImportSource @ecopages/jsx */
import { createRoot } from '@ecopages/jsx/client';

function DirectHandlers() {
	function handleClick() {
		console.log('Click');
	}

	const handleInput = (event: Event) => {
		console.log((event.currentTarget as HTMLInputElement).value);
	};

	return (
		<>
			<button on:click={handleClick}>Log click</button>
			<button on-native:click={handleClick}>Always native click</button>
			<input on:input={handleInput} />
		</>
	);
}

const container = document.querySelector('#app');

if (container instanceof HTMLElement) {
	const root = createRoot(container);
	root.render(<DirectHandlers />);
}
```

## Event Handling

Browser events are simpler than they first look. Something happens, the browser creates an `Event` object, and that event starts on the node where the interaction actually occurred. That original node is `event.target`.

From there, the event may travel through the DOM tree. Most UI events you care about, like `click`, `input`, and `keydown`, bubble upward. When a handler runs, `event.currentTarget` is the element whose listener is currently executing. That difference matters: `target` answers "where did this start?" and `currentTarget` answers "which listener is running right now?"

Event delegation is using that travel on purpose: one listener on a container instead of one per item, reading the item from `event.target`. It only works for events that bubble.

Radiant keeps the browser's event model instead of hiding it behind a synthetic event system, and does not delegate for you.

| Use this      | When you want                  | Runtime shape                                               |
| ------------- | ------------------------------ | ----------------------------------------------------------- |
| `on:*`        | The normal event API           | Radiant calls `addEventListener(...)` on the element itself |
| `on-native:*` | The same listener, spelled out | The same                                                    |

`on:*` is the default. Each `on:*` handler is a listener on the element it is written on, whatever the event:

- `this` and `event.currentTarget` are the element. The browser clears `currentTarget` once dispatch ends, so read it before an `await`.
- It runs before the bubble-phase listeners on ancestors, and `event.stopPropagation()` keeps the event from them. A capture-phase listener on an ancestor runs first.
- A later render's new function takes the old one's place among the element's listeners, also during dispatch. `null` or `undefined` removes the listener.
- Once a render or `unmount()` drops the view, the handler no longer runs, also on an element you still hold.
- It runs when an ancestor stops the event, and on an element moved elsewhere in the page, such as a portaled popup.

For many repeated items, one `on:click` on their container, reading the item from `event.target.closest(...)`, costs less memory than a handler per item.

## Fine-Grained Updates

The main non-obvious part of the package is that it already supports child-range subscriptions. A parent tree does not need to rerender when one bound child value changes.

```mermaid
sequenceDiagram
    participant App
    participant Root
    participant Renderer
    participant Binding as Subscribable child
    participant Dom as DOM range

    App->>Root: render(view)
    Root->>Renderer: mount template
    Renderer->>Binding: subscribe(notify)
    Binding-->>Renderer: getValue()
    Renderer->>Dom: mount initial child content
    Binding-->>Renderer: notify(nextValue)
    Renderer->>Dom: patch owned child range only
```

Pass a signal directly, as a child or as an attribute value, when it exposes `get()` and `subscribe(...)`, as `state` and `computed` from `@ecopages/signals` do. Render once and let the signals carry later changes:

```tsx
/** @jsxImportSource @ecopages/jsx */
import { state, type State } from '@ecopages/signals';
import { createRoot, MapItems } from '@ecopages/jsx/client';

type Row = { id: number; label: State<string>; cls: State<string> };
const rows = state<Row[]>([]);

createRoot(document.querySelector('#app') as HTMLElement).render(
	<tbody>
		<MapItems each={rows}>
			{(row) => (
				<tr classes={row.cls}>
					<td>{row.label}</td>
				</tr>
			)}
		</MapItems>
	</tbody>,
);
```

`MapItems` renders each item once and reuses the row while the item stays in the list, so a swap or removal touches only the rows that moved or left. Rows without a `key` are keyed by their item. A row's `label` and `cls` patch its own text and class. The row callback is untracked: reading an item's signals there does not subscribe the view, so bind the signals in the row, as above. `each` must be a signal or subscribable holding an array. Outside JSX, `mapItems(rows, project)` from `@ecopages/signals` is the non-JSX form and returns a `Computed`. A reactive class goes in `classes`, where its value is normalized like a static class value; `class` takes a plain string.

The renderer skips a keyed row whose value is the same object it rendered last time; a new object with equal values is applied in full. `<Fragment key=...>` groups several nodes under one key, and the group moves as a unit when keyed siblings reorder.

Use `createSubscribableJsxValue(...)` when a value has its own update source but does not already match that shape. Think of it as a small renderer adapter, not a separate state model.

```tsx
/** @jsxImportSource @ecopages/jsx */
import { createRoot, createSubscribableJsxValue } from '@ecopages/jsx/client';

let count = 0;
const subscribers = new Set<(value: number) => void>();

const boundCount = createSubscribableJsxValue({
	getValue: () => count,
	subscribe: (notify) => {
		subscribers.add(notify);

		return () => {
			subscribers.delete(notify);
		};
	},
});

const root = createRoot(document.querySelector('#app') as HTMLElement);
root.render(<p>Count: {boundCount}</p>);

count += 1;

for (const subscriber of subscribers) {
	subscriber(count);
}
```

That contract is intentionally small. The package does not impose a single state container, computed graph, or scheduler. It just gives the renderer a stable subscription surface for either signal-like values or explicit subscribable wrappers.

Creating the tree never reads a signal or binding, so a computation that tracks signal reads while it builds the tree, as a Radiant host's `render()` does, does not depend on a bound value. A signal or binding on a standard boolean attribute such as `hidden` binds each value as a static value of the same type would, on the client, on the server and in hydration: a boolean by presence, and anything else as an attribute, or as a property on a custom element unless the element takes that name as an attribute. One case cannot match a static value: on a custom element that takes the name as a property, such as `disabled`, a boolean or `undefined` that replaces a property value leaves the property written, where a static value would bind on a fresh element.

Object-valued bindings expose typed nested members such as `binding.profile.name`. A member binding projects its source and updates when the source notifies. Mutating a nested plain object alone does not notify it.

Arrays and other iterables render as a list of children. A generator, or any other one-shot iterator, is consumed once for that iterator object; the runtime reuses that snapshot while the object remains reachable, including across later renders. JSX `children` normalization consumes the iterator when the element is created, so pass a new iterator to each `jsx()` call if those children should be yielded again.

## Empty Values And Removal

Most code should use normal JavaScript values for empty output and removal semantics.

Use this rule of thumb:

- `null`, `undefined`, and `false` render no child content
- `null` and `undefined` remove normal attributes; `false` on a normal attribute such as `aria-expanded` or `data-open` is written as `"false"`, on the server and on the client
- `false` removes boolean attributes such as `hidden` or `disabled`, whatever the binding's first value, and under `attr:` too
- `bool:name` binds any attribute by presence: `true` writes it empty; `false`, `null`, `undefined` and `''` remove it; a non-empty string is written as given
- a later client render of a boolean or `bool:` binding leaves the live attribute alone when it matches the binding and restores the authored value or absence when it differs
- `null` removes an event listener by omitting the next one
- an existing deferred property binding can be cleared by writing `undefined`; a plain `undefined` part is omitted during normalization

For child content:

```tsx
/** @jsxImportSource @ecopages/jsx */

const nextLabel = shouldShowLabel ? 'Ready' : null;

return <p>{nextLabel}</p>;
```

A child expression keeps its place in the template whatever value it holds, so the template shape follows the authored markup. `null`, `undefined`, `false` or an empty list leaves an empty range. A fragment with several children resolves to one entry per child, with `null` for an empty one, and a list keeps one entry per item, with nested lists as nested entries. A nested list is never merged into its parent: a keyed group such as `rows.map(...)` keeps its own range and its nodes whatever its siblings hold, so an unkeyed sibling that fills or empties beside it changes nothing in it, whichever of `jsx`, `jsxs` or `jsxDEV` built it. When every filled item is itself keyed, the list drops its holes and reconciles by key; a list that mixes keyed and unkeyed items matches keyed entries by key and unkeyed entries by position around them. Keys match within one list only: to keep the nodes of items that move between groups, or of a group that another group is inserted before, key the groups too, for example with a keyed `Fragment` around each group. A key that appears twice in one list renders once, at its first position, as in a keyed list. Showing, hiding or emptying a child patches that range only: the element around it and its siblings keep their nodes.

For attributes and bindings:

```tsx
/** @jsxImportSource @ecopages/jsx */

return (
	<button
		class={shouldResetClass ? undefined : 'toolbar-action'}
		hidden={isVisible ? false : true}
		on:click={isInteractive ? handleClick : undefined}
		prop:payload={hasPayload ? payload : undefined}
	/>
);
```

Attribute normalization drops `undefined` parts, so a spread such as `<input {...attrs} />` binds exactly the keys it holds at each render. The element's identity does not depend on that key set: when the same tag renders again with the same number of child slots, the renderer keeps the element and its children and updates the attributes in place. A key that appears is set, a key that disappears or becomes `undefined` is removed, and a handler that appears or disappears is attached or detached once, with no duplicates. Focus, caret position and anything bound to the node survive. A dropped `prop:*` binding is assigned `undefined`, because the element cannot say what its default was. A different tag, or a different number of children, still replaces the element. As in React, two same-tag elements swapped at one position (for example `cond ? <input a /> : <input b />`) are therefore one reused element; give them distinct `key`s when they must be different nodes.

Migration notes for this behaviour:

- On a custom element most names are property bindings by default, so a key a spread drops sets `el.<key> = undefined` on the kept element instead of recreating it with its `@prop` defaults.
- Reuse crosses component boundaries: two different function components that render the same root tag at the same position share the node, where React would remount. Give such elements distinct `key`s. A changed `key`, or one that is added or removed, replaces a single child as it does a list item.
- JSX-attached native listeners are registered through an object of their own per binding, so `el.removeEventListener(type, handler)` with your own function no longer removes a listener that JSX attached. Remove it by changing the JSX instead. Keys that stay bound keep their reactive subscription.

### Textarea children

`textarea` children are default content, not a controlled `value`. The renderer compares the authored string to `.defaultValue`:

- The first mount, and any later render whose authored children changed, writes both `.defaultValue` and `.value`.
- Re-rendering the same authored children leaves user edits in `.value`.
- Form reset still returns to the last authored children via `.defaultValue`.

Server rendering preserves a leading newline in the parsed textarea value. Hydration compares the authored and parsed defaults with line endings normalized to LF so it preserves pre-hydration edits.

`title`, `style`, and `script` also receive children as character data, but they write `textContent` whenever the authored string changes. They have no separate user-edit field to preserve.

To drive a textarea from application state, pass a new child string when that state changes, or bind `prop:value`.

## Dev Warnings

The runtime warnings are intentionally defensive around hydration markers and renderer-owned DOM anchors because those failures are otherwise silent and hard to debug. `jsxDEV` from `@ecopages/jsx/jsx-dev-runtime` also warns once per tag when a native element gets `className`, which JSX skips; use `class`. Once the development runtime is imported, the renderer warns once per position when a function lands in a child, `attr`, `bool` or `style` position (`<p title>`, `child of <p>`), in a `style` object value (`style value color`), or in a `class` or `classes` list (`class value`). A function that a signal or subscribable resolves to is skipped the same way, in a child or an attribute (`a child`, `an attribute`). Without the development runtime no warning formatter is installed, so the skip is silent: the child renders nothing and the attribute is absent, on the client and in `renderToString`, plain and hydrate mode.

They are already off in production by default. In development, you can force them on or off globally:

```ts
import { setDevWarningsEnabled } from '@ecopages/jsx/jsx-dev-runtime';

setDevWarningsEnabled(false);
setDevWarningsEnabled(true);
setDevWarningsEnabled(undefined);
```

Pass `undefined` to return to the default behavior, which is "on in development, off in production".

## SSR And Hydration

`renderToString(...)` now has two explicit output modes:

- `mode: 'plain'` emits plain HTML without hydration markers
- `mode: 'hydrate'` emits hydratable HTML with binding markers

```tsx
/** @jsxImportSource @ecopages/jsx */
import { renderToString } from '@ecopages/jsx/server';

const view = (
	<button class="action" hidden={false} aria={{ label: 'Ship order' }}>
		Ship
	</button>
);

const html = renderToString(view, { mode: 'plain' });
const hydratedHtml = renderToString(view, { mode: 'hydrate' });
```

```mermaid
flowchart TD
	View["JSX view"] --> R2S["renderToString(view, { mode })"]
	R2S --> Walk["serializeRenderable:<br/>walks template results depth first"]
	Walk --> Kind{"element"}
	Kind -->|"intrinsic"| Html["static strings and escaped values;<br/>hydrate mode adds data-radiant-jsx-bind-N<br/>and range comments around reactive children"]
	Kind -->|"custom element (tag with -)"| CE["construct it, apply attributes"]
	CE --> Hook{"render hook installed?<br/>withServerCustomElementRenderHook"}
	Hook -->|"yes, such as Radiant's bridge"| HookMarkup["the hook returns the host's markup;<br/>children as light DOM (renderServerLightDom)<br/>or as a value"]
	Hook -->|"no"| Self{"renderHostToString?"}
	Self -->|"yes"| SelfMarkup["the element serializes itself"]
	Self -->|"no"| Fallback["authored markup,<br/>upgraded on the client"]
	Html --> Out["HTML string"]
	HookMarkup --> Out
	SelfMarkup --> Out
	Fallback --> Out
```

Hydrated SSR adds binding markers so `hydrate(...)` can attach listeners and dynamic parts without rebuilding the existing DOM tree. A page root with no marker of its own can also reconnect when a nested element already owns its content through its own client root, such as a custom element or an island root (it hydrated or rendered itself, possibly updating since) and the page's static markup still matches; otherwise the marker requirement remains.

Property bindings are client-only in generic JSX SSR. A `prop:*` value may be an object, function, DOM node, or framework instance, so JSX emits a hydration marker but does not stringify the value into HTML. If a custom element's pre-hydration state matters, represent that state through a reflected/serializable attribute or the owning framework's SSR bridge, and keep the custom element's default aligned with the server output.

Adjacent text child bindings that SSR collapses into one text node are split into independent ranges during hydration. Empty reactive children between text bindings retain their position when they later produce content.

A reactive child (a signal, a binding or `MapItems`) can hold a different value on the client than the server rendered, for example after a client-side navigation that kept a store. Hydration therefore never sizes a reactive child from the client's snapshot:

- A child that is its element's only content, such as `<ol>{rows}</ol>`, owns every node of that element. The server emits nothing extra.
- A reactive child beside other nodes, such as `<p>Count: {count}</p>`, is wrapped in `<!--[-->` and `<!--]-->` in hydrate mode, and owns what they enclose. The comments are removed during hydration.
- The server renders a reactive child's snapshot in a marker namespace of its own, so a snapshot with more or fewer rows does not shift the `data-radiant-jsx-bind-N` indexes after it.

The child then reconnects its current snapshot to those server nodes, then subscribes. When the snapshot matches what the server rendered, its nodes are kept in place, with their focus and listeners. When it does not, the child renders its snapshot over the server nodes it owns, and leaves its siblings alone.

Other content can differ too, such as `{condition && <Banner />}` with another condition on the client. Hydration then shows the client's content:

- Another text is written into the server's text node, and another element replaces the server's element.
- When an element's server nodes do not add up to its children, they are lined up first: nodes that no child matches are removed, and a child without nodes is rendered. Every other node stays, with its focus and state. Children are matched by kind and tag name, not by `key`, so an item added at the start of a list of equal tags updates the items in place. This applies to elements and fragments whose children are all dynamic, which is every element written in JSX.
- Raw markup, DOM nodes and templates that are not one element cannot be told from their siblings. An element that holds one renders all its children again when its nodes do not add up, and a fragment at the root renders again as a whole. In a list, a signal or a fragment, markup whose elements have the server's names keeps them as they are, also when their content differs, because a script may have changed it.
- An attribute that only the server set stays on an element that is kept, because finding it would slow down the hydration of every element.
- An element that has no children on the client keeps the content it has in the page, because a script may have put it there.

### Async Content And Streaming

An async function component awaits its own data. Render it with one of two functions from `@ecopages/jsx/server`:

- `renderToStringAsync(view, options)` waits for everything and returns one string, for a page cache, a static export or client navigation. It rejects with the first error. With `onError`, a failed `<Loading>` shows its `error` view or its fallback instead, as in a stream; do not cache a result for which `onError` ran. An error outside a `<Loading>` always rejects.
- `renderToStream(view, options)` returns `{ shell, chunks }`: the page at once, then the late content in the order it becomes ready.

`<Loading>` marks content that may arrive late. Its `fallback` is sent with the shell, and its optional `error` view replaces the fallback when the content fails; without one, the fallback stays.

```tsx
import { Loading } from '@ecopages/jsx';
import { renderReveal, renderToStream } from '@ecopages/jsx/server';

const Reviews = async ({ id }: { id: string }) => <p>{(await db.review(id)).text}</p>;

const Page = () => (
	<main>
		<Loading fallback={<p>Loading reviews…</p>} error={<p>Reviews are unavailable</p>}>
			<Reviews id="42" />
		</Loading>
	</main>
);

const { shell, chunks } = renderToStream(() => <Page />, { signal: request.signal, onError });

write(await shell);
for await (const { id, html } of chunks) {
	const { before, after } = renderReveal(id, { nonce });
	write(`${before}${html}${after}`);
}
```

- **`view` is a function.** Components run when their element is created, so a tree built before the call is outside the render scope.
- **The shell** waits for async content outside a `<Loading>`, and rejects with its original error. Content that needs no I/O goes inline, with no fallback.
- **Order.** The content of a nested `<Loading>` always comes after the content that holds it. Keep that order, and send `before`, `html` and `after` together. `html` may be a bare `<tr>` or `<option>`, so do not parse it as body content.
- **Errors.** `onError(error, id)` runs for each failure in a `<Loading>`, before `chunks` ends. When `signal` aborts, each `<Loading>` still waiting counts as failed with the abort reason: its `error` view is sent, then `chunks` ends. A shell that is not ready rejects. When the signal has aborted before the render, content that needs no I/O still renders, nested or not. `onError` also runs when the signal aborts because the client left, so abort with a distinct reason for a time limit if you log errors.
- **`idPrefix`** keeps ids apart when one document holds several renders, those of `<Loading>` and those of [`createRenderId()`](#ids-in-server-markup).
- **Scope.** Late content renders in the scope where it was placed: context providers, `withActiveSsrScopeValue(...)` and the caller's own `AsyncLocalStorage`.
- **Rejected, with an error that names the position:** attributes, the text of `title`, `textarea` and raw-text elements, `<Loading>` inside `svg` or `math`, a custom element's own `render()`, `renderToString(...)`, and the browser.
- **Hydration.** Page-level `hydrate(...)` cannot run a view that holds async components. Custom elements in late content hydrate on their own. Load the scripts that define them deferred, as `type="module"` is by default: an element that hydrates before late content reaches its children can lose it on its next update.

An async component whose element is created but never rendered fails silently, and so does a promise left in a view whose render failed or in a `fallback` or `error` view that is not shown. A promise that never reaches a render, such as a child that a component ignores, is yours to handle.

### Hydration Root Shapes

`hydrate(...)` reconnects a template or iterable root in place. A reactive wrapper hydrates its current snapshot, then subscribes. Any other shape falls back to a full client render.

| Root shape                                                                                            | Recovery path      | Notes                                                                                             |
| ----------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| Single template (`<section>...</section>`)                                                            | Template hydration | Reconnects attribute and child parts in place                                                     |
| Custom element not defined yet, or one that takes a Children Value, with DOM children in the template | Client render      | Its server content may be its own render; a defined element that takes DOM children hydrates them |
| Single template with no marker, around an element that owns its content through its own client root   | Template hydration | Only when the static markup matches and the template puts nothing inside that element             |
| Iterable / fragment (`<>...</>`)                                                                      | Iterable hydration | Hydrates each child into the mounted ownership tree                                               |
| Reactive wrapper around either shape                                                                  | Inner snapshot     | Reconnects the current value, then subscribes                                                     |
| Anything else                                                                                         | Client render      | Full mount; leftover SSR markers are replaced                                                     |

Iterable fragment hydration supports lists of intrinsic template children (for example `<> <button/> <span/> </>`), including subscribable child bindings inside those templates and nested lists such as `<>{items.map(renderItem)}<footer/></>`. Each recovered child template stays in the root's ownership tree, so `unmount()` and later replacement renders dispose subscriptions and stop the handlers.

Keyed identity is retained for keyed entries even when a list also has unkeyed entries. A mixed keyed/unkeyed list hydrates with keyed and positional ownership, so a later update does not rebuild keyed nodes when an unkeyed sibling changes. A reactive child at the fragment root reconnects like any other reactive child. A root whose nodes still cannot be reconnected falls back to a full client render. If an earlier sibling had already subscribed when that fallback happens, that sibling is disposed first. Incomplete recovery inside a single template disposes parts that already subscribed before falling back.

Global SSR marker indexes are shared across both recovery paths via `planTemplateHydrationIndices(...)` in `hydration-bindings.ts`, so fragment children resolve `data-radiant-jsx-bind-*` attributes against the same namespace used by `renderToString(..., { mode: 'hydrate' })`.

List children inside a hydrated range reconnect through the same path as a root template, so a child carrying dynamic content — `<li>{item.name}</li>` — keeps its SSR elements rather than being rebuilt. A child whose template owns several root nodes reconnects too. Both element and text-node identity are preserved, so listeners, focus, and selection survive hydration. `pnpm run bench:hydrate` measures these shapes.

When a parent rerenders, a nested custom element that is already in the correct position stays connected, so its lifecycle callbacks do not run again. The same guarantee applies to the parent rerender that follows hydration.

A matching, already-defined custom-element host keeps its server node during hydration. A custom element whose class takes its children as a value ([Children as a value](#children-as-a-value)) receives that value through its own binding and hydrates its rendered content in its own marker namespace. Other matching custom elements reconnect authored light-DOM children in place, so the host's lifecycle does not run again merely because its parent hydrates or rerenders. Nodes that such an element added before its parent hydrated stay when it is certain that they are its own. A late-defined or mismatched host, or an unrecoverable template, falls back to reconciliation. A host is mismatched when a child is missing or was moved past a child of another tag, when the children fit its nodes in more than one way, such as an added `<div>` next to a `<div>` child, or when a node is left over beside an empty slot or a list, which may have rendered more on the server. Children of the same tag are matched by position, so an element should not reorder those before its parent hydrates. An empty text node in a child list serializes to nothing, so hydration inserts it.

When a page's own bindings are absent, the page can still reconnect after a nested element, such as a custom element or an island root, took ownership of its content through its own client root: it hydrated and consumed its markers, or its view had none and it rendered over its server markup. A client root on that element is the sign, and it stays across the element's later renders. The client compares the page's single root and its static markup, and adopts only when such an element is in it and the page puts nothing inside that element; anything else still renders fresh.

### Benchmarks

| Command                    | Measures                                                                |
| -------------------------- | ----------------------------------------------------------------------- |
| `pnpm run bench:server`    | `renderToString` throughput in Node and Bun                             |
| `pnpm run bench:hydrate`   | Client `hydrate(...)` in Chromium, per root shape                       |
| `pnpm run profile:hydrate` | Per-binding SSR emission cost (this is an SSR profile despite the name) |

`bench:hydrate` renders fixtures in Node, bundles the measurement code for the browser, and runs each scenario in its own browser context so a leaking shape cannot inflate the next one. It reports:

- `medianMs` / `minMs` — time inside `hydrate(...)` only; parsing and teardown are outside the timer. With `BENCH_LAYOUT=1` the timer also covers the layout that hydration causes, which is fairer when one shape reuses server nodes and another replaces them.
- `drift` — median of the later rounds over the earlier ones. Rounds are identical and each is unmounted, so a value meaningfully above `1` means hydration left state behind.
- `reconnected` — whether SSR nodes survived. Each scenario declares what it expects and the run **fails** on a mismatch, because a shape that silently falls back to a full client render still produces plausible-looking numbers.

### SSR Marker Lifecycle

Hydration markers are not ad hoc attributes. They are one shared index namespace that connects server serialization to client recovery.

```mermaid
flowchart TD
  JSX["JSX view"] --> Serialize["renderToString({ mode: 'hydrate' })"]
  Serialize --> Markers["data-radiant-jsx-bind-N descriptors"]
  Markers --> DOM["SSR DOM in the page"]
  DOM --> Dispatch["hydrate(value, target)"]
  Dispatch --> Path{"Root shape?"}
  Path -->|single template| Template["hydrateTemplateInstance"]
  Path -->|fragment / iterable| Iterable["hydrateIterableRoot"]
  Path -->|other roots| Render["render() fallback"]
  Template --> Live["Live template parts + subscriptions"]
  Iterable --> Live
  Render --> Live
```

**1. Serialize.** `serializeRenderable(...)` walks the JSX tree depth-first. Each attribute interpolation that needs a marker calls `takeNextHydrationMarkerIndex(...)` and writes `data-radiant-jsx-bind-N="kind:name"` through `resolveHydrationMarkerAttributeName(...)`.

**2. Index contract.** `hydration-bindings.ts` owns the marker prefix, descriptor format, index advancement, and DOM walks. Iterable hydration advances `nextBindingIndex` with `countHydrationMarkers(...)` per child. Each recovered child template then calls `planTemplateHydrationIndices(template, bindingBaseIndex)` so fragment siblings stay aligned with the same global namespace. A reactive child takes no indexes from its parent's namespace: its snapshot starts a namespace of its own at `0`, on the server and on the client.

**3. Recover.** `hydrate(...)` dispatches on root shape as in [Hydration Root Shapes](#hydration-root-shapes). A markerless page root may use a nested element that owns its content through its own client root as its recovery signal when its static markup matches. Failed recovery disposes any parts that already subscribed, then falls back to a full client render.

Raw-text children (`style`, `script`, `xmp`, `iframe`, `noembed`, and `noframes`) are text-content parts on the client, so signal values stay live without comment anchors. String SSR joins their child values before escaping, then escapes the joined text once for the context the browser parses it in:

- **HTML:** only the element's own closing sequence (`</style`, `</script`, ..., any case, followed by whitespace, `/` or `>`) is rewritten to `<\/name`. Other text stays byte-identical, so CSS such as `@media (width < 600px)` and script such as `a < b` keep their meaning.
- **Inside `svg` or `math`:** these tags are ordinary elements, so the text is entity-escaped like other text. The parser decodes the entities back to the original characters. The content of an SVG `foreignObject`, `desc` or `title` is HTML again; under `math` they stay foreign.
- **Across a custom element:** a registered custom element inside `svg` or `math` keeps that namespace for its content. The render hook gets it as `context.foreignContent` and `renderHostToString` as the `foreignContent` option, and the default children and the fallback markup serialize in it. `renderServerLightDom` takes it as its third argument. A hook that serializes a view itself passes it on with `renderToString(view, { foreignContent })`.

The closing-tag rewrite does not cover the script parser's escaped states: inside `<script>`, the text `<!--<script>` stops the real closing tag from ending the element. When a script carries data, such as a JSON payload, escape every `<` in it as `\u003c`.

**Counter-shaped fragment example:**

```tsx
/** @jsxImportSource @ecopages/jsx */
import { createSubscribableJsxValue, Fragment, jsx, jsxs } from '@ecopages/jsx';
import { renderToString } from '@ecopages/jsx/server';
import { createRoot } from '@ecopages/jsx';

let count = 0;

const boundCount = createSubscribableJsxValue({
	getValue: () => count,
	subscribe: (notify) => {
		/* store + call notify(count) on updates */
	},
});

const view = () =>
	jsxs(Fragment, {
		children: [
			jsx('button', { id: 'dec', children: '-' }),
			jsx('span', { id: 'metric', children: boundCount }),
			jsx('button', { id: 'inc', children: '+' }),
		],
	});

// SSR: one global namespace, allocated depth-first across fragment siblings.
const html = renderToString(view(), { mode: 'hydrate' });

// Client: iterable hydration reconnects each child template against its DOM slice,
// including subscribable child text inside <span> without rerendering the fragment root.
const container = document.querySelector('#counter')!;
container.innerHTML = html;
createRoot(container).hydrate(view());
```

For that fragment, attribute markers are allocated like this:

| Global index | Template child       | Binding   |
| ------------ | -------------------- | --------- |
| `0`          | `<button id="dec">`  | `attr:id` |
| `1`          | `<span id="metric">` | `attr:id` |
| `2`          | `<button id="inc">`  | `attr:id` |

Iterable hydration assigns each child `bindingBaseIndex` by counting prior siblings with `countHydrationMarkers(...)`, so sibling templates reuse the same numbering that `renderToString(..., { mode: 'hydrate' })` wrote into the HTML.

Attribute markers cover dynamic attributes, listeners and `ref` callbacks (`ref:ref`, with no value). Subscribable child text such as `{boundCount}` does not use `data-radiant-jsx-bind-*`; template compilation places comment markers around the child range in its blueprint, and iterable hydration reconnects those ranges during `hydrateTemplateInstance(...)`. In the server HTML a reactive child is either its element's only content or sits between `<!--[-->` and `<!--]-->` comments, as [SSR And Hydration](#ssr-and-hydration) describes. Children of `textarea`, `title`, `style`, and `script` cannot use comment anchors — Chromium treats those comments as literal text — so compilation uses a locator attribute that is stripped from the blueprint, and hydration reconnects those slots as text-content parts.

A hyphenated tag is a custom-element subtree root, registered or not. The serializer and the client marker counter share that rule, so a nested custom element's own parts never take indexes from the parent namespace. An unregistered hyphenated tag serializes without parent markers. Nested registered hosts fork a fresh binding namespace during SSR so each host hydrates independently; see `withServerHydrationBindingState(...)` and framework bridges such as Radiant's element SSR hook. JSX children applied to a nested custom element as light DOM are serialized as plain markup without markers; when the server host matches the authored template, parent hydration reconnects that light DOM in place. A hook that hands an element its children as a value (see [Children as a value](#children-as-a-value)) lets the element serialize and hydrate them in its own namespace instead.

### SSR-Capable Custom Elements

Within the JSX SSR pipeline, any intrinsic tag containing `-` is a custom-element subtree root. A registered tag is also an SSR custom-element candidate.

There are three practical outcomes during SSR:

- generic SSR-capable custom elements implement `renderHostToString(...)` and can be serialized directly by `@ecopages/jsx/server`
- framework-owned custom elements, such as `RadiantElement`, are adapted through the server custom-element render hook so JSX does not need framework-specific branches in its core renderer
- plain registered custom elements without an SSR contract fall back to their authored markup so the client can still upgrade them later

Important: `RadiantElement` does **not** expose a durable instance method named `renderHostToString()`. Radiant installs a server custom-element render hook and serializes hosts through its own server pipeline (`renderComponent(...)`, `renderRadiantElementHostToString(...)`). The generic instance contract below is for third-party custom elements that opt into JSX SSR directly.

The generic contract is intentionally small:

```ts
import type { RenderToStringOptions } from '@ecopages/jsx/server';

type ServerRenderableCustomElement = {
	renderHostToString(options?: RenderToStringOptions): string;
};
```

That means JSX itself does not distinguish between "Radiant custom element" and "standard custom element" as first-class renderer categories. Instead, it understands one generic SSR-capable shape plus one hook seam for frameworks that need richer host rendering.

Use `withServerCustomElementRenderHook(...)` from `@ecopages/jsx/server` when a framework wants to intercept a registered custom-element instance and replace the default generic SSR path with framework-aware host rendering.

The element's JSX children are applied as light DOM (`innerHTML`) before the hook runs. A framework that needs to choose _when_ they serialize, for example inside the host's context providers, registers the hook with `{ ownsChildren: true }`. A hook that then returns a render must call `context.applyChildren()` itself; `context.children` holds the raw JSX. Elements the hook does not claim still get their children applied.

Such a hook can apply the children as nodes, not a string, with `renderServerLightDom(children, ownerDocument)` from `@ecopages/jsx/server`. It returns DOM nodes built with `ownerDocument`:

- **Values:** text becomes text nodes and attribute values are set as values, so no value is escaped and parsed back.
- **Static markup:** parsed once per template shape with the document's own parser, as the client template compiler does.
- **Nested custom elements:** they render through the active hook.
- **Text-only elements:** `script`, `style`, `textarea` and `title` get their text verbatim.
- **Markers:** the output carries no hydration markers, matching the plain light-DOM serialization.
- **Foreign content:** pass the hook context's `foreignContent` as the third argument when the element sits inside `svg` or `math`. Nested custom elements then render, and their markup is parsed, in that namespace.

Reactive values passed to a registered, SSR-capable custom element are resolved to their current snapshot before the instance receives them. Its `renderHostToString(...)` method or server hook can then reflect or consume that snapshot so `data-*`, reflected attributes, and property-backed host state stay aligned in plain and hydrate SSR output.

## Authoring Patterns

### Intrinsic Elements

```tsx
const view = (
	<section>
		<h2>Status</h2>
		<svg viewBox="0 0 24 24" aria={{ hidden: true }}>
			<circle cx="12" cy="12" r="10" />
		</svg>
	</section>
);
```

### Custom Elements

When the custom element class is available, annotate its public JSX props with `JSX_PROPS` and use the class as the JSX element type.

```tsx
import type { JSX_PROPS } from '@ecopages/jsx';

type UserCardProps = {
	name: string;
	isAdmin: boolean;
};

class UserCard extends HTMLElement {
	declare readonly [JSX_PROPS]?: UserCardProps;
}

customElements.define('user-card', UserCard);

<UserCard name="Ada" isAdmin={false} />;
```

Custom elements default to property bindings for unprefixed names, with a small attribute-default set for obvious HTML semantics: `id`, `class`, `style`, `title`, `role`, `slot`, `part`, `tabindex`, `hidden`, `lang`, `dir`, plus expanded `data-*` and `aria-*`. Use `attr:*` when a non-default name must serialize to markup, `bool:*` for a boolean attribute that should be present or absent rather than `"true"` / `"false"`, and `prop:*` when you want to override the default explicitly. Unregistered tags still type-check. A custom tag declared in `HTMLElementTagNameMap` gets its public `JSX_PROPS` contract, while tags without that marker retain the open fallback.

`JSX_PROPS` declares the public unprefixed props on the element class. `prop:*` bindings are typed from the class instance, `attr:*` bindings use the DOM attribute value type, and `bool:*` bindings take `boolean | null | undefined`. Required fields in the declared props remain required.

`prop:*` accepts any writable, non-method instance property. Readonly fields and getters without a setter are rejected, because assigning them throws or replaces state the element owns. Every public field is writable this way, including Radiant `@state` fields: decorators do not change a field's type, so JSX cannot tell `@prop` from `@state`. Mark internal state `protected` or `private` to keep it out of `prop:*`.

A subclass can widen the props by redeclaring `declare readonly [JSX_PROPS]?: WiderProps` (no `override`; `declare override` does not compile). A class meant to be extended can instead take its public props as a type parameter:

```tsx
class UserCard<Props extends UserCardProps = UserCardProps> extends RadiantElement {
	declare readonly [JSX_PROPS]?: Props;
	@prop({ type: String }) name = '';
}

class AdminCard extends UserCard<UserCardProps & { level: string }> {
	@prop({ type: String }) level = '';
}
```

At runtime, JSX resolves the class to its tag from Radiant's `@customElement(...)` metadata or the registered browser `customElements` registry. The class must be decorated or registered before rendering; an unregistered class throws a `TypeError`. So does a class that extends a built-in element other than `HTMLElement`, because customized built-ins are unsupported.

```tsx
<UserGridElement id="people" class="panel" items={rows} selection={currentRow} attr:status="ready" prop:api={gridApi} />
```

If JSX only uses a tag name and does not import the class, declare the tag in the standard DOM map. The tag then uses the public props from the class's `JSX_PROPS` declaration:

```tsx
import type { JSX_PROPS } from '@ecopages/jsx';

type UserGridRow = {
	id: string;
};

type UserGridProps = {
	items: UserGridRow[];
	selection?: UserGridRow;
};

type UserGridApi = {
	focusRow(id: string): void;
};

class UserGridElement extends HTMLElement {
	declare readonly [JSX_PROPS]?: UserGridProps;
	api?: UserGridApi;
}

declare global {
	interface HTMLElementTagNameMap {
		'user-grid': UserGridElement;
	}
}

customElements.define('user-grid', UserGridElement);

const rows: UserGridRow[] = [{ id: '1' }];
const currentRow = rows[0];
const gridApi: UserGridApi = {
	focusRow: (_id) => undefined,
};

<user-grid items={rows} selection={currentRow} prop:api={gridApi} />;
```

`JsxCustomIntrinsicElements` remains available as a supported compatibility path for existing module augmentations.

### Children as a value

A custom element can take its JSX `children` as one value instead of DOM children. Its class sets a static `CUSTOM_ELEMENT_CHILDREN_SYMBOL` member (exported from `@ecopages/jsx`) to `true`; when a view creates the element while that class is defined, the renderer puts nothing inside the element and assigns the children, normalized like any child list, to the element's `CUSTOM_ELEMENT_CHILDREN_SYMBOL` member after the element is in the DOM. Every later render of the view assigns the new children again. The element's own renderer then decides where they go, and it is the only renderer that touches the resulting nodes. `RadiantElement` answers `true` when its class overrides `render()`.

Any other element keeps its children as DOM nodes inside it, including an element whose tag is defined only after the view created it. The lookup happens when the view creates the element, so a later render of the view after the definition creates a new element that takes the value. On the server the class is not consulted: a custom-element render hook registered with `{ ownsChildren: true }` gets the raw children as `context.children` and decides; without that option they are applied as light DOM before the hook runs.

### Function Components And Fragments

```tsx
type CardProps = {
	title: string;
	children?: import('@ecopages/jsx').JsxRenderable;
};

const Card = ({ title, children }: CardProps) => (
	<>
		<article class="card">
			<h2>{title}</h2>
			{children}
		</article>
	</>
);
```

### Event Bindings

```tsx
<button on:click={this.handleClick}>Save</button>
<button on-native:click={this.handleNativeClick}>Save with native attachment</button>
```

`on:*` is the normal event API, and `on-native:*` binds the same way. Both attach the listener to the element, and neither wraps the browser event in a React-style synthetic object. See [Event Handling](#event-handling).

### Property Bindings

```tsx
<custom-editor prop:value={draft} prop:config={editorConfig} />
```

Use `prop:*` when the target must receive a real property value instead of a serialized attribute, or when you want to be explicit even though custom elements already default most unprefixed names to properties.

### Refs

```tsx
<input ref={(node) => { this.input = node; }} />
<canvas ref={(node) => { if (node) return observe(node); }} />
```

`ref` is reserved on every intrinsic element, custom elements included. Its value is a callback typed per element as `JsxRefCallback<HTMLInputElement>`:

- It is called with the node once the node is in the page: on a client render, and on hydration with the server node the hydrator adopted, not a clone.
- If it returns a function, that function runs when the element is removed or the callback is replaced. Otherwise the callback is called once more with `null` at that point, so its parameter is `Element | null`. A callback must return nothing or a function: the types reject an arrow that assigns a field and so returns the node, and at runtime any other return value is ignored. A `ref` value that is not a function binds nothing.
- Passing the same callback on a re-render does nothing; passing another detaches the old one and attaches the new one. A keyed move keeps the node and does not call it again. Dropping `ref` detaches it, and `ref={undefined}` binds nothing. Identity decides, as in React 19: a callback that threw on attach is not called again on a later render while it stays the value, and only a different callback or dropping `ref` ends it.
- Attaches run child before parent, siblings in document order, and after every property write of the pass, so a parent's callback sees its whole subtree attached (React 19 commit order). Detaches and cleanups run parent before child, also as in React.
- A callback or cleanup that throws is reported from a microtask as an uncaught error (a `window` `error` event in a browser) and does not stop the other refs or the disposal in the same pass. A callback that threw on attach is still called with `null` on detach.
- It never runs on the server and is never written out: no `ref` attribute or function source reaches the DOM or the HTML, in plain or hydrate mode. A hydrate-mode element carries a `data-radiant-jsx-bind-N="ref:ref"` marker, like any client-only binding, and the hydrator removes it. The marker exists only while `ref` is not `undefined`, so pass it on the server and the client alike: when only one side has it, the later markers of that view are numbered differently, the hydrator does not remove them, and they stay in the page.
- It is an ordinary prop on a function component: the component receives it, and passes it on to an element or ignores it.

A ref is not a signal, and a re-render does not run it again. Use it to own nodes a view wrote into another host's children, or to hand a callback to descendants through props or context.

### Structured `data`, `aria`, `class`, and `style`

```tsx
<section
	class={['panel', isActive && 'panel--active']}
	classes={['surface', { interactive: true }]}
	style={{ backgroundColor: 'white', fontSize: '14px' }}
	data={{ tid: 'panel', state: 'ready' }}
	aria={{ live: 'polite' }}
/>
```

`class` takes a string. `classes` takes a string, a list or a class map, or a signal or subscribable holding one, which binds live: each change is normalized the same way and patches the attribute. Keeping `class` a plain string lets a wrapper component merge the `class` it receives with its own.

## Runtime Output Contract

`jsx()` and `jsxs()` return a template result object that contains:

- `jsx()` is emitted when JSX produces one logical child value
- `jsxs()` is emitted when JSX produces multiple sibling child values

- static string segments
- dynamic values
- a stable marker used by the Radiant renderers to recognize the object shape

That distinction is not cosmetic. It preserves child-slot structure from the automatic JSX transform.

```tsx
const single = <div>{items.map(renderItem)}</div>;
const siblings = (
	<div>
		<span>A</span>
		<span>B</span>
	</div>
);
```

The first case compiles to `jsx(...)` because the `div` has one logical child expression. Radiant keeps that iterable child grouped as one binding.

The second case compiles to `jsxs(...)` because the `div` has multiple sibling children. Radiant expands those siblings into separate positional template slots.

Why keep both instead of one export:

- TypeScript's automatic JSX runtime emits both names, so removing one would break the compiler contract.
- Radiant uses the distinction to decide whether `children` should stay as one grouped value or be split into sibling slots.
- Guessing later inside one function would lose source-level intent and make the template `strings` and `values` shape less predictable.

That object is an internal contract between the JSX runtime and the Radiant renderers. It is not positioned as a generic third-party virtual DOM format.

## Security / Trust Model

`@ecopages/jsx` escapes ordinary text and attribute values by default. It is **not** an HTML sanitizer and does not filter URLs, CSS, or user-generated markup.

**Consumer responsibility:** sanitize or allowlist anything from users, APIs, CMS content, or wire formats **before** it reaches a trusted path (`unsafeHtml`, transported template `strings`, custom-element host HTML, `prop:*`, or `<script>` children). The package protects against accidental unescaped interpolation; it does not own application threat models.

### What the package does

| Path                                                       | Behavior                                                              |
| ---------------------------------------------------------- | --------------------------------------------------------------------- |
| Text children                                              | Escaped on SSR; mounted as text nodes on the client                   |
| Text children in `textarea`, `title` and raw-text elements | Written as the element's character data; comment anchors are not used |
| Ordinary attributes                                        | Escaped for HTML attribute context (including `"`)                    |
| Plain `{ nodeType, outerHTML }` objects                    | Treated as text (escaped / text node), not raw HTML                   |

### Trusted paths (author / framework data only)

These surfaces emit or parse raw HTML by design. Pass only content you already trust.

| Surface                                                                       | Contract                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compiled JSX / template `strings[]`                                           | Static author HTML; emitted raw                                                                                                                                                                                        |
| Transported `{ strings, values }`                                             | Only via `toTemplateResultLike(...)`; `strings` are trusted author HTML, dynamic `values` are still escaped                                                                                                            |
| `unsafeHtml(...)` / `createMarkupNodeLike(...)`                               | Branded markup; `outerHTML` emitted and parsed raw                                                                                                                                                                     |
| Live `Node` instances                                                         | `outerHTML` emitted raw (slotted content / host passthrough)                                                                                                                                                           |
| Custom-element `renderHostToString` / server render hooks                     | Host HTML is trusted; return branded markup via `createMarkupNodeLike(...)`                                                                                                                                            |
| Raw-text children (`script`, `style`, `xmp`, `iframe`, `noembed`, `noframes`) | Joined before SSR escaping; in HTML only the matching `</name` is rewritten, inside `svg` or `math` the text is entity-escaped; `script` content is otherwise trusted, and JSON data in it must escape `<` as `\u003c` |
| `prop:*` (including `prop:innerHTML`)                                         | Live property assignment; no sanitization                                                                                                                                                                              |
| `href` / `src` / `style`                                                      | Escaped as attribute text only — no URL-scheme or CSS sanitization                                                                                                                                                     |

### Trusted markup API

Use `unsafeHtml(...)` only when you already have final, trusted HTML:

```tsx
import { unsafeHtml } from '@ecopages/jsx';

const trustedSnippet = unsafeHtml('<strong>Trusted</strong>');
const view = <p>{trustedSnippet}</p>;
```

Notes:

- Opt-in escape hatch: not sanitized, not escaped again
- Do not pass untrusted input through this helper
- Trusted markup is opaque HTML for mount/SSR; it is not a hydratable JSX template boundary

For user-generated HTML, sanitize at the application boundary (or avoid `unsafeHtml` entirely) and keep using normal JSX children so values stay escaped.

## Exported Surface

Main exports:

- `Fragment`
- `Loading`
- `MapItems`
- `unsafeHtml`
- `jsx`
- `jsxs`
- `createRoot`
- `render`
- `hydrate`
- `hasHydrationMarkers`
- `createSubscribableJsxValue`
- `isKeyedJsxValue`
- `isSubscribableJsxValue`
- `CUSTOM_ELEMENT_CHILDREN_SYMBOL`
- `CUSTOM_ELEMENT_TAG_NAME`
- `getCustomElementTagName`

Key types:

- `JsxAsyncComponent`
- `JsxComponent`
- `JsxFragment`
- `JsxIntrinsicAttributes`
- `JsxNodeLike`
- `JsxPrimitive`
- `JsxPropsWithChildren`
- `JsxRenderable`
- `JsxRoot`
- `JSX_PROPS` (type-only; import with `import type`)
- `JsxPublicProps`
- `JsxRefCallback`
- `SubscribableJsxValue`
- `SubscribableJsxValueWithAccess`
- `TemplateResultLike`

The automatic development runtime also exports `jsxDEV` from `@ecopages/jsx/jsx-dev-runtime`. It passes static children (the ones the production transform hands to `jsxs`) to `jsxs`, so development and production builds give the same template shape, and it warns about `className` on a native element and installs the formatter that makes the renderer warn about a function in a child or attribute position. The `jsxDEV` from `@ecopages/jsx/jsx-runtime` and the package root does not warn.

Server-only exports from `@ecopages/jsx/server` include:

- `renderToString`
- `RenderToStringOptions`
- `renderToStringAsync`, `renderToStream` and `renderReveal`
- `AsyncView`, `AsyncRenderOptions`, `StreamOptions`, `StreamResult` and `StreamChunk`
- `withServerCustomElementRenderHook`
- `isServerRenderHydrationActive`

`RAW_TEXT_ELEMENT_NAMES` is exported for Radiant's server HTML parser from `@ecopages/jsx/server` and, without the rest of the server renderer, from `@ecopages/jsx/raw-text-element-names`.

## Constraints

- This package is intentionally smaller than React-like frameworks. There is no hook system or component-local scheduler here.
- `@ecopages/jsx` handles authoring and rendering primitives. `@ecopages/radiant` handles component lifecycle and host reactivity.
- Use `renderToString(...)` and `createRoot(...)` directly when you need lower-level control outside a Radiant host.

## Why Use It

Use `@ecopages/jsx` if you want to:

- author Radiant components with TSX instead of string templates
- compose plain function components inside custom-element views
- keep bindings explicit and native instead of hiding them behind a synthetic event layer
- share one JSX authoring model across DOM rendering and SSR
- opt into fine-grained child updates without adopting a hook runtime
