# @ecopages/jsx

## 0.18.1

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.18.1

## 0.18.0

### Patch Changes

- [#1024](https://github.com/ecopages/radiant/pull/1024) [`65a8d0a`](https://github.com/ecopages/radiant/commit/65a8d0abba906c06ba74717ff2caec9dac67e478) Thanks [@andeeplus](https://github.com/andeeplus)! - Make synchronous updates cheaper:

    - A re-render compares a text slot against the text it last wrote instead of reading it back from the DOM, skips the text-content pass for templates without one, and finds a cached template without allocating.
    - A computed that reads its dependencies in the same order as its last run records them without a map lookup, and a signal with one watcher notifies it directly.

- Updated dependencies [[`65a8d0a`](https://github.com/ecopages/radiant/commit/65a8d0abba906c06ba74717ff2caec9dac67e478)]:
    - @ecopages/signals@0.18.0

## 0.17.2

### Patch Changes

- [#1022](https://github.com/ecopages/radiant/pull/1022) [`2353bac`](https://github.com/ecopages/radiant/commit/2353bacc19578759c908536876369b64cd278ed1) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix runtime and hydration defects found by the strict package audit:

    - Transported text-content templates keep static text around child slots, and text-content slots are classified by one shared template scanner instead of an end-anchored opening-tag check.
    - `MapItems` keeps its rows with the place it is mounted instead of with the `each` signal, so two lists of one signal no longer share rows and row callbacks. A view that renders again still keeps its rows.
    - Hydration cleans markers once per element, maps blueprint paths past slot comments to the actual server nodes, aligns or falls back when static siblings and slot content differ, and preserves matching server nodes.
    - A component can return a thenable without `.catch`, and its `then` is called only when its value is awaited. Cross-realm promises are handled like native ones.
    - A synchronous source write during a mounted range update is queued and applied after the current apply instead of being overwritten. A range that writes a new value to its own source 100 times in a row throws instead of looping.
    - The client template shape cache is bounded like the SSR shape caches.

- [#1021](https://github.com/ecopages/radiant/pull/1021) [`4d7c65e`](https://github.com/ecopages/radiant/commit/4d7c65ee31340844b95b3d72cc0cf9fe402584d8) Thanks [@andeeplus](https://github.com/andeeplus)! - Speed up JSX hot update paths:

    - Text child subscriptions switch to a lean handler after the first apply, avoiding range checks and string conversion for every update.
    - Template updates fast-path same-shape template patches and text child updates without rebuilding child ranges.
    - JSX element creation skips class normalization and iterable wrapping when there is nothing to normalize, reads whether a tag is a custom or void element once per tag, and converts a list child in one pass.
    - Effects reuse their dependency tracking set and recorder between runs instead of allocating them on every run.

- Updated dependencies [[`4d7c65e`](https://github.com/ecopages/radiant/commit/4d7c65ee31340844b95b3d72cc0cf9fe402584d8)]:
    - @ecopages/signals@0.17.2

## 0.17.1

### Patch Changes

- Updated dependencies [[`d428490`](https://github.com/ecopages/radiant/commit/d428490b99ecb7db33780823a2c3b7091c7d6e0d)]:
    - @ecopages/signals@0.17.1

## 0.17.0

### Minor Changes

- [#999](https://github.com/ecopages/radiant/pull/999) [`cfa6a65`](https://github.com/ecopages/radiant/commit/cfa6a655d83cc1ca2dfea9b6633d3d02ce3f1a8f) Thanks [@andeeplus](https://github.com/andeeplus)! - A server render can give its elements the same ids each time.

    - `createRenderId()` from `@ecopages/radiant/helpers/create-render-id` gives a host an id for one of its parts: the same one each time in a server render, and a random one in the browser. Bind the part's `id` and every reference to it from one field, so hydration writes them all.
    - `createRenderId()` from `@ecopages/jsx/server` is the same for adapters, and returns `undefined` outside a render.
    - `withRenderIds()` from `@ecopages/jsx/server`, also for adapters, runs a render of their own with these ids.
    - `renderToString`, `renderToStringAsync` and the `renderOptions` of `renderComponent` and `renderController` take `idPrefix`, as `renderToStream` does. Give each render in one document its own, and the same one on each request. Without it, or with an empty one, the ids of a render start with a random token.
    - `idPrefix` has to start with a letter and hold only letters, digits, `-` and `_`. A render with another one throws a `TypeError`, also in `renderToStream`, which accepted any string before.

### Patch Changes

- [#1010](https://github.com/ecopages/radiant/pull/1010) [`8b5cfed`](https://github.com/ecopages/radiant/commit/8b5cfed6fbbb59502f8ac2a81f0dcb8d1c84ae5d) Thanks [@andeeplus](https://github.com/andeeplus)! - A custom element inside another element's view keeps its server nodes when the page hydrates, also with several children, an empty child, a list, or text next to an element. Before, only an element with a single child element was kept. Others were made anew, and the text, files and focus a reader had put in their fields were lost. Nodes the element added itself, such as a live region, stay too, unless they cannot be told from its children.

- [#1001](https://github.com/ecopages/radiant/pull/1001) [`6cd8966`](https://github.com/ecopages/radiant/commit/6cd8966a9ec3126bc351dede83f44e1f938a9105) Thanks [@andeeplus](https://github.com/andeeplus)! - `<Fragment key={id}>` type-checks in an app. TypeScript refused it before with "JSX element type 'Fragment' does not have any construct or call signatures".

- [#1001](https://github.com/ecopages/radiant/pull/1001) [`e7065cd`](https://github.com/ecopages/radiant/commit/e7065cdf4e5965bcd8084bc93014c84af8bcc60a) Thanks [@andeeplus](https://github.com/andeeplus)! - A changed `key` on a single child now gives a new element, as it does in a list: `<Chat key={person.id} />` starts anew for each person. Before, the element and its state stayed. Leave the key out, or keep it the same, to keep the element.

- [#1011](https://github.com/ecopages/radiant/pull/1011) [`b471c88`](https://github.com/ecopages/radiant/commit/b471c8880208301ec6889b58b7b69a771416b634) Thanks [@andeeplus](https://github.com/andeeplus)! - `hydrate()` now keeps the server markup of a view that has no attribute or event on a plain element, such as `<div><RuiComposer label="Message" /></div>`, and corrects what differs in place. The server writes no hydration marker for such a view, and before, its markup was rendered anew, so the text, files and focus a reader had put in its fields were lost. Markup without markers that has an attribute on a plain element did not come from the server for this view, such as `<div class="spinner">`, and is still replaced.

- [#1001](https://github.com/ecopages/radiant/pull/1001) [`5eca1c3`](https://github.com/ecopages/radiant/commit/5eca1c3d5ddc3cb3843d98334708319b6a29a6b6) Thanks [@andeeplus](https://github.com/andeeplus)! - A row of a keyed list keeps its element when its component passes all its props on through another component. Each render replaced it before, and it lost focus and state.
- Updated dependencies []:
    - @ecopages/signals@0.17.0

## 0.16.3

### Patch Changes

- [#964](https://github.com/ecopages/radiant/pull/964) [`5c81430`](https://github.com/ecopages/radiant/commit/5c814301fe0c5fd71d41d3692b1949fdd53d2ee6) Thanks [@andeeplus](https://github.com/andeeplus)! - Async content renders under a signal that has already aborted, and a render that fails no longer leaves its promises unhandled.

    - `renderToStream` and `renderToStringAsync` rejected every view when `signal` had aborted before the render. Content that needs no I/O now renders, at any depth. A `<Loading>` still waiting shows its error view, and pending content outside one still rejects.
    - When a render threw, such as `renderToString` for a view that holds a promise, the promises in the view had no rejection handler, so one that failed later ended a Node process. The same happened for a promise in the `fallback` or `error` view of a `<Loading>` that was not shown.

- Updated dependencies []:
    - @ecopages/signals@0.16.3

## 0.16.2

### Patch Changes

- [#937](https://github.com/ecopages/radiant/pull/937) [`1a67215`](https://github.com/ecopages/radiant/commit/1a67215e5a2605dbaf14a02f21cd5fd99d5b664b) Thanks [@andeeplus](https://github.com/andeeplus)! - Creating rows and updating signal text take about half the script time they did, or less.

    - A new row is cloned with its constant attributes and text in place, and only the values that differ are written.
    - A signal child that shows text and changes to other text writes the text node directly.
    - A list item that is one plain element no longer has an empty text node before and after it. Check code that counts `childNodes` or steps through `nextSibling` in a list.
    - A node other code inserted beside a plain list item stays when the item is removed.
    - Hydration no longer loses, repeats or reorders content after two or more adjacent texts, as in `Hello {name}, {signal}`, or after an empty child before a signal.
    - A signal whose value is another signal is followed after hydration.
    - A signal written in the batch or notification that also disconnects a Radiant host is shown when the host connects again.

- [#941](https://github.com/ecopages/radiant/pull/941) [`feabd47`](https://github.com/ecopages/radiant/commit/feabd476b1c27df4ea3eedd1e0116a40f20bc1de) Thanks [@andeeplus](https://github.com/andeeplus)! - Reactive values in list rows cost less.

    - A computed and a signal with one subscriber keep about 30% less memory, and subscribe and unsubscribe faster.
    - A signal used alone in `classes` binds as directly as one in `class`.
    - A signal in `class` that holds `true` or `false` adds no class, as a plain boolean does. It used to write `class="true"` or `class="false"`.

- [#942](https://github.com/ecopages/radiant/pull/942) [`9a351ba`](https://github.com/ecopages/radiant/commit/9a351ba901bd29973126d1ea4d2a614318028cb5) Thanks [@andeeplus](https://github.com/andeeplus)! - Hydration shows the client's content where the server rendered something else, as in `{condition && signal}` with another condition. Such content used to be lost, repeated or left behind.

    - Server nodes that match none of an element's children are removed, and a child without nodes is rendered. Every other node stays, so an input keeps its focus and text when a sibling comes or goes.
    - An element that is another element on the client is replaced, and its siblings stay.
    - A signal that holds text on the client shows it when the server rendered nothing or an element there.
    - Raw markup (`unsafeHtml`) and DOM nodes are rendered when the server had something else in their place.
    - An element that has no children on the client keeps the content it has in the page, since a script may have put it there.

    A computed that stops reading an external store while it subscribes no longer keeps a subscription to that store.

- Updated dependencies [[`feabd47`](https://github.com/ecopages/radiant/commit/feabd476b1c27df4ea3eedd1e0116a40f20bc1de), [`5ec31df`](https://github.com/ecopages/radiant/commit/5ec31dfb41c41027561aabdbc199032565d484ed), [`9a351ba`](https://github.com/ecopages/radiant/commit/9a351ba901bd29973126d1ea4d2a614318028cb5)]:
    - @ecopages/signals@0.16.2

## 0.16.1

### Patch Changes

- [#936](https://github.com/ecopages/radiant/pull/936) [`393c8b8`](https://github.com/ecopages/radiant/commit/393c8b81404ae6bf093cfffe6aa2d8dafc2f4eaf) Thanks [@andeeplus](https://github.com/andeeplus)! - Render a host once when its tag is defined before the HTML parser reaches it, and keep comments in its children on the server.

    - A `RadiantElement` whose tag was already defined, by a classic or `async` script, connected before the parser added its children. It rendered an empty view and left the server's view, or the children written in HTML, after it. It now waits until the parser has finished it. When nothing follows it in the page, that is when the document stops loading, and `updateComplete` stays pending until then.
    - Comments among the direct children of a host that overrides `render()` now reach the server output, so a framework that marks children with a comment finds it. A comment whose data would end it early is still left out.

- [#938](https://github.com/ecopages/radiant/pull/938) [`5ed4dc2`](https://github.com/ecopages/radiant/commit/5ed4dc2688fd3d97799111fb64ba624c96f9d6cd) Thanks [@andeeplus](https://github.com/andeeplus)! - Render async components on the server, and stream late content out of order.

    - `renderToStringAsync(view)` waits for every async component, and rejects on any error unless you pass `onError`. `renderToStream(view)` returns the page as `shell` and late content as `chunks`, and `renderReveal(id, { nonce })` gives the markup that puts a chunk in place.
    - `<Loading fallback error>` marks content that may arrive after the page.
    - A promise in `renderToString(...)`, an attribute or a text-only element such as `title` now throws an error that names the position. It was written as `[object Promise]` or dropped.

- Updated dependencies []:
    - @ecopages/signals@0.16.1

## 0.16.0

### Minor Changes

- [#933](https://github.com/ecopages/radiant/pull/933) [`6426e05`](https://github.com/ecopages/radiant/commit/6426e05683559031db6d4f3a4bbf0ce6e22dbaf6) Thanks [@andeeplus](https://github.com/andeeplus)! - Upgrade `@ecopages/jsx`, `@ecopages/radiant` and `@ecopages/radiant-ui` together.

    `on:*` now adds its listener to the element it is written on, for every event, instead of one delegated listener on the render root. A handler now runs when an ancestor stops the event, and on elements moved elsewhere in the page, such as portaled popups, where `on:click` and `on:input` used to be dropped.

    Check in your app:

    - Order: an `on:*` handler now runs before the bubble-phase `addEventListener` and `@onEvent` listeners on ancestors, including a component's own; a capture-phase listener on an ancestor still runs first and can stop it. Those bubble listeners see its `preventDefault()`, so calling it can now cancel a component's keyboard or label behaviour.
    - `event.stopPropagation()` in an `on:*` handler now keeps the event from those bubble listeners.
    - `event.currentTarget` is cleared once dispatch ends. Read it before an `await`.
    - `this` in a non-arrow handler is the element, not `undefined`.
    - An `on:click` or `on:input` on a component host also hears those events from the host's own parts, unless something stops them below the host.
    - A handler per list item is now a listener per item. For long lists, one handler on the container uses less memory.

    The `DelegatedEventName` type is removed. `on-native:*` works as before and now behaves the same as `on:*`.

### Patch Changes

- [#933](https://github.com/ecopages/radiant/pull/933) [`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e) Thanks [@andeeplus](https://github.com/andeeplus)! - - A new `on:*` function takes the old one's place among the element's listeners. It used to move behind listeners added after it, and a handler replaced during dispatch ran neither the old function nor the new one.
    - The nodes after a keyed list keep their own hydration markers. An element root was left with `data-radiant-jsx-bind-*` attributes, and a fragment root was rebuilt instead of hydrated.
- Updated dependencies [[`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e)]:
    - @ecopages/signals@0.16.0

## 0.15.4

### Patch Changes

- [#929](https://github.com/ecopages/radiant/pull/929) [`a2ff010`](https://github.com/ecopages/radiant/commit/a2ff010aaf884a4a4c450d1190cca14ab0d52348) Thanks [@andeeplus](https://github.com/andeeplus)! - Rendering an empty child again no longer clears nodes other code added to that element, so a parent re-render keeps a field's error message, the chips of a select, combobox or tag group, and the select and slider values. `rui-combobox` also updates the selected label in its input when the option is relabelled or arrives after the value was set.

    Chip remove buttons can be translated, also in server markup, with a `removeLabel` template such as `Retirer {label}`: on `RuiSelect`, `RuiCombobox`, `RuiEmbeddedTagGroup`, `RuiTag` and `rui-tag-group` (`remove-label`).

    `rui-field` seeds its control from the server's `data-default-value` again when no `defaultValue` is set, so server-printed values no longer come up empty.

    `rui-field` leaves `requiredText` unset unless you set it, and still says "Required", so an app can apply its own translation to the fields that set none.

- Updated dependencies []:
    - @ecopages/signals@0.15.4

## 0.15.3

### Patch Changes

- [#904](https://github.com/ecopages/radiant/pull/904) [`36c1e67`](https://github.com/ecopages/radiant/commit/36c1e67bee946cdf1c6a712d2d83419a1d9b3d3f) Thanks [@andeeplus](https://github.com/andeeplus)! - Render the `RuiTextarea` value as native textarea content so it is available before hydration. Preserve leading line breaks in server-rendered textarea content and keep pre-hydration edits when the authored value uses CRLF line endings.
- Updated dependencies []:
    - @ecopages/signals@0.15.3

## 0.15.2

### Patch Changes

- [#859](https://github.com/ecopages/radiant/pull/859) [`734c370`](https://github.com/ecopages/radiant/commit/734c370eeb56c2e3e624940946bf36d11cf2fdaf) Thanks [@andeeplus](https://github.com/andeeplus)! - A reactive child (a signal, a binding or `MapItems`) hydrates correctly when the client's value holds fewer or more nodes than the server rendered, as after a client-side navigation that kept a store. Before, hydration sized the child from the client's value, so a shorter list left the extra server rows in the page and could duplicate the rows after it. Now a child that is its element's only content owns the whole element, and in hydrate mode the server wraps a reactive child that sits beside other nodes in `<!--[-->` and `<!--]-->` comments, which hydration removes. A reactive child's snapshot takes binding marker indexes from a namespace of its own, so the markers after it no longer drift. A reactive child also reconnects its server nodes instead of rebuilding them, keeping focus and listeners, and one at the root of a fragment now hydrates instead of falling back to a client render.

    Hydration is faster: it plans each template shape once instead of once per row, and skips a second update pass over child ranges it already reconnected. An attribute binding now writes the attribute only when the element does not already hold that value, on hydration and on every update. In `bench:hydrate`, 500 list rows with dynamic text hydrate in 2.2 ms instead of 5.65 ms, and attribute-only rows in 1.0 ms instead of 2.1 ms.

- Updated dependencies []:
    - @ecopages/signals@0.15.2

## 0.15.1

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.15.1

## 0.15.0

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.15.0

## 0.14.0

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.14.0

## 0.13.0

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.13.0

## 0.12.0

### Patch Changes

- [#781](https://github.com/ecopages/radiant/pull/781) [`86c93e6`](https://github.com/ecopages/radiant/commit/86c93e6287d1dd103bdd22baf9e3d4dec3e14be5) Thanks [@andeeplus](https://github.com/andeeplus)! - Add the `@ecopages/jsx/raw-text-element-names` entry, which exports `RAW_TEXT_ELEMENT_NAMES` without the server renderer, and import it from Radiant's server HTML parser. The minimal DOM shim no longer loads the whole jsx server graph for one constant. `@ecopages/jsx/server` still exports it.
- Updated dependencies []:
    - @ecopages/signals@0.12.0

## 0.11.2

### Patch Changes

- [#771](https://github.com/ecopages/radiant/pull/771) [`e7eab07`](https://github.com/ecopages/radiant/commit/e7eab07b4aac4911ebf87776027a031a1f32336f) Thanks [@andeeplus](https://github.com/andeeplus)! - Publish one file per source module so bundlers can tree-shake Radiant, JSX and Signals, and ship the JSX renderer only to apps that use JSX.

    - The dists are built with Rolldown `preserveModules` and keep `@__PURE__` annotations. `@ecopages/jsx` now declares `sideEffects`. Importing one decorator from `@ecopages/radiant` costs about 3 kB, not about 84 kB.
    - Radiant no longer imports the JSX DOM renderer. `@ecopages/jsx` installs it when `@ecopages/jsx/jsx-runtime` loads and on the first `jsx()` call, and Radiant reads it through `getDomRenderer()`, so existing apps need no changes. An element without a JSX view no longer bundles the renderer: the js-framework-benchmark `radiant` app drops from 92 kB to 47 kB. Without the renderer, a view that returns a plain value or a DOM node still renders; any other non-JSX view needs `import '@ecopages/jsx/jsx-runtime'` once, and `render()` throws an error naming it otherwise.
    - `ContextEventsTypes` from `@ecopages/radiant/context` is a constant object instead of a TypeScript `enum`. Values and the `ContextEventsTypes` type are unchanged; a member used as a type, such as `ContextEventsTypes.PROVIDER`, becomes `typeof ContextEventsTypes.PROVIDER`.
    - `@onEvent({ ref })` builds its part selector once per listener instead of on every event.
    - The Storybook SSR style walk in `@ecopages/storybook-radiant-vite` stops at modules it has already visited. An import cycle, which per-module packages can contain, made it recurse until the stack overflowed.

- Updated dependencies [[`e7eab07`](https://github.com/ecopages/radiant/commit/e7eab07b4aac4911ebf87776027a031a1f32336f)]:
    - @ecopages/signals@0.11.2

## 0.11.1

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.11.1

## 0.11.0

### Minor Changes

- [#767](https://github.com/ecopages/radiant/pull/767) [`59f2b21`](https://github.com/ecopages/radiant/commit/59f2b21fe77e9404652635741559a0f10b3e8dad) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `fromExternalStore(store, select?)`, a read-only signal over a Zustand, Redux, or `useSyncExternalStore` store, and `@fromStore(store, select?)`, a host field that reads a slice of it. The host subscribes to the store only while it is connected, and server rendering paints `getServerSnapshot()` without subscribing. Writes stay on the store. A `@fromStore` field with an initializer warns in development, because the store replaces it. A host now holds any read-only member registered with `registerReactiveMember`, including the `this.$` bindings in its view, only while it is connected on the client.

    A signal or binding on a standard boolean attribute, such as `hidden={this.$.open}` or a store path, no longer re-runs the host's `render()`, or a computed that builds the element, when its value changes: creating the JSX tree no longer reads it. Each of its values now binds as a static value of the same type would, on the client, on the server and in hydration; before, its first value chose the binding for every later one. A host also releases the signals its view binds directly, such as a module-level signal, when it disconnects, and catches up when it reconnects, through `pauseSubscriptions` and `resumeSubscriptions`, hooks in `@ecopages/jsx` for a framework that owns a render target.

- [#756](https://github.com/ecopages/radiant/pull/756) [`8de8063`](https://github.com/ecopages/radiant/commit/8de806399291a8d4a85e3ce24157530fc703ccd4) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `ref` to every intrinsic element, custom elements included: a callback called with the node once it is in the page, including the server node adopted during hydration. A function it returns runs on removal; otherwise the callback is called once more with `null`. It never runs on the server and is never serialized. A string `ref` is now a type error and is no longer written out. This also fixes `ref={fn}` writing the function's source into the DOM and the server HTML, and assigning it as a property on custom elements.

- [#763](https://github.com/ecopages/radiant/pull/763) [`0af1fcc`](https://github.com/ecopages/radiant/commit/0af1fccd55ea9773a05e73b50dea11d1305395da) Thanks [@andeeplus](https://github.com/andeeplus)! - Run nested `ref` callbacks child before parent, as React 19 does, so a parent's callback sees every ref in its subtree attached; detaches still run parent before child. This changes the order: refs used to attach parent first. A `ref` callback or cleanup that throws is now reported as an uncaught error without stopping the other refs or the disposal of the same pass. A function child no longer makes hydration rebuild the range: it counts as no nodes there, as it already did when mounting. A callback that detaches its own part while it attaches is no longer called with `null` mid-attach, and the cleanup it returns still runs.

### Patch Changes

- [#746](https://github.com/ecopages/radiant/pull/746) [`c13d35b`](https://github.com/ecopages/radiant/commit/c13d35bd0e0d58060b680d59b59101e8052d29c4) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop writing a function in a child, `attr`, `bool`, `class`, `classes` or `style` position, a `style` object value, or a function that a signal or subscribable resolves to, out as its source code, in the DOM and in `renderToString` (plain and hydrate): the child renders nothing and the attribute or declaration is left off. The development runtime (`@ecopages/jsx/jsx-dev-runtime`) warns once per position, naming it. `prop:` bindings, event handlers and a custom element's properties keep a function as a value.
- Updated dependencies [[`59f2b21`](https://github.com/ecopages/radiant/commit/59f2b21fe77e9404652635741559a0f10b3e8dad), [`6e7265e`](https://github.com/ecopages/radiant/commit/6e7265edd7b260060cef5e948bd6dfd47778ee0b), [`9bce50d`](https://github.com/ecopages/radiant/commit/9bce50d1567b72b3846b147a2323e10843f5ec53)]:
    - @ecopages/signals@0.11.0

## 0.10.0

### Patch Changes

- [#734](https://github.com/ecopages/radiant/pull/734) [`a5aca39`](https://github.com/ecopages/radiant/commit/a5aca39abf138870d9642d7b1996d5c2fca643d1) Thanks [@andeeplus](https://github.com/andeeplus)! - Rerender boolean and `bool:` bindings without rewriting attributes that already match. The next render restores the authored value or absence after an external change.

- [#742](https://github.com/ecopages/radiant/pull/742) [`075da44`](https://github.com/ecopages/radiant/commit/075da444e9d2d903b2100f99cc294c27cc0e5d1b) Thanks [@andeeplus](https://github.com/andeeplus)! - Make `size:check` measure the client bundle with signals included, enforce the server budgets, and leave headroom in the JSX budgets for the ref track.

- [#737](https://github.com/ecopages/radiant/pull/737) [`175124f`](https://github.com/ecopages/radiant/commit/175124f3c59a0cb12caa0f35d9d4ae5b9588aa79) Thanks [@andeeplus](https://github.com/andeeplus)! - **@ecopages/radiant**

    - Bindings such as `this.$.data.position` update when a `createStore(...)` path changes, a missing key is added, or the host member is replaced.

    **@ecopages/jsx**

    - Object-valued bindings expose typed nested members such as `binding.profile.name`.

- Updated dependencies [[`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd), [`c8239ff`](https://github.com/ecopages/radiant/commit/c8239ff1b73b5fa740b8cdf6479c3af6259a71ab), [`1052bcc`](https://github.com/ecopages/radiant/commit/1052bcc9312db7490ee264f5ca303a4c6912044a)]:
    - @ecopages/signals@0.10.0

## 0.9.0

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.9.0

## 0.8.4

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.8.4

## 0.8.3

### Patch Changes

- [#662](https://github.com/ecopages/radiant/pull/662) [`16efb9e`](https://github.com/ecopages/radiant/commit/16efb9eb8242d870a13ca9fa1f48439e12de3eaf) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep an element when the set of attributes it binds changes. `<input {...attrs} />` used to be replaced whenever `attrs` gained or lost a key (or a value became `undefined`), because the template shape named every bound attribute: focus, caret and anything attached to the node were lost. The renderer now reuses an element with the same tag and child slots and sets, removes and rebinds its attributes, properties and listeners in place; a dropped `prop:` binding is assigned `undefined`. A different tag or a different number of children still replaces the element. Templates that bind the same attributes take the same path as before. As in React, same-tag elements swapped at the same position (such as a ternary) are now reused; give them distinct `key`s when they must be different nodes. Migration: add a distinct `key` to same-tag elements that you swap at one position and that must stay separate nodes.

    Things to check when upgrading:

    - On a custom element most names are property bindings by default, so a key a spread drops now sets `el.<key> = undefined` on the kept element, where the element used to be recreated with its `@prop` defaults.
    - Reuse also crosses component boundaries: two different function components that render the same root tag at the same position share the node, where React would remount. Give such elements distinct `key`s.
    - JSX-attached native listeners are registered through a wrapper per binding, so `el.removeEventListener(type, handler)` with your own function no longer removes a listener that JSX attached. Remove it by changing the JSX instead.

- Updated dependencies []:
    - @ecopages/signals@0.8.3

## 0.8.2

### Patch Changes

- [#643](https://github.com/ecopages/radiant/pull/643) [`8fc2e08`](https://github.com/ecopages/radiant/commit/8fc2e080115c52962502918b9c97809612acd51a) Thanks [@andeeplus](https://github.com/andeeplus)! - The JSX types accept a signal or subscribable in `classes`, matching what the runtime binds. `class` stays a plain string, so a wrapper component can merge the `class` it receives; put a reactive class in `classes`. The docs that showed `class={signal}` now show `classes={signal}`.
- Updated dependencies []:
    - @ecopages/signals@0.8.2

## 0.8.1

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.8.1

## 0.8.0

### Minor Changes

- [#632](https://github.com/ecopages/radiant/pull/632) [`6e98ef9`](https://github.com/ecopages/radiant/commit/6e98ef9ffd57ce38d5d92d15ddfb0bf6576ae49e) Thanks [@andeeplus](https://github.com/andeeplus)! - `<MapItems each={signal}>{(item) => row}</MapItems>` renders each item of a list signal once and reuses that row while the item stays in the list; rows without a `key` are keyed by their item. A keyed list skips a row whose value is the same object it rendered last, while a new object with equal values is still applied in full. A lone signal in `class` binds directly, its value normalized when written.
- [#620](https://github.com/ecopages/radiant/pull/620) [`a0e8a39`](https://github.com/ecopages/radiant/commit/a0e8a392b6c735b6c9aa2041d05d766bd77012b1) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** a render-owning host places its children with `this.slotted` instead of `<slot>`. `this.slotted` holds what the parent passed and is `null` when there is none; `this.slottedElements` lists the top-level elements it rendered to. Where the children come from:

    - a host created by a JSX view gets the view's children on every render;
    - a host written in HTML captures its child nodes once, at first render, and nodes appended later are not slotted;
    - a host inside another host's view receives them when that view hydrates.

    | Before                                                 | After                                                                                           |
    | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
    | `<slot />` in `render()`                               | `{this.slotted}`                                                                                |
    | `<slot>Fallback</slot>`                                | `{this.slotted ?? <p>Fallback</p>}`                                                             |
    | `<slot name="header" />` with `slot="header"` children | a `header` property (`<x-card header={<h2 />}>`, rendered with `{this.header}`), or composition |
    | `getSlotElements()`, `getSlotElement()`, `@querySlot`  | `this.slottedElements`                                                                          |
    | `createQuerySlot` from `@ecopages/radiant/helpers`     | `this.slottedElements`                                                                          |

    Also removed:

    - named projection from HTML (`slot="name"` children);
    - the `data-radiant-ssr="authored"` stamp;
    - the `slot="name"` and appended-nodes development warnings;
    - the `@ecopages/radiant/decorators/query-slot` and `@ecopages/radiant/helpers/create-query-slot` entries.

    In `@ecopages/jsx`, `<slot>` is now an ordinary element, and `SlotJsxValue` and `isSlotJsxValue` are no longer exported.

    A server-rendered host outside every host's view now always takes the page JSX's children when the page hydrates over it, with live bindings. It no longer keeps the server's children. The Radiant client bundle shrinks by about 3 KB raw.

### Patch Changes

- `class` and `attr:class` write a list or class map as class tokens, and leave the attribute off for an empty value, as a static `class` always did: a signal or `attr:class` holding `''` used to write `class=""`, and one holding a list wrote it comma-separated.
- `forEachNormalizedAttribute` skips `children` as it skips `key`, so callers can pass JSX props as they are.
- [#628](https://github.com/ecopages/radiant/pull/628) [`fd81dd1`](https://github.com/ecopages/radiant/commit/fd81dd1eb44f6331b81ad818dbf21b9a8c17a02f) Thanks [@andeeplus](https://github.com/andeeplus)! - A signal or subscribable in `class` or `classes` binds the class attribute live, its value normalized like a static class value (a string, a list or a class map). It was read as a class map, so `class={signal}` rendered the signal's own field names as classes.
- [#626](https://github.com/ecopages/radiant/pull/626) [`a5d40e7`](https://github.com/ecopages/radiant/commit/a5d40e7623ac6abc1d5382854d30d1974522fd8c) Thanks [@andeeplus](https://github.com/andeeplus)! - Mounting nested JSX is faster: a template and the element templates nested in its child slots are built once per combination of shapes and then cloned whole, instead of being cloned and inserted one element at a time. Clearing or replacing every row of a keyed list empties it in one operation, and the factory no longer copies each element's props.
- [#610](https://github.com/ecopages/radiant/pull/610) [`beb4cff`](https://github.com/ecopages/radiant/commit/beb4cffe986a86d603cf5e30c9a60b90207ecb37) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix quadratic list rendering. Clearing a child range used a DOM `Range` per call, and browsers update every live `Range` on each DOM mutation until it is garbage collected, so rendering 1,000 keyed rows took about 0.9 s and 4,000 rows about 43 s in Chromium, and later renders slowed further. The nodes are now removed directly: 1,000 rows render in about 25 ms and the time grows linearly.

- [#610](https://github.com/ecopages/radiant/pull/610) [`a3d2852`](https://github.com/ecopages/radiant/commit/a3d2852c20edc377f5ead4900563b96bf3048703) Thanks [@andeeplus](https://github.com/andeeplus)! - Mount templates faster on the client: each compiled template keeps a copy with its child markers already in place, so a new instance no longer replaces two comment markers per dynamic child or removes each attribute marker. Hydration is unchanged.

- [#610](https://github.com/ecopages/radiant/pull/610) [`99e6652`](https://github.com/ecopages/radiant/commit/99e665216d6ce7cbb9d8a55e79e7f546be069633) Thanks [@andeeplus](https://github.com/andeeplus)! - Render faster by finding a JSX element's compiled template without building a string key on every render. Updating a 1,000-row table drops from about 15 ms to about 5 ms in Chromium, and creating 10,000 rows from about 550 ms to about 270 ms.

- [#619](https://github.com/ecopages/radiant/pull/619) [`a0cefb5`](https://github.com/ecopages/radiant/commit/a0cefb5a49984adb93e8f3671717282f36e394d3) Thanks [@andeeplus](https://github.com/andeeplus)! - Render half as many DOM nodes for typical markup. Inside a native element whose children are all JSX expressions, adjacent expressions now share one empty marker node and the first and last need none, so `<td>{id}</td>` adds no marker and a four-cell row adds three instead of eight. A row of the js-framework-benchmark table drops from 30 DOM nodes to 15. Custom elements, top-level fragments and hydrated markup keep their markers.

- [#610](https://github.com/ecopages/radiant/pull/610) [`bacef68`](https://github.com/ecopages/radiant/commit/bacef687e72f5e8d9f0fddcb9f48ed152ae6bcd6) Thanks [@andeeplus](https://github.com/andeeplus)! - Creating JSX inside a `computed` no longer subscribes it to the signals passed as attributes. jsx read every attribute value to decide whether it was a boolean; it now reads only standard boolean attributes. A computed row list that binds each row's class to a signal no longer re-runs when one row is selected.

- [#610](https://github.com/ecopages/radiant/pull/610) [`0de8fde`](https://github.com/ecopages/radiant/commit/0de8fde6aba2ecf232feab1bd34c7713515cb2d0) Thanks [@andeeplus](https://github.com/andeeplus)! - Create a new keyed list row where it belongs instead of creating it at the end of the list and moving it, so creating or appending rows moves no nodes.

- [#610](https://github.com/ecopages/radiant/pull/610) [`c3f551e`](https://github.com/ecopages/radiant/commit/c3f551e43e5ed8d1014586436ad9373d18f2963e) Thanks [@andeeplus](https://github.com/andeeplus)! - Swapping two rows of a keyed list now moves only those two rows. The renderer used to move every row between the two swapped rows to keep the order, so a swap in a 1,000-row list made about 6,000 DOM mutations and took 121 ms in the js-framework-benchmark, against 13.5 ms for vanilla JS. It now keeps the longest run of rows already in order and moves only the rest.

- [#610](https://github.com/ecopages/radiant/pull/610) [`d1b6571`](https://github.com/ecopages/radiant/commit/d1b6571a9b03e4660ba6c30a9568b201e5f59e5b) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix `prop:` bindings on a custom element that holds a signal child. Mounting each signal child re-applied every `prop:` binding queued so far, before the elements were in the page: on a custom element that was not upgraded yet, the write hid the class setter, so the setter never ran. It also made a list whose rows each hold a signal child quadratic (about 1.2 s of 1.4 s for 10,000 rows). Each binding is now applied once, after the DOM is in place.

- [#619](https://github.com/ecopages/radiant/pull/619) [`eb9595a`](https://github.com/ecopages/radiant/commit/eb9595af17114678ec744360cfcd22ac0b647b73) Thanks [@andeeplus](https://github.com/andeeplus)! - Insert a single node directly instead of through a `DocumentFragment`. Most template instances have one root node, so creating 1,000 rows gets about 20% faster.
- Updated dependencies []:
    - @ecopages/signals@0.8.0

## 0.7.0

### Minor Changes

- [#598](https://github.com/ecopages/radiant/pull/598) [`786847b`](https://github.com/ecopages/radiant/commit/786847bf357488d556ae55246d065d3e6bbebc71) Thanks [@andeeplus](https://github.com/andeeplus)! - A boolean on a standard HTML boolean attribute such as `hidden` or `disabled` now binds by presence on every path, on the client and in SSR. Before, a binding whose first value was not a boolean, such as a signal that starts as `undefined`, wrote `hidden="false"` when the value turned `false`, which browsers read as present, so the element stayed hidden; `attr:hidden={false}` did the same. `true` now writes the attribute empty and `false` removes it; a string such as `hidden="until-found"` is written as given, also after the binding held a boolean.

    Add the `bool:` prefix to bind any attribute by presence, such as a custom element's boolean attribute: `<x-panel bool:expanded={isOpen} />` writes `expanded` for `true` and removes it for `false`, `null`, `undefined` or `''`; a non-empty string is written as given.

- [#597](https://github.com/ecopages/radiant/pull/597) [`cabe09e`](https://github.com/ecopages/radiant/commit/cabe09ed8aa153864d40b2f04ac21dfafbfb9428) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** `className` on a native element is a type error and is no longer rendered. It used to render as a `className` attribute, which browsers ignore, so the element had no class. To migrate, rename `className` to `class`.

    `jsxDEV` from `@ecopages/jsx/jsx-dev-runtime` warns once per tag when a native element gets `className`. A custom element still receives `className` as a property.

### Patch Changes

- [#587](https://github.com/ecopages/radiant/pull/587) [`c05f033`](https://github.com/ecopages/radiant/commit/c05f0330e0ac37d6a48efb06875d68f6f55d1c85) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix: server rendering no longer drops an attribute whose value is `false`. `aria-expanded={false}`, `data-open={false}` and `attr:wrap={false}` now serialize as `="false"` in `renderToString` and in the light DOM of a server-rendered custom element, as the client already writes them, so the server markup and the hydrated DOM agree. HTML boolean attributes such as `hidden` and `disabled` keep presence and absence, and `null` and `undefined` still remove an attribute.
- Updated dependencies [[`28baef3`](https://github.com/ecopages/radiant/commit/28baef3940b6a6a5d4993d3909f787c2d3ef07f0)]:
    - @ecopages/signals@0.7.0

## 0.6.0

### Minor Changes

- [#464](https://github.com/ecopages/radiant/pull/464) [`ab9404f`](https://github.com/ecopages/radiant/commit/ab9404ff953a66222c6aa7a472ebf6b9adde7228) Thanks [@andeeplus](https://github.com/andeeplus)! - Use a registered custom-element class directly as a JSX element type (`<UserCard name="Ada" />`). Declare its public props with `declare readonly [JSX_PROPS]?: Props` (`import type { JSX_PROPS } from '@ecopages/jsx'`); a tag listed in `HTMLElementTagNameMap` gets the same props. JSX finds the tag from `@customElement(...)` metadata or `customElements.getName()`, on the server too. Rendering an unregistered class, or one that extends a built-in element other than `HTMLElement`, throws a `TypeError` naming the class. `CUSTOM_ELEMENT_TAG_NAME` and `getCustomElementTagName()` are exported from `@ecopages/jsx`. Existing `JsxCustomIntrinsicElements` augmentations keep working. `getCustomElementTagName()` resolves a class's own `@customElement(...)` tag, else its `customElements` registration (on the server too), so a subclass defined with `customElements.define()` renders, and server-renders, under its own tag instead of its parent's.

- [#483](https://github.com/ecopages/radiant/pull/483) [`76b8c27`](https://github.com/ecopages/radiant/commit/76b8c27e8e73db1b69ed1ba056c10b41232d43b1) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** `prop:*` bindings type-check only for writable instance properties. Readonly fields and getters without a setter are rejected, since assigning them throws or replaces state the element owns. To migrate, remove the binding or expose a writable property or setter.

### Patch Changes

- [#503](https://github.com/ecopages/radiant/pull/503) [`817a98d`](https://github.com/ecopages/radiant/commit/817a98dd64b93d9fe08c2604b68d76949e61c669) Thanks [@andeeplus](https://github.com/andeeplus)! - Security fix: a custom element placed inside `svg` or `math` no longer lets text in a `style`, `xmp`, `noframes`, `iframe` or other raw-text tag under it create elements in SSR output. Its light DOM and view used to serialize as HTML, so that text was emitted raw, while the browser parses it as foreign content. They now serialize in the namespace the element sits in: the text is entity-escaped, and the browser decodes it back to the same characters. This covers a host's Authored Children, its own `render()`, a Children Value from a parent view, slotted children and nested hosts. Under an SVG `foreignObject`, `desc` or `title`, and anywhere in HTML, CSS such as `@media (width < 600px)` is still emitted unchanged. Plain JSX such as `<svg><desc><style>` now keeps that CSS raw too, as browsers read it. Custom-element render hooks get the namespace as `context.foreignContent`, and `renderToString` and `renderServerLightDom` accept it, so an integration that serializes a host itself can do the same.

- [#473](https://github.com/ecopages/radiant/pull/473) [`a2789eb`](https://github.com/ecopages/radiant/commit/a2789ebb21f5c077fbb393a0fddae89d22d38477) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** Each hydrate-mode `renderToString(...)` without explicit binding state starts its marker indexes at 0, even inside `withActiveSsrScopeValue(...)`. Integrations that render sibling roots of one hydration root must wrap them in `withServerHydrationBindingState(createServerHydrationBindingState(), () => ...)` so the client sees one continuous marker stream.

- [#475](https://github.com/ecopages/radiant/pull/475) [`a7409b7`](https://github.com/ecopages/radiant/commit/a7409b7b8573d28c656230b5870dee7c6aed0dd3) Thanks [@andeeplus](https://github.com/andeeplus)! - `<script>` children are now text-content parts on the client like other raw-text children, so a signal child stays live. String SSR joins each element's children before escaping. In HTML it rewrites only the element's matching closing-tag sequence, so CSS such as `@media (width < 600px)` stays byte-identical; inside `svg` or `math`, where these tags are ordinary elements, it entity-escapes the text. `RAW_TEXT_ELEMENT_NAMES` is exported from `@ecopages/jsx/server`, which Radiant uses for its server HTML parser.

    A `foreignObject` inside `<math>` keeps its MathML parsing, so raw-text tags under it are entity-escaped; only an SVG `foreignObject` switches back to HTML.

- [#465](https://github.com/ecopages/radiant/pull/465) [`828dd15`](https://github.com/ecopages/radiant/commit/828dd15882a04e81b98e152a4d5dbd78716f5393) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep later siblings' listeners and property bindings aligned when a nested unregistered custom element has bound props or events.
- Updated dependencies []:
    - @ecopages/signals@0.6.0

## 0.5.1

### Patch Changes

- [#401](https://github.com/ecopages/radiant/pull/401) [`cf99195`](https://github.com/ecopages/radiant/commit/cf99195398fcea80d4fe305f5478635d56fb15a7) Thanks [@andeeplus](https://github.com/andeeplus)! - A render-owning `RadiantElement` now receives the JSX children a view passes it as a value, when a view creates it on the client and when a host's view renders it in hydrate-mode SSR, and only its own renderer touches the nodes they render to. `<slot />` in its `render()` shows the parent view's edits wherever they happen: added, removed and reordered children, binding updates, and edits made while the host hid its `<slot />`, which used to be lost with range-drift warnings. In hydrate-mode SSR, a host inside another host's view now renders those children itself, in its hydration marker namespace, and no longer ships a slot-projection payload for them. Plain-mode SSR, where the parent may never render on the client, still renders them as children authored as HTML, with the payload.

    **Breaking: named regions in JSX are properties.** A JSX child marked `slot="name"` no longer goes to `<slot name="name">` in a host fed by a view: it stays in the default slot, and development builds warn. To migrate, pass the region as a property and render it where the named slot was:

    ```tsx
    // Before
    <x-card>
    	<h2 slot="header">Title</h2>
    	<p>Body</p>
    </x-card>
    // x-card render(): <header><slot name="header" /></header><main><slot /></main>

    // After
    <x-card header={<h2>Title</h2>}>
    	<p>Body</p>
    </x-card>
    // x-card: @state header: JsxRenderable = null;
    // x-card render(): <header>{this.header}</header><main><slot /></main>
    ```

    An unprefixed name binds as a property on a custom element; use `prop:name` only for a name that binds as an attribute by default, such as `title` or `id`. `<slot name>` still assigns children authored as HTML: markup, DOM-created children, and children rendered on the server outside any host's view or in plain mode.

    **Breaking: a host the server rendered outside every host's view keeps the children it rendered when some fill a named slot.** In hydrate mode the server stamps such a host `data-radiant-ssr="authored"` and ships its children as HTML with a slot-projection payload. A host whose children only fill its default slot is not affected: it takes the page JSX's children as a value, with live bindings. On the client it keeps them, with their named slots, and ignores the children of page-level JSX that hydrates over it: a later render of the page JSX no longer changes them, and event bindings in them do not attach. It used to be rebuilt with the page's children. To keep page-level content changing or interactive after hydration, render it inside a host's view, or pass it to the host through a property.

    Also changed:

    - Nodes appended with DOM APIs to a host fed by a view are no longer projected; they stay where they were put, and development builds warn. Change the children in the parent view instead. Hosts whose children were authored as HTML still project appended nodes.
    - `getSlotElements()`, `getSlotElement()` and `@querySlot` return the top-level elements a host's children rendered to, and nothing for a named slot, on a host fed by a view.
    - A tag defined after a view rendered it keeps taking those children as HTML, and development builds warn. Define custom elements before rendering the views that use them.
    - `@ecopages/jsx` exports `CUSTOM_ELEMENT_CHILDREN_SYMBOL`: a custom element class whose static member under it is `true` receives its JSX children as one value assigned to the element's member under the same key, instead of DOM children.

- [#430](https://github.com/ecopages/radiant/pull/430) [`6c0c391`](https://github.com/ecopages/radiant/commit/6c0c391f9304fda1156f3241c4d3fdbff68d6c50) Thanks [@andeeplus](https://github.com/andeeplus)! - Preserve matching nested custom-element hosts during hydration so their lifecycle callbacks do not run again when a parent attaches or rerenders.

- [#409](https://github.com/ecopages/radiant/pull/409) [`a212331`](https://github.com/ecopages/radiant/commit/a2123318f90aa39d759de50047ba816bb3653532) Thanks [@andeeplus](https://github.com/andeeplus)! - A render-owning `RadiantElement` inside another host's view now keeps its server-rendered node when the parent hydrates, instead of being replaced by a new client instance. Its view, the children the parent passed it (as JSX children or through a property), focus, selection and typed input survive, the parent no longer builds a second instance of it, and `isServerRendered` reports `true`.

    - In hydrate-mode SSR, a nested host that receives JSX children is stamped `data-radiant-ssr="children"`. With the hydrator installed it stays inert until the parent's view hands it its children (no event bindings; the first `@bindTo` flush, `onConnected()` and `updated()` wait, and so do render requests; a write to a `@bindTo` field still reaches its target), then hydrates, whichever of the two tags is defined first. A nested host whose parent never renders on the client stays inert server markup.
    - A server-rendered host now hydrates even when its own view has no hydration marker, for example a view whose only bindings are on the hosts it renders.
    - `hydrate()` from `@ecopages/jsx` keeps the server node of a custom element that takes its children as a value (`CUSTOM_ELEMENT_CHILDREN_SYMBOL`) and binds only that element's own attributes, properties, events and children. It counts hydration markers inside nested custom elements when deciding whether the target holds server output, and inserts empty text nodes of a child list, which the server markup has no node for.
    - Other custom elements, a tag defined only after the parent hydrated, and server markup that does not match the view are still rendered again by the parent.

- [#399](https://github.com/ecopages/radiant/pull/399) [`eb9bbde`](https://github.com/ecopages/radiant/commit/eb9bbde483950e544fdc490c4cf0a660a9cd5a28) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep nodes when a child list empties or a conditional child toggles. A child expression now keeps its place in the template whatever value it holds, so the template shape follows the authored markup: `<section>{items.map(…)}</section>` keeps the `<section>` (or custom element host) when `items` becomes empty, and `<>{a}{cond ? b : null}</>` keeps `a` when `cond` flips. Rebuilt nodes used to lose focus, typed input, scroll position and custom element state. SSR markup is unchanged.

    The values `jsx()` and `jsxs()` produce change shape accordingly. A fragment with several children resolves to one entry per child, with `null` for an empty one, and a non-empty list stays a list even with one entry, where it used to collapse to its only item. Lists are no longer flattened: an empty item stays a `null` entry and a nested list stays one nested entry, even when all its items are keyed. When every filled item is itself keyed, the list drops its holes and reconciles by key. Hydrating a fragment root that holds a nested list now reconnects the server DOM instead of falling back to a client render.

- [#440](https://github.com/ecopages/radiant/pull/440) [`9ee89f9`](https://github.com/ecopages/radiant/commit/9ee89f964fdffc0f7ae3e9a727a02cff3a306115) Thanks [@andeeplus](https://github.com/andeeplus)! - Keyed children keep their nodes when an unkeyed sibling appears or disappears, including a keyed group such as `rows.map(...)` beside a conditional item, in a list or a fragment, under `jsx`, `jsxs` and `jsxDEV` alike. A mapped list now keeps its own range inside its parent instead of being merged into it. `jsxDEV` now passes static children to `jsxs`, so development builds slot children as production builds do. In a list that mixes keyed and unkeyed children, a duplicate key renders once, at its first position, as it does in a keyed list.

    **Breaking:** keys now match within one list only. A nested list whose items are all keyed is no longer merged into its parent list, so an item that moves from one mapped group to another, or a group with another group inserted before it, is rebuilt. To keep their nodes, key the groups too: `groups.map((group) => <Fragment key={group.id}>{group.items.map(renderItem)}</Fragment>)`.

- [#418](https://github.com/ecopages/radiant/pull/418) [`4f73e51`](https://github.com/ecopages/radiant/commit/4f73e51003ad801448614461528930e2e2b5036d) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep nested custom elements connected when their parent rerenders, including when that rerender follows hydration.

- [#436](https://github.com/ecopages/radiant/pull/436) [`7a8d32b`](https://github.com/ecopages/radiant/commit/7a8d32b97e9fb883be3b05c13814d2a45b81d91f) Thanks [@andeeplus](https://github.com/andeeplus)! - Reconnect a markerless page root when a nested element that owns its content through its own client root, such as a custom-element host, has already hydrated or rendered itself, even if it updated since, preserving that element's node, its state and its named-slot content.

- [#415](https://github.com/ecopages/radiant/pull/415) [`f1bbbf6`](https://github.com/ecopages/radiant/commit/f1bbbf6b8edd833e2b934779857338c5013c83d1) Thanks [@andeeplus](https://github.com/andeeplus)! - Resolve reactive values before assigning them to SSR-capable custom-element instances, so their renderer can reflect current attribute and property state in plain and hydrate output instead of seeing reactive wrapper objects.

- [#424](https://github.com/ecopages/radiant/pull/424) [`a806505`](https://github.com/ecopages/radiant/commit/a806505a57bd6f0b36b9eafbb16a61c985f487d0) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking (types only): the `rui-meter`, `rui-toc`, `rui-toast`, `rui-toaster`, `rui-date-input` and `rui-calendar` tags reject children.** These tags are rendered by their views and never read children, so a body child is now a type error. To migrate, remove the children, or pass the content through the view's props.

    Also changed: a hydrated element's properties are written once instead of twice, the separator view rejects children like the other views, and the docs and the published typings describe named regions as properties.

- Updated dependencies []:
    - @ecopages/signals@0.5.1

## 0.5.0

### Patch Changes

- Updated dependencies []:
    - @ecopages/signals@0.5.0

## 0.4.0

### Minor Changes

- [#320](https://github.com/ecopages/radiant/pull/320) [`dad8379`](https://github.com/ecopages/radiant/commit/dad8379fae51087328da8946e6a0c53bdb55f724) Thanks [@andeeplus](https://github.com/andeeplus)! - Server-rendered Radiant hosts now receive their JSX children as light-DOM nodes rather than an HTML string that the minimal DOM parses back. Text and attribute values are never escaped and re-parsed, and `<style>` children keep their CSS (the string path escaped `>` and `&` inside it).

    New in jsx:

    - **`renderServerLightDom(value, ownerDocument)`** is exported from `@ecopages/jsx/server`.
    - **Text-only element helpers** for `script`, `style`, `textarea` and `title` now live in a DOM-free module that the server and the client share.

### Patch Changes

- [#321](https://github.com/ecopages/radiant/pull/321) [`c9cc095`](https://github.com/ecopages/radiant/commit/c9cc095366e09d0251684a290d049f68f4c75369) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix hydration of reactive bindings inside a custom element's JSX children when the render root is a fragment. A custom-element child of a fragment root was hydrated like an ordinary element, so the bindings in its children kept their server values. It is now reconciled the same way as under a non-fragment root.

- [#320](https://github.com/ecopages/radiant/pull/320) [`4bf5a10`](https://github.com/ecopages/radiant/commit/4bf5a10a96e2c72ffb21714b5442516eb86baf7d) Thanks [@andeeplus](https://github.com/andeeplus)! - Context consumers passed as JSX children of a provider host now resolve that provider during SSR, where they used to render their fallback.

    - **jsx:** `withServerCustomElementRenderHook` takes an `ownsChildren` option. With it, the hook context's `applyChildren()` lets the framework choose when the children serialize; `context.children` holds the raw JSX.
    - **Radiant:** the bridge uses this to apply a host's children inside its context providers.

    Hooks registered without the option behave as before.

- [#320](https://github.com/ecopages/radiant/pull/320) [`6ff24ce`](https://github.com/ecopages/radiant/commit/6ff24cee309429cf2332d8be6e95c9a73ea194d1) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix hydrate-mode SSR of JSX children passed to a nested custom element. The children no longer take hydration marker indexes from the enclosing render, which shifted every later sibling marker so hydration left stale markers or fell back to a full client render, and made Radiant hosts on a full DOM drop their slotted content.
- Updated dependencies []:
    - @ecopages/signals@0.4.0

## 0.3.0

First stable. Server rendering is Node-only (`AsyncLocalStorage` on `@ecopages/jsx/server`), and host contracts type native plus custom-element JSX without shipping the server entry to the client.

### Breaking Changes

- JSX host contracts expose typed direct `aria-*` and `data-*` channels in addition to structured `aria` / `data` utilities. Direct values take precedence independent of source order. `JsxElementProps<ElementType>` is the native helper contract, including typed `prop:*` bindings. HTML tag names win when HTML and SVG share a name (`a`, `title`). The partial `JsxHtmlProps` and `JsxHtmlPropsWithChildren` aliases are gone; views must declare a native or custom-element host contract.
- `@ecopages/jsx/server` is Node-only. `withForcedServerCustomElementRendering` is gone; custom-element SSR is handled by the server-render pipeline.
- `@ecopages/signals` is a peer dependency. `mapSubscribable` builds signal-backed derivations with `computed` when the source is a `SignalLike`.

### Minor Changes

- [#165](https://github.com/ecopages/radiant/pull/165) [`9d74aac`](https://github.com/ecopages/radiant/commit/9d74aacc9b9325840a6548ae7c2d7b36e605ae78) Thanks [@andeeplus](https://github.com/andeeplus)! - Type direct `aria-*` and `data-*` host channels on custom elements, and keep ARIA attribute tokens from widening to plain `string` in host prop types.

### Patch Changes

- [#257](https://github.com/ecopages/radiant/pull/257) [`df92a7b`](https://github.com/ecopages/radiant/commit/df92a7b32b5b98bf5cd9a1205fe408b367fe639f) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep registered custom-element JSX props (`label`, `tabs`, …) instead of dropping them on the unknown-tag fallback.

- [#250](https://github.com/ecopages/radiant/pull/250) [`9d04586`](https://github.com/ecopages/radiant/commit/9d04586eff13d60b045162eef24301ecd2bf0016) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix hydration of adjacent dynamic text children collapsed into one SSR text node.

    The SSR serializer emits each child value without separators, so `Step {n} of {m}` serializes to `Step 1 of 2` as a single text node. Hydration planning assumed one node per text child, so every child part in the run claimed the whole merged node and scrambled each other's content on the first update (`Step 12 of`). Hydration now splits the merged text node once per child when its text equals the concatenation of the run's serialized values, so each range owns its slice and updates patch in place.

    Preserve empty reactive child positions between adjacent text bindings without duplicating trailing text during hydration.

- [#238](https://github.com/ecopages/radiant/pull/238) [`9a3cf16`](https://github.com/ecopages/radiant/commit/9a3cf16e49f2d20c4441f74c71549545d0fa9277) Thanks [@andeeplus](https://github.com/andeeplus)! - Hydrate template and iterable roots in place, including when the root is a reactive wrapper around the current snapshot. Other shapes fall back to a client render instead of a marker-only scan that attached no live parts.

- [#236](https://github.com/ecopages/radiant/pull/236) [`a864e06`](https://github.com/ecopages/radiant/commit/a864e06b2fb66a2afa645ed09f524d2521bf6ac8) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep fragment hydration subscriptions owned through unmount, preserve keyed fragment identity when every child has a key, render `textarea`/`title`/`style`/`script` children as character data without clobbering unchanged textarea edits, and snapshot one-shot generator children by iterator identity so mount, hydrate, and later renders can read them without a second consume.

- [#147](https://github.com/ecopages/radiant/pull/147) [`263295c`](https://github.com/ecopages/radiant/commit/263295c44755e8516a49b5b913922b10355f307f) Thanks [@andeeplus](https://github.com/andeeplus)! - Serialize nested custom-element light DOM with the active SSR renderer so registered custom elements inside another server-rendered custom element keep the active renderer and hydration state.

- [#74](https://github.com/ecopages/radiant/pull/74) [`beffbbd`](https://github.com/ecopages/radiant/commit/beffbbdf72b6d8353b687e8015089b6d643b867f) Thanks [@andeeplus](https://github.com/andeeplus)! - Serialize reactive `style` object snapshots when applying attributes and during SSR, so callers can bind object styles through signals and subscribables without manual CSS strings.

- [#65](https://github.com/ecopages/radiant/pull/65) [`ba60c0a`](https://github.com/ecopages/radiant/commit/ba60c0a4336d47ede31d6540c4fb15fcc284733a) Thanks [@andeeplus](https://github.com/andeeplus)! - Store active SSR render scope in `AsyncLocalStorage`. `getActiveSsrScopeValue` / `withActiveSsrScopeValue` hold framework-scoped SSR state on the active render.

- Updated dependencies:
    - `@ecopages/signals@0.3.0`
