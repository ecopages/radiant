# @ecopages/radiant

## 0.18.1

### Patch Changes

- [#1029](https://github.com/ecopages/radiant/pull/1029) [`d27cb77`](https://github.com/ecopages/radiant/commit/d27cb776c0df6bd9122f9f987d1143f7b21c830c) Thanks [@andeeplus](https://github.com/andeeplus)! - A mapped `this.$` binding, such as `this.$.value.map(format)`, projects once per change however many places render it, instead of once per place. A binding rendered by 1000 elements updates about 20x faster.
- Updated dependencies []:
    - @ecopages/jsx@0.18.1
    - @ecopages/signals@0.18.1

## 0.18.0

### Minor Changes

- [#1026](https://github.com/ecopages/radiant/pull/1026) [`e15e212`](https://github.com/ecopages/radiant/commit/e15e21203cbd28a9036f78a7589a2fb4839ecd4f) Thanks [@andeeplus](https://github.com/andeeplus)! - `this.$` bindings now deliver in the host's update cycle: a change writes the DOM in the microtask after it, with the latest value, before `@onUpdated` callbacks, the render and `updated()`, instead of on every write. A burst of writes costs one DOM write, so many synchronous updates in a row are about 8x faster.

    Code that reads the DOM right after a write must wait for it: `await host.updateComplete`. Subscribers of a binding (`this.$.count.subscribe(...)`) are notified in the cycle too. `get()` stays current, and `@bindTo` and `registerUpdateCallback` stay synchronous.

    Code that writes a node a binding owns, such as replacing its text or `aria-valuetext`, is now overwritten by the binding in that cycle: pass the value through the binding or the component's option (such as a slider's `formatValue`) instead.

### Patch Changes

- Updated dependencies [[`65a8d0a`](https://github.com/ecopages/radiant/commit/65a8d0abba906c06ba74717ff2caec9dac67e478)]:
    - @ecopages/jsx@0.18.0
    - @ecopages/signals@0.18.0

## 0.17.2

### Patch Changes

- Updated dependencies [[`2353bac`](https://github.com/ecopages/radiant/commit/2353bacc19578759c908536876369b64cd278ed1), [`4d7c65e`](https://github.com/ecopages/radiant/commit/4d7c65ee31340844b95b3d72cc0cf9fe402584d8)]:
    - @ecopages/jsx@0.17.2
    - @ecopages/signals@0.17.2

## 0.17.1

### Patch Changes

- [#1019](https://github.com/ecopages/radiant/pull/1019) [`d428490`](https://github.com/ecopages/radiant/commit/d428490b99ecb7db33780823a2c3b7091c7d6e0d) Thanks [@andeeplus](https://github.com/andeeplus)! - Improve reactive update performance for computed signals, member observation, projected bindings, and legacy `@state` fields.

    - A projected binding (`this.$.field.map(...)`) now follows a value mutated in place when its member notifies for the same reference.
    - In production, a host with no `@onUpdated` method and no `updated()` override no longer schedules an update cycle for its own field writes, so `updateComplete` can resolve sooner, and a write made before a first `@onUpdated` callback is registered at runtime is not delivered to it.

- Updated dependencies [[`d428490`](https://github.com/ecopages/radiant/commit/d428490b99ecb7db33780823a2c3b7091c7d6e0d)]:
    - @ecopages/signals@0.17.1
    - @ecopages/jsx@0.17.1

## 0.17.0

### Minor Changes

- [#999](https://github.com/ecopages/radiant/pull/999) [`cfa6a65`](https://github.com/ecopages/radiant/commit/cfa6a655d83cc1ca2dfea9b6633d3d02ce3f1a8f) Thanks [@andeeplus](https://github.com/andeeplus)! - A server render can give its elements the same ids each time.

    - `createRenderId()` from `@ecopages/radiant/helpers/create-render-id` gives a host an id for one of its parts: the same one each time in a server render, and a random one in the browser. Bind the part's `id` and every reference to it from one field, so hydration writes them all.
    - `createRenderId()` from `@ecopages/jsx/server` is the same for adapters, and returns `undefined` outside a render.
    - `withRenderIds()` from `@ecopages/jsx/server`, also for adapters, runs a render of their own with these ids.
    - `renderToString`, `renderToStringAsync` and the `renderOptions` of `renderComponent` and `renderController` take `idPrefix`, as `renderToStream` does. Give each render in one document its own, and the same one on each request. Without it, or with an empty one, the ids of a render start with a random token.
    - `idPrefix` has to start with a letter and hold only letters, digits, `-` and `_`. A render with another one throws a `TypeError`, also in `renderToStream`, which accepted any string before.

### Patch Changes

- Updated dependencies [[`8b5cfed`](https://github.com/ecopages/radiant/commit/8b5cfed6fbbb59502f8ac2a81f0dcb8d1c84ae5d), [`6cd8966`](https://github.com/ecopages/radiant/commit/6cd8966a9ec3126bc351dede83f44e1f938a9105), [`e7065cd`](https://github.com/ecopages/radiant/commit/e7065cdf4e5965bcd8084bc93014c84af8bcc60a), [`b471c88`](https://github.com/ecopages/radiant/commit/b471c8880208301ec6889b58b7b69a771416b634), [`5eca1c3`](https://github.com/ecopages/radiant/commit/5eca1c3d5ddc3cb3843d98334708319b6a29a6b6), [`cfa6a65`](https://github.com/ecopages/radiant/commit/cfa6a655d83cc1ca2dfea9b6633d3d02ce3f1a8f)]:
    - @ecopages/jsx@0.17.0
    - @ecopages/signals@0.17.0

## 0.16.3

### Patch Changes

- Updated dependencies [[`5c81430`](https://github.com/ecopages/radiant/commit/5c814301fe0c5fd71d41d3692b1949fdd53d2ee6)]:
    - @ecopages/jsx@0.16.3
    - @ecopages/signals@0.16.3

## 0.16.2

### Patch Changes

- [#937](https://github.com/ecopages/radiant/pull/937) [`0389460`](https://github.com/ecopages/radiant/commit/0389460775b27e129f4b84d391946a644228845f) Thanks [@andeeplus](https://github.com/andeeplus)! - `require.resolve('@ecopages/radiant/package.json')` works, as it does for `@ecopages/jsx` and `@ecopages/signals`.
- Updated dependencies [[`1a67215`](https://github.com/ecopages/radiant/commit/1a67215e5a2605dbaf14a02f21cd5fd99d5b664b), [`feabd47`](https://github.com/ecopages/radiant/commit/feabd476b1c27df4ea3eedd1e0116a40f20bc1de), [`5ec31df`](https://github.com/ecopages/radiant/commit/5ec31dfb41c41027561aabdbc199032565d484ed), [`9a351ba`](https://github.com/ecopages/radiant/commit/9a351ba901bd29973126d1ea4d2a614318028cb5)]:
    - @ecopages/jsx@0.16.2
    - @ecopages/signals@0.16.2

## 0.16.1

### Patch Changes

- [#936](https://github.com/ecopages/radiant/pull/936) [`393c8b8`](https://github.com/ecopages/radiant/commit/393c8b81404ae6bf093cfffe6aa2d8dafc2f4eaf) Thanks [@andeeplus](https://github.com/andeeplus)! - Render a host once when its tag is defined before the HTML parser reaches it, and keep comments in its children on the server.

    - A `RadiantElement` whose tag was already defined, by a classic or `async` script, connected before the parser added its children. It rendered an empty view and left the server's view, or the children written in HTML, after it. It now waits until the parser has finished it. When nothing follows it in the page, that is when the document stops loading, and `updateComplete` stays pending until then.
    - Comments among the direct children of a host that overrides `render()` now reach the server output, so a framework that marks children with a comment finds it. A comment whose data would end it early is still left out.

- Updated dependencies [[`393c8b8`](https://github.com/ecopages/radiant/commit/393c8b81404ae6bf093cfffe6aa2d8dafc2f4eaf), [`5ed4dc2`](https://github.com/ecopages/radiant/commit/5ed4dc2688fd3d97799111fb64ba624c96f9d6cd)]:
    - @ecopages/jsx@0.16.1
    - @ecopages/signals@0.16.1

## 0.16.0

### Minor Changes

- [#933](https://github.com/ecopages/radiant/pull/933) [`6426e05`](https://github.com/ecopages/radiant/commit/6426e05683559031db6d4f3a4bbf0ce6e22dbaf6) Thanks [@andeeplus](https://github.com/andeeplus)! - Upgrade `@ecopages/jsx`, `@ecopages/radiant` and `@ecopages/radiant-ui` together.

    `@onEvent` with `selector` or `ref`, and `subscribeEvent`, now decide which part an event happened on in the capture phase, before any listener below the host runs. A view's `on:click` that removes or moves the element no longer makes the host's handler skip.

    The handler still runs in the phase it did before. A listener below the host that changes what a selector matches, for example by adding a class or a `data-ref`, no longer changes which host handlers run for that event.

### Patch Changes

- [#933](https://github.com/ecopages/radiant/pull/933) [`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e) Thanks [@andeeplus](https://github.com/andeeplus)! - - `@onEvent` and `subscribeEvent` handlers removed by `options.signal` or `options.once` no longer leave the host matching every later event for them.
    - A `RadiantController` that is disconnected and connected again bridges its `@prop` and `createReactiveProp` host properties again, and takes a value written to the host meanwhile.
    - `@onEvent` and `createEventListener` no longer keep a map of cleanups per registration, and a delegated handler creates its match map at its first event.
- Updated dependencies [[`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e), [`6426e05`](https://github.com/ecopages/radiant/commit/6426e05683559031db6d4f3a4bbf0ce6e22dbaf6), [`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e)]:
    - @ecopages/signals@0.16.0
    - @ecopages/jsx@0.16.0

## 0.15.4

### Patch Changes

- Updated dependencies [[`a2ff010`](https://github.com/ecopages/radiant/commit/a2ff010aaf884a4a4c450d1190cca14ab0d52348)]:
    - @ecopages/jsx@0.15.4
    - @ecopages/signals@0.15.4

## 0.15.3

### Patch Changes

- Updated dependencies [[`36c1e67`](https://github.com/ecopages/radiant/commit/36c1e67bee946cdf1c6a712d2d83419a1d9b3d3f)]:
    - @ecopages/jsx@0.15.3
    - @ecopages/signals@0.15.3

## 0.15.2

### Patch Changes

- Updated dependencies [[`734c370`](https://github.com/ecopages/radiant/commit/734c370eeb56c2e3e624940946bf36d11cf2fdaf)]:
    - @ecopages/jsx@0.15.2
    - @ecopages/signals@0.15.2

## 0.15.1

### Patch Changes

- [#853](https://github.com/ecopages/radiant/pull/853) [`aa2af74`](https://github.com/ecopages/radiant/commit/aa2af746c367f3ec20dd554f6c1a7ac5d1e199b5) Thanks [@andeeplus](https://github.com/andeeplus)! - A `FormAssociatedElement` host the browser restored or autofilled matches `:state(restored)` until its form resets it, where the platform has custom states. Select the host with it in CSS, or read it to tell a restored value from one the page set.
- Updated dependencies []:
    - @ecopages/jsx@0.15.1
    - @ecopages/signals@0.15.1

## 0.15.0

### Minor Changes

- [#821](https://github.com/ecopages/radiant/pull/821) [`db805ba`](https://github.com/ecopages/radiant/commit/db805babf0214f9d5a5d33c385a1a1719a29290e) Thanks [@andeeplus](https://github.com/andeeplus)! - Breaking: `registerSsrPreparationCallback` and `runSsrPreparationCallbacks` take a named phase instead of a boolean, and throw a `TypeError` for any other value, `true` and `false` included: `'beforeOnUpdated'` where you passed `true`, and `'afterOnUpdated'`, which is the default, where you passed `false` or nothing. Add the `'beforeAuthoredChildren'` phase, whose callbacks run before a host's Authored Children are built, so descendants can read context published from host props. The SSR bridge runs it. Export the `SsrPreparationPhase` type from `@ecopages/radiant` and `resolveSsrContextValue` from `@ecopages/radiant/context`. Export `warnOnceInDevelopment` from `@ecopages/radiant/helpers/dev-warnings`.

### Patch Changes

- [#821](https://github.com/ecopages/radiant/pull/821) [`ba172b6`](https://github.com/ecopages/radiant/commit/ba172b69c6317950c0b490ea4ce0d697a06e4162) Thanks [@andeeplus](https://github.com/andeeplus)! - Reflect a nonempty edited value of an input as soon as its type changes to one that stores the value in an attribute; an empty one leaves the authored default. Reading the value leaves the server markup unchanged.

- [#840](https://github.com/ecopages/radiant/pull/840) [`77e46f3`](https://github.com/ecopages/radiant/commit/77e46f36ab38e67f1adfe7876cef7446bf41bd7d) Thanks [@andeeplus](https://github.com/andeeplus)! - A form-associated element that the browser restores before its first update resets to the value it was authored with, not to the restored one or the class default, including when its attributes are set after it was created. `RadiantElement` gains a protected `adoptAuthoredAttributes()`, which a host with authored state outside its props overrides to adopt that state before the reset value is captured.
- Updated dependencies []:
    - @ecopages/jsx@0.15.0
    - @ecopages/signals@0.15.0

## 0.14.0

### Minor Changes

- [#819](https://github.com/ecopages/radiant/pull/819) [`0402d87`](https://github.com/ecopages/radiant/commit/0402d87254d33ee2e18fb591abcf741a274e4b08) Thanks [@andeeplus](https://github.com/andeeplus)! - Breaking: `@agentTool`, `createAgentTool` and `registerAgentTool` read their config as given again. The 0.13 lazy forms are removed: a function for `inputSchema` or `outputSchema`, and a getter or promise for `parse`. `inputSchema` and `outputSchema` are JSON Schema objects and `parse` is a synchronous function, so a spread copy of a config reads nothing. Registration no longer waits for a promise, and a getter on any field other than `name` and `getEnabled` runs when the element is constructed. Migrate a schema function to a static object generated at build time, for example with `z.toJSONSchema`, and a getter `parse` to a plain function or to validation on the server the tool calls.

### Patch Changes

- Updated dependencies []:
    - @ecopages/jsx@0.14.0
    - @ecopages/signals@0.14.0

## 0.13.0

### Minor Changes

- [#811](https://github.com/ecopages/radiant/pull/811) [`39b5191`](https://github.com/ecopages/radiant/commit/39b5191155d345f86dc7d99c89785d12134b12cd) Thanks [@andeeplus](https://github.com/andeeplus)! - Read an agent tool's config when the tool is registered, not when the element is constructed, and not at all in a browser without `document.modelContext`. `inputSchema` and `outputSchema` accept a function that returns the schema, and a getter on any property but `name` and `getEnabled` (such as `parse`) is called once per registration. Each of them may also return a promise, such as `inputSchema: () => import('./schema').then((m) => m.json)` or `get parse() { return import('./schema').then((m) => m.parse); }`, so an app loads its schema library only for a visitor whose browser can use it: the tool registers once every promise has settled, never if it was unregistered first, and a promise that rejects is reported with `console.error`. A plain object and a plain `parse` work as before.

### Patch Changes

- [#811](https://github.com/ecopages/radiant/pull/811) [`9cf7186`](https://github.com/ecopages/radiant/commit/9cf718630efb33b311e7a28c7294b90ff151fb37) Thanks [@andeeplus](https://github.com/andeeplus)! - Render `checked` on the radio that matches a `RuiRadioGroup` value in the server markup, so a form posted without JavaScript submits the selected value when the group, or a surrounding `RuiField`, has a `name`. `RuiField` now names a radio group's radios and a number field's input in the server markup. The server shim now reads an `input` value from its `value` attribute until it is assigned, and a `radio` or `checkbox` without one reads `on`. Assigning `input.value` on a `radio`, `checkbox`, `hidden`, `submit`, `reset`, `button` or `image` input writes the `value` attribute, as in a browser.
- Updated dependencies []:
    - @ecopages/jsx@0.13.0
    - @ecopages/signals@0.13.0

## 0.12.0

### Minor Changes

- [#787](https://github.com/ecopages/radiant/pull/787) [`3bd6c7c`](https://github.com/ecopages/radiant/commit/3bd6c7c8453c04fa3ab60ea3b5ca9ffe12f52d69) Thanks [@andeeplus](https://github.com/andeeplus)! - `FormAssociatedElement` exposes `labels`, the `<label>` elements associated with the host through `ElementInternals.labels` (a `<label for="host-id">` or a `<label>` ancestor), or `undefined` on the server. A host whose accessible role lives on an inner part can forward them to that part's `aria-labelledby`.

### Patch Changes

- [#783](https://github.com/ecopages/radiant/pull/783) [`2a33a2c`](https://github.com/ecopages/radiant/commit/2a33a2c20614c8fd247bb7b4b410cf5a834600b3) Thanks [@andeeplus](https://github.com/andeeplus)! - Add experimental WebMCP agent tools: `registerAgentTool` registers a tool and returns its unregister function, `createAgentTool(host, config)` ties one to a host's connect and disconnect, and `@agentTool` turns a method into a tool while keeping it callable from the UI. The tool is passed through to `document.modelContext` and registered again after every reconnect or change of `name` or `getEnabled`.

- [#779](https://github.com/ecopages/radiant/pull/779) [`d99d166`](https://github.com/ecopages/radiant/commit/d99d166c2ba4158b7b941656d4b54843f1cfdc64) Thanks [@andeeplus](https://github.com/andeeplus)! - `FormAssociatedElement` now implements `formStateRestoreCallback(state, mode)`. Back/forward navigation, session restore and autofill write the state the host saved with `setFormValue(value, state)` back through `restoreFormState()` and sync the submission value again, as form reset already does; a `null` state is ignored. Before, a custom control came back empty after the browser restored its form. A subclass that overrides the callback must call `super.formStateRestoreCallback(state, mode)`, and one whose `formState()` cannot be parsed from an autofilled string overrides it for the `'autocomplete'` mode. The new `FormStateRestoreMode` type names the two modes.

- [#781](https://github.com/ecopages/radiant/pull/781) [`86c93e6`](https://github.com/ecopages/radiant/commit/86c93e6287d1dd103bdd22baf9e3d4dec3e14be5) Thanks [@andeeplus](https://github.com/andeeplus)! - Add the `@ecopages/jsx/raw-text-element-names` entry, which exports `RAW_TEXT_ELEMENT_NAMES` without the server renderer, and import it from Radiant's server HTML parser. The minimal DOM shim no longer loads the whole jsx server graph for one constant. `@ecopages/jsx/server` still exports it.
- Updated dependencies [[`86c93e6`](https://github.com/ecopages/radiant/commit/86c93e6287d1dd103bdd22baf9e3d4dec3e14be5)]:
    - @ecopages/jsx@0.12.0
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
    - @ecopages/jsx@0.11.2
    - @ecopages/signals@0.11.2

## 0.11.1

### Patch Changes

- [#768](https://github.com/ecopages/radiant/pull/768) [`80c6d6a`](https://github.com/ecopages/radiant/commit/80c6d6acc9aca821568c36e4705af0cca1932d8e) Thanks [@andeeplus](https://github.com/andeeplus)! - @ecopages/radiant now declares @ecopages/signals as a peer dependency. It always imported it, but the published package did not list it, so a strict, isolated install failed to resolve it. Apps that use @ecopages/jsx already install @ecopages/signals.
- Updated dependencies []:
    - @ecopages/jsx@0.11.1
    - @ecopages/signals@0.11.1

## 0.11.0

### Minor Changes

- [#755](https://github.com/ecopages/radiant/pull/755) [`2d092aa`](https://github.com/ecopages/radiant/commit/2d092aac6f1989b620f06eab190b23e9a4a6c879) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `@ref` and `@refAll`, the decorators for the `data-ref` parts a host owns. `@ref()` reads the first owned part or `null`, `@refAll()` every owned part in document order, live on every read and `null` or `[]` before connect. Without a name the part name is the field name as an attribute name (`menubarRoot` finds `data-ref="menubar-root"`); `@ref('l1234')` uses the name as written, and `{ required: true }` warns once in development when the part is still missing after first connect. `@ref` also warns once in development when more than one part has the same name in a host's scope. They are exported from `@ecopages/radiant` and `@ecopages/radiant/decorators/ref`. Under standard decorators the field must accept `null` for `@ref` and be an array for `@refAll`. They work on `RadiantElement` and `RadiantController`, and resolve against the DOM shim on the server.

- [#762](https://github.com/ecopages/radiant/pull/762) [`a7f7fb6`](https://github.com/ecopages/radiant/commit/a7f7fb628f59c25a89b122468a5d86027022ef41) Thanks [@andeeplus](https://github.com/andeeplus)! - `@controller`, `registerController` and `replaceController` now throw on an identifier that contains `:`, because the hydration key of a controller is `<identifier>:<field>` and a `:` makes it ambiguous. Rename such a controller; no identifier in this repository contained one.

- [#764](https://github.com/ecopages/radiant/pull/764) [`2d9d28a`](https://github.com/ecopages/radiant/commit/2d9d28a5296c4f86b7ff213f491687bba495c8e1) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix controller and host lifecycle gaps.

    - A controller `@signal` with `hydrate` now restores its value from its scoped `id:field` hydration script under the controller's host element.
    - Under legacy decorators, `@controller` now wraps the class so `@prop` is set up when the constructor ends, as `@customElement` does. A controller then follows the Element Host rules: a write after `new` wins over a value the host held, over the `defaultValue` and over the initializer, even when it equals the default or the prop has no `defaultValue`; the initializer is only the value when there is no `defaultValue` and the host held nothing. The write is reported once on first connect, a binding taken before connect keeps following the field, and props that were not written report nothing.
    - Under legacy decorators, a controller class without `@controller` (including one passed to `registerController` directly) is set up at first connect, where any own `@prop` value is taken as the author's and wins over the host's value and the `defaultValue`.
    - Development builds warn once per class and prop when a `@prop` has both a field initializer and a different `defaultValue` (the `defaultValue` wins). Set one, not both. Production builds drop the warning.
    - Under legacy decorators, server rendering a controller resolves a declared but unassigned `@prop` to its `defaultValue` instead of `undefined`.
    - A connection callback that disconnects a host no longer lets the connect pass paint `@bindTo`, render, or run `updated()`; one that disconnects and reconnects it runs the connect work once, on both controllers and elements.
    - Initial update emits no longer run `@bindTo` and `registerUpdateCallback` callbacks while the host is not connected, so the first connect paints `@bindTo` once.
    - During connect, a write to a member made by an update callback reaches that member's callbacks once. A callback that disconnects the host stops the remaining callbacks of that member, and one unregistered earlier in the pass is skipped.

- [#767](https://github.com/ecopages/radiant/pull/767) [`59f2b21`](https://github.com/ecopages/radiant/commit/59f2b21fe77e9404652635741559a0f10b3e8dad) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `fromExternalStore(store, select?)`, a read-only signal over a Zustand, Redux, or `useSyncExternalStore` store, and `@fromStore(store, select?)`, a host field that reads a slice of it. The host subscribes to the store only while it is connected, and server rendering paints `getServerSnapshot()` without subscribing. Writes stay on the store. A `@fromStore` field with an initializer warns in development, because the store replaces it. A host now holds any read-only member registered with `registerReactiveMember`, including the `this.$` bindings in its view, only while it is connected on the client.

    A signal or binding on a standard boolean attribute, such as `hidden={this.$.open}` or a store path, no longer re-runs the host's `render()`, or a computed that builds the element, when its value changes: creating the JSX tree no longer reads it. Each of its values now binds as a static value of the same type would, on the client, on the server and in hydration; before, its first value chose the binding for every later one. A host also releases the signals its view binds directly, such as a module-level signal, when it disconnects, and catches up when it reconnects, through `pauseSubscriptions` and `resumeSubscriptions`, hooks in `@ecopages/jsx` for a framework that owns a render target.

- [#758](https://github.com/ecopages/radiant/pull/758) [`655ad1a`](https://github.com/ecopages/radiant/commit/655ad1aebda2fe164bc84684b108eb96125e0051) Thanks [@andeeplus](https://github.com/andeeplus)! - Scope `@provideContext` and `@signal` hydration scripts by controller, so several controllers on one element, or a controller and the element host, no longer read each other's payload. A script written for a controller registered with `@controller('id')` now carries `data-hydration-key="id:field"` instead of the bare field name; an element host keeps the bare key. Update hand-written controller scripts to the new key, or emit them with `renderHydrationScriptTag()`, and regenerate cached or prerendered controller HTML: a script with the old key is no longer found, and the provider keeps its `initialValue`.

- [#749](https://github.com/ecopages/radiant/pull/749) [`12dccc4`](https://github.com/ecopages/radiant/commit/12dccc43210a4dee3ec1ae20001217f63c2bdcfb) Thanks [@andeeplus](https://github.com/andeeplus)! - `getReactiveMember` is now typed as a read-only `{ get, subscribe }` (it still returns the same object): write through the host field instead of `getReactiveMember(name).set(...)`. `registerReactiveMember` accepts such a read-only object, which drives `this.$`, `@onUpdated`, `@bindTo` and SSR preparation. `@prop`, `@state`, `@attr`, `@signal` and `createReactiveField` throw on a name held by a read-only member, and `registerReactiveMember` throws when a read-only member would replace the state behind a field that has an accessor (`@prop`, `@state`, `@attr`, `createReactiveField`).

- [#757](https://github.com/ecopages/radiant/pull/757) [`01c1ecb`](https://github.com/ecopages/radiant/commit/01c1ecb3c1ea528991bb0158129034e43ef89e9a) Thanks [@andeeplus](https://github.com/andeeplus)! - Remove the `@query` options object, `@query({ ref })` and `cache`, with the options form of `createQuery` and the `QueryConfig` type. `@query(selector)` and `@queryAll(selector)` read live with no cache, and `@ref` and `@refAll` read the `data-ref` parts a host owns, so every lookup is now one decorator with one rule. `@onEvent`, `@bindTo` and `getRef` keep their `{ ref }` and `{ selector }` spelling.

    **Breaking:** move each use as follows, with no field renames. Pass the name to `@ref` when it differs from the field name as an attribute name (`menubarRoot` finds `menubar-root`).

    | Before                                            | After                                                                                          |
    | ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
    | `@query({ ref: 'x' }) x`                          | `@ref() x`, or `@ref('x') xTarget`                                                             |
    | `@query({ ref: 'x', all: true }) xs`              | `@refAll('x') xs`                                                                              |
    | `@query({ selector: 's' }) f`                     | `@query('s') f`                                                                                |
    | `@query({ selector: 's', all: true }) fs`         | `@queryAll('s') fs`                                                                            |
    | `createQuery(host, { ref: 'x' })`                 | `getRef('x')` on the host, or `createQuery(host, '[data-ref="x"]')` to reach into nested hosts |
    | `createQuery(host, { selector: 's', all: true })` | `createQueryAll(host, 's')`                                                                    |
    | `cache: true`                                     | remove it: read the field once into a local when you need a stable node                        |

- [#752](https://github.com/ecopages/radiant/pull/752) [`7666b07`](https://github.com/ecopages/radiant/commit/7666b073437358215cd78ee962e79e5ffb982452) Thanks [@andeeplus](https://github.com/andeeplus)! - Scope `data-ref` parts to the host that owns them. `@ref`, `@refAll`, `getRef` on `RadiantElement` and `RadiantController`, `@onEvent({ ref })` and `@bindTo({ ref })` now only see parts of the nearest enclosing upgraded Element Host or attached Controller Host, so an outer host no longer gets a nested host's part of the same name, and `@refAll` and `getRef(name, true)` leave nested parts out. A part that is itself a nested host still belongs to the outer host. `@onEvent({ ref })` matches by containment: it fires for an event inside a part the host owns, skipping a same-named part that a nested host owns, so container parts keep hearing events from nested hosts that reuse the name. Part names with quotes or backslashes now resolve in every API, and the server DOM shim decodes escapes in quoted attribute values.

    **Breaking:** an outer host can no longer reach a nested host's part through `ref`. Use `@query('[data-ref="x"]')`, `@onEvent({ selector })`, `@bindTo({ selector })` or `host.querySelector(...)` instead, which stay unscoped. `@onEvent({ ref })` also no longer fires for a `data-ref` on the host element itself.

- [#754](https://github.com/ecopages/radiant/pull/754) [`b198656`](https://github.com/ecopages/radiant/commit/b1986564e87f860ccf7509074ab0033779d3f8b8) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `@query(selector)` and `@queryAll(selector)`, with `createQuery(host, selector)` and `createQueryAll(host, selector)` for plain JS: the first match or `null`, and an array of every match, each read live and reaching into nested hosts. Under standard decorators the field type must accept `null` for `@query` and be an array of elements for `@queryAll`.

- [#747](https://github.com/ecopages/radiant/pull/747) [`c7add52`](https://github.com/ecopages/radiant/commit/c7add526084e4533b4dd34f14bf63ef9119e8eaf) Thanks [@andeeplus](https://github.com/andeeplus)! - Warn in development, once per class and field, when a `@state` or `@prop` field is bound with `this.$` and also read in `render()`, and when one such field re-runs a host's `render()` 30 times within a second. Both warnings name the field and the host and the remedy; a plain direct read in `render()` does not warn.

### Patch Changes

- [#751](https://github.com/ecopages/radiant/pull/751) [`9080482`](https://github.com/ecopages/radiant/commit/9080482028469c43f82fe63819c0ca338e65d35b) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix `@bindTo` and `registerUpdateCallback` subscriptions outliving a disconnected host. They are now released on disconnect, so a removed host no longer stays subscribed to a shared `@signal` or writes to detached DOM, and are re-established on reconnect, which paints the targets with the current value. A member value written before the host connects no longer runs update callbacks at write time; they run on connect when the value changed. A member replaced while its host is detached is now reported on reconnect when its value differs from its value at disconnect, and a callback that disconnects its host during connect no longer leaves subscriptions behind.

- [#759](https://github.com/ecopages/radiant/pull/759) [`64b9315`](https://github.com/ecopages/radiant/commit/64b9315dc4096c30fe850969abc3fbf8b0391678) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop `@bindTo` (`attr`, `bool` and `text`), `@attr`, a reflected `@prop` and the server controller and host attributes from writing a function value out as its source code. A function in those positions now renders as nothing (attribute removed, text empty), and development builds warn once per position. `prop` bindings and event handlers still keep a function as a value.

- [#762](https://github.com/ecopages/radiant/pull/762) [`60da1ef`](https://github.com/ecopages/radiant/commit/60da1effde883d93033af1bcee38290cef983cd3) Thanks [@andeeplus](https://github.com/andeeplus)! - Reword the hot-field development warning to name both remedies: bind a field that fills one node or attribute with `this.$`, or, when the field shapes the view's structure (a list length, a branch), derive a coarser field for `render()` and keep the fast value in bindings. A production build no longer ships the render-warning code paths, and a field stops being counted once it has warned. The `@attr` function-value warning now names the host class like `@bindTo` does, and on the server an `Object` or `Array` `@prop` that holds a function logs only the skip warning, not the lossy-attribute one as well. That skip warning for a reflected attribute now names the host tag, so each tag warns once.

- [#748](https://github.com/ecopages/radiant/pull/748) [`53aac76`](https://github.com/ecopages/radiant/commit/53aac76223862a7845c24e2a11394154888318f3) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix hosts re-subscribing to every render dependency on each render: a render computation is now watched before the previous one is unwatched, so a dependency read by both, such as an external store subscription, stays subscribed across renders.
- Updated dependencies [[`59f2b21`](https://github.com/ecopages/radiant/commit/59f2b21fe77e9404652635741559a0f10b3e8dad), [`c13d35b`](https://github.com/ecopages/radiant/commit/c13d35bd0e0d58060b680d59b59101e8052d29c4), [`8de8063`](https://github.com/ecopages/radiant/commit/8de806399291a8d4a85e3ce24157530fc703ccd4), [`0af1fcc`](https://github.com/ecopages/radiant/commit/0af1fccd55ea9773a05e73b50dea11d1305395da), [`6e7265e`](https://github.com/ecopages/radiant/commit/6e7265edd7b260060cef5e948bd6dfd47778ee0b), [`9bce50d`](https://github.com/ecopages/radiant/commit/9bce50d1567b72b3846b147a2323e10843f5ec53)]:
    - @ecopages/signals@0.11.0
    - @ecopages/jsx@0.11.0

## 0.10.0

### Minor Changes

- [#736](https://github.com/ecopages/radiant/pull/736) [`4bfd993`](https://github.com/ecopages/radiant/commit/4bfd993d735b3f29aeb4fe37840ba01a174954b0) Thanks [@andeeplus](https://github.com/andeeplus)! - Remove `$name` companion bindings and the `bind` option on reactive members and decorators. Replace `{this.$count}` with `{this.$.count}` and declare the binding shape with `RadiantElement<{ count: number }>`. When `bind` supplied a custom name, use the reactive field's name in `this.$`.

    Remove `ReactiveBindingOption` from `@ecopages/radiant/core/radiant-element` and remove the host's `defineReactiveBinding` and `shouldAutoBindReactiveMembers` methods. Use the host's binding namespace for reactive members.

### Patch Changes

- [#742](https://github.com/ecopages/radiant/pull/742) [`075da44`](https://github.com/ecopages/radiant/commit/075da444e9d2d903b2100f99cc294c27cc0e5d1b) Thanks [@andeeplus](https://github.com/andeeplus)! - Make `size:check` measure the client bundle with signals included, enforce the server budgets, and leave headroom in the JSX budgets for the ref track.

- [#738](https://github.com/ecopages/radiant/pull/738) [`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd) Thanks [@andeeplus](https://github.com/andeeplus)! - Published type declarations now use explicit file extensions on relative imports, so TypeScript projects on `moduleResolution` `node16` or `nodenext` resolve the packages' types.

- [#744](https://github.com/ecopages/radiant/pull/744) [`cb85c93`](https://github.com/ecopages/radiant/commit/cb85c93eac1732f30f82c4b5cb83d56e187bb8a0) Thanks [@andeeplus](https://github.com/andeeplus)! - Install `@query`, `@event`, `@attr`, and `@signal` the same way in both decorator modes. Under legacy decorators, a field on a `@customElement` class now reads `null` or its value right after construction instead of `undefined`. Legacy controller fields are still set up at `connect()`.

- [#740](https://github.com/ecopages/radiant/pull/740) [`ed3c7f0`](https://github.com/ecopages/radiant/commit/ed3c7f0f2718ae26cf32403333a0bf129587ed32) Thanks [@andeeplus](https://github.com/andeeplus)! - Share one tracked-render implementation between element and controller hosts, restore updates after a reconnect with captured children, and remove the unused pluggable reactive runtime.

- [#737](https://github.com/ecopages/radiant/pull/737) [`175124f`](https://github.com/ecopages/radiant/commit/175124f3c59a0cb12caa0f35d9d4ae5b9588aa79) Thanks [@andeeplus](https://github.com/andeeplus)! - **@ecopages/radiant**

    - Bindings such as `this.$.data.position` update when a `createStore(...)` path changes, a missing key is added, or the host member is replaced.

    **@ecopages/jsx**

    - Object-valued bindings expose typed nested members such as `binding.profile.name`.

- [#741](https://github.com/ecopages/radiant/pull/741) [`45d2dbb`](https://github.com/ecopages/radiant/commit/45d2dbbad4e2c4c7028afd74d4edfac7e03df8a4) Thanks [@andeeplus](https://github.com/andeeplus)! - Clarify when tracked reads rerender a host and when JSX bindings patch individual values.
- Updated dependencies [[`a5aca39`](https://github.com/ecopages/radiant/commit/a5aca39abf138870d9642d7b1996d5c2fca643d1), [`075da44`](https://github.com/ecopages/radiant/commit/075da444e9d2d903b2100f99cc294c27cc0e5d1b), [`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd), [`c8239ff`](https://github.com/ecopages/radiant/commit/c8239ff1b73b5fa740b8cdf6479c3af6259a71ab), [`175124f`](https://github.com/ecopages/radiant/commit/175124f3c59a0cb12caa0f35d9d4ae5b9588aa79), [`1052bcc`](https://github.com/ecopages/radiant/commit/1052bcc9312db7490ee264f5ca303a4c6912044a)]:
    - @ecopages/jsx@0.10.0
    - @ecopages/signals@0.10.0

## 0.9.0

### Minor Changes

- [#675](https://github.com/ecopages/radiant/pull/675) [`4d1137b`](https://github.com/ecopages/radiant/commit/4d1137bbffca86cc36c4f547acda200b0e164941) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-form` now validates against a form-associated control's own validity. A host that calls `ElementInternals.setValidity` blocks submission and shows its message in the field's error region; a rule or resolver message wins. `FormAssociatedElement` exposes `validity` and `validationMessage`, and `registerFieldControl` accepts an optional `validity` reader. A subclass that already declares its own `validity` or `validationMessage` member must rename it or match the new getter types.

### Patch Changes

- Updated dependencies []:
    - @ecopages/jsx@0.9.0
    - @ecopages/signals@0.9.0

## 0.8.4

### Patch Changes

- [#674](https://github.com/ecopages/radiant/pull/674) [`528e9b2`](https://github.com/ecopages/radiant/commit/528e9b2119f8cfb3211f5c5d9eef2fdecc7bd907) Thanks [@andeeplus](https://github.com/andeeplus)! - Breaking: `context-request` callbacks now receive the context value instead of the provider, as the community context protocol specifies. If you dispatch `ContextRequestEvent` by hand, replace `provider.getContext()` with the value argument. Pass `true` as the third argument to receive updates and an `unsubscribe` function; call it when the element disconnects. A provider with no value yet answers with `undefined`, and a subscriber then receives the first value when it is set. The provider now calls `stopImmediatePropagation()` before the callback and also answers a plain `Event` with `context` and `callback` fields. `@contextSelector` and `@onContextUpdate` can now be answered by a provider from another protocol library when no Radiant provider answers. Decorators are otherwise unchanged; `@consumeContext` still receives the Radiant provider instance.

- [#670](https://github.com/ecopages/radiant/pull/670) [`d4cdd6a`](https://github.com/ecopages/radiant/commit/d4cdd6a88e30ca81f93bf42077bae921812c4d77) Thanks [@andeeplus](https://github.com/andeeplus)! - Removed the unused `context-on-mount` and `context-mounted` events, along with `ContextEventsTypes.ON_MOUNT`, `ContextEventsTypes.MOUNTED` and the `ContextOnMountEvent` class exported from `@ecopages/radiant/context`. Nothing in Radiant listened for them. To run code once a consumer receives its provider, override `connectedContextCallback(context)` on the consumer, or use `@onContextUpdate` to react to the value.
- Updated dependencies []:
    - @ecopages/jsx@0.8.4
    - @ecopages/signals@0.8.4

## 0.8.3

### Patch Changes

- [#661](https://github.com/ecopages/radiant/pull/661) [`8633356`](https://github.com/ecopages/radiant/commit/863335695b59e88742fa941f565a311f6bb0c48f) Thanks [@andeeplus](https://github.com/andeeplus)! - A context consumer that connects before its provider's element is defined now receives the value once the provider upgrades, and keeps receiving updates. The provider announces itself once, when it is created, with a bubbling `context-provider` event, as the community context protocol's late-provider pattern describes, and consumers below it that found no provider ask again, for plain and subscribing requests. A consumer that disconnected is not called. Apps no longer need to import the provider before its consumers.

- [#661](https://github.com/ecopages/radiant/pull/661) [`b62a0e2`](https://github.com/ecopages/radiant/commit/b62a0e21e37e2be179fc71b911ba134445df75b3) Thanks [@andeeplus](https://github.com/andeeplus)! - `@prop` accepts `attribute: false` to make a prop property-only: it has no observed attribute, ignores an authored attribute of that name, is never reflected and is never written into server-rendered markup. Use it for live objects such as class instances, which were serialized into the HTML, lost their methods on the client and, when cyclic, made server rendering throw. In development, server rendering now warns once per tag and prop when a prop that keeps its attribute holds a class instance, function or cycle, and points to `attribute: false`. `reflect: true` with `attribute: false` throws. With legacy decorators, `@customElement` now returns and registers a subclass so reactive setup runs when construction finishes. Decorator syntax is unaffected, and `customElements.get(tag)` is that subclass; when calling the decorator imperatively, use the returned class (`const Foo = customElement('x-foo')(class extends RadiantElement {})`).

- [#661](https://github.com/ecopages/radiant/pull/661) [`1a6902d`](https://github.com/ecopages/radiant/commit/1a6902dc7d4012747c05b6e30c0c53b219d9163b) Thanks [@andeeplus](https://github.com/andeeplus)! - In development, a value assigned to an element before it was upgraded now warns when it is lost: for `@state` and `@signal`, which are internal and keep their initializer, and for a property that shadows a class accessor (a hand-written `get`/`set`, an `accessor` field or a library accessor decorator), whose setter and reactivity never see it. Each warning fires once per tag and member and points to `@prop`, which adopts a value set before upgrade. Production builds drop the warnings.
- Updated dependencies [[`16efb9e`](https://github.com/ecopages/radiant/commit/16efb9eb8242d870a13ca9fa1f48439e12de3eaf)]:
    - @ecopages/jsx@0.8.3
    - @ecopages/signals@0.8.3

## 0.8.2

### Patch Changes

- Updated dependencies [[`8fc2e08`](https://github.com/ecopages/radiant/commit/8fc2e080115c52962502918b9c97809612acd51a)]:
    - @ecopages/jsx@0.8.2
    - @ecopages/signals@0.8.2

## 0.8.1

### Patch Changes

- [#637](https://github.com/ecopages/radiant/pull/637) [`2abd106`](https://github.com/ecopages/radiant/commit/2abd106079f005b388d49337da87118e5f51dabe) Thanks [@andeeplus](https://github.com/andeeplus)! - Server-rendered hosts now write a `@prop` with a `transform.toAttribute` through it instead of its raw type converter. An empty `string[]` value, such as an unselected combobox, select, listbox or checkbox group, no longer renders `value="[]"`, which the client read back as a selected value named `[]` and showed in the input.
- Updated dependencies []:
    - @ecopages/jsx@0.8.1
    - @ecopages/signals@0.8.1

## 0.8.0

### Minor Changes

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

- [#630](https://github.com/ecopages/radiant/pull/630) [`0b117aa`](https://github.com/ecopages/radiant/commit/0b117aabdd8b1a537f0ce3164d2885d1c852706e) Thanks [@andeeplus](https://github.com/andeeplus)! - A server-rendered host sends its Authored Children once, inside its view, between `<!--radiant-slotted-->` comments, and the client adopts those same nodes before its first render instead of rebuilding copies from a JSON payload. Children the server-time view does not place travel in an inert `<template data-radiant-slotted>`. The `data-radiant-slot-projection` script is gone.
- Updated dependencies [[`beb4cff`](https://github.com/ecopages/radiant/commit/beb4cffe986a86d603cf5e30c9a60b90207ecb37), [`a3d2852`](https://github.com/ecopages/radiant/commit/a3d2852c20edc377f5ead4900563b96bf3048703), [`99e6652`](https://github.com/ecopages/radiant/commit/99e665216d6ce7cbb9d8a55e79e7f546be069633), [`a0cefb5`](https://github.com/ecopages/radiant/commit/a0cefb5a49984adb93e8f3671717282f36e394d3), [`bacef68`](https://github.com/ecopages/radiant/commit/bacef687e72f5e8d9f0fddcb9f48ed152ae6bcd6), [`0de8fde`](https://github.com/ecopages/radiant/commit/0de8fde6aba2ecf232feab1bd34c7713515cb2d0), [`c3f551e`](https://github.com/ecopages/radiant/commit/c3f551e43e5ed8d1014586436ad9373d18f2963e), [`d1b6571`](https://github.com/ecopages/radiant/commit/d1b6571a9b03e4660ba6c30a9568b201e5f59e5b), [`eb9595a`](https://github.com/ecopages/radiant/commit/eb9595af17114678ec744360cfcd22ac0b647b73), [`a0e8a39`](https://github.com/ecopages/radiant/commit/a0e8a392b6c735b6c9aa2041d05d766bd77012b1)]:
    - @ecopages/jsx@0.8.0
    - @ecopages/signals@0.8.0

## 0.7.0

### Minor Changes

- [#587](https://github.com/ecopages/radiant/pull/587) [`c51327f`](https://github.com/ecopages/radiant/commit/c51327fa3d18f03a51527ed90c6c9671845ee487) Thanks [@github-actions](https://github.com/apps/github-actions)! - Add `hostAttributes` to `@customElement` options. A `RadiantElement` host gets those fixed attributes, such as `{ role: 'complementary' }`, during server preparation, so they reach server output, and at the start of every connect, before `onConnected()`. An attribute the author wrote is kept.

- [#587](https://github.com/ecopages/radiant/pull/587) [`df5747b`](https://github.com/ecopages/radiant/commit/df5747ba1ed3d69ac7a0aa59cd9085647ad97b65) Thanks [@github-actions](https://github.com/apps/github-actions)! - `@onEvent` accepts `host: true` to listen on the Element Host itself, which makes non-bubbling events such as `pointerenter` and `pointerleave` usable. The dev warning for delegated non-bubbling events now covers `pointerenter` and `pointerleave`. `OnEventConfig` now takes exactly one target: a config that combines targets, such as `host` with `selector`, is a type error instead of attaching both listeners.

### Patch Changes

- [#587](https://github.com/ecopages/radiant/pull/587) [`1f83249`](https://github.com/ecopages/radiant/commit/1f832490e487ef0f775a939d3f084b33902c9c39) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix: `@provideContext` hosts of one class no longer share a single `initialValue` object. Each provider now takes a shallow copy of a plain object or array, so writing to one host's `getContext()` does not change another's. Nested values are still shared.

- [#591](https://github.com/ecopages/radiant/pull/591) [`bdd45b5`](https://github.com/ecopages/radiant/commit/bdd45b53ef136b0af26e30cd41357960f61dd32e) Thanks [@andeeplus](https://github.com/andeeplus)! - `isServer` from `@ecopages/radiant/is-server` now reads `true` on Node, Deno, Bun and edge runtimes for installed packages. Before, the published package resolved to the browser build on every runtime, so `!isServer` guards never skipped on the server.

- [#587](https://github.com/ecopages/radiant/pull/587) [`29500e8`](https://github.com/ecopages/radiant/commit/29500e818f8295e3496a408f326df48fb4f7067a) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix: a `@prop` without `reflect: true` no longer removes its authored attribute when the element upgrades. `reflect` now only controls writing property changes back; markup such as `<creature-card name="Rex">` keeps `name` after upgrade. The attribute is read once at upgrade and is not kept in sync by later property writes. Code that relied on the attribute disappearing, such as `:not([name])` selectors or `getAttributeNames()` checks, will now see it.

- [#587](https://github.com/ecopages/radiant/pull/587) [`7455450`](https://github.com/ecopages/radiant/commit/7455450bcd1207303991cd74e8ad69c67873032d) Thanks [@github-actions](https://github.com/apps/github-actions)! - Accept `@bound` below `@onEvent` or `@debounce` under legacy decorators. `@onEvent` no longer throws when the host initializes, and `@debounce` no longer throws when the class is defined; the handler and the debounced method stay bound to the host.

- [#587](https://github.com/ecopages/radiant/pull/587) [`77d430e`](https://github.com/ecopages/radiant/commit/77d430e864a4570b2b9c0af242fbc0de449e4094) Thanks [@github-actions](https://github.com/apps/github-actions)! - The server selector engine throws a `SyntaxError` for a pseudo-class or pseudo-element written after a tag name (`p:first-child`, `a:hover`, `p::before`) instead of silently matching nothing. As in a browser, a namespaced tag is written with an escaped colon (`svg\:rect`); `svg:rect` now throws.

- [#587](https://github.com/ecopages/radiant/pull/587) [`985768c`](https://github.com/ecopages/radiant/commit/985768c652634565ffc5f2611e9b2b923085457f) Thanks [@github-actions](https://github.com/apps/github-actions)! - Reflect `className`, `title`, `lang`, `dir`, `hidden`, `tabIndex`, `type` and `disabled` set as properties on the server DOM into attributes, so SSR HTML keeps what a browser would serialize. `type` and `disabled` reflect only on the tags that define them.

- [#587](https://github.com/ecopages/radiant/pull/587) [`61c48dc`](https://github.com/ecopages/radiant/commit/61c48dc4641d2a65414f931995ab33460963f242) Thanks [@github-actions](https://github.com/apps/github-actions)! - `setContext` now replaces an array, string, number, boolean or `null` context value instead of silently ignoring the call, notifying subscribers and running the callback. Plain objects keep the one-level merge.

- [#587](https://github.com/ecopages/radiant/pull/587) [`27d5705`](https://github.com/ecopages/radiant/commit/27d57053c4a0124b867025bc6894bc1ee63c42f4) Thanks [@github-actions](https://github.com/apps/github-actions)! - The server DOM shim reflects `name`, `href`, `slot`, `role`, the `aria*` string properties and `option`/`button` `value` as attributes, so values set as properties during SSR (such as the radio group name) reach the server HTML.
- Updated dependencies [[`786847b`](https://github.com/ecopages/radiant/commit/786847bf357488d556ae55246d065d3e6bbebc71), [`cabe09e`](https://github.com/ecopages/radiant/commit/cabe09ed8aa153864d40b2f04ac21dfafbfb9428), [`c05f033`](https://github.com/ecopages/radiant/commit/c05f0330e0ac37d6a48efb06875d68f6f55d1c85), [`28baef3`](https://github.com/ecopages/radiant/commit/28baef3940b6a6a5d4993d3909f787c2d3ef07f0)]:
    - @ecopages/jsx@0.7.0
    - @ecopages/signals@0.7.0

## 0.6.0

### Minor Changes

- [#463](https://github.com/ecopages/radiant/pull/463) [`4058bf9`](https://github.com/ecopages/radiant/commit/4058bf9c4a2cf98db9a50938c5ee0fdca7915ffd) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** `@customElement` rejects customized built-ins. A defined `extends` option throws a `TypeError` and no longer type-checks. Replace `@customElement('fancy-button', { extends: 'button' }) class FancyButton extends HTMLButtonElement` with an autonomous element (`@customElement('fancy-button') class FancyButton extends RadiantElement` that renders its own `<button>`), and `<button is="fancy-button">` with `<fancy-button>`.

- [#474](https://github.com/ecopages/radiant/pull/474) [`1d35d3e`](https://github.com/ecopages/radiant/commit/1d35d3ed090dfbcc2819d03cf6beeae10e9d89ed) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** Default camelCase `@prop` attributes to kebab-case (`minWidth` becomes `min-width`) across observed attributes, client updates and SSR. To migrate authored HTML, rename camelCase attributes to kebab-case; JSX property names remain camelCase. Underscores map to hyphens too (`max_width` becomes `max-width`), and `@attr` now collapses runs of underscores the same way (`a__b` becomes `a-b`, was `a--b`). Reflected and server-rendered host attributes use the new names, so update CSS selectors and `getAttribute`/`setAttribute` calls (`[exclusivetoggles]` becomes `[exclusive-toggles]`). An explicit `attribute` option, or `source` on `@attr`, keeps its configured name; choose a lowercase `attribute` value when consumers write it in HTML.

    Radiant UI hosts follow the same rule: authored HTML such as `<rui-sidebar minWidth="200">` becomes `<rui-sidebar min-width="200">`.

- [#494](https://github.com/ecopages/radiant/pull/494) [`64010bf`](https://github.com/ecopages/radiant/commit/64010bf58e782ad78439f378d1e6aef9c234e87d) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** Remove `RadiantElement.renderViewToString()`. Import the server function and pass the host explicitly:

    ```ts
    // before
    import '@ecopages/radiant/server/radiant-element-ssr';
    const html = host.renderViewToString({ mode: 'hydrate' });

    // after
    import { renderRadiantElementViewToString } from '@ecopages/radiant/server/radiant-element-ssr';
    const html = renderRadiantElementViewToString(host, { mode: 'hydrate' });
    ```

    The view-only function now prepares the host, renders inside its context providers, and flushes `@bindTo` once, matching host serialization. It takes a `RadiantElement` host, as `renderRadiantElementHostToString` does.

    Advanced exports from `@ecopages/radiant/server/radiant-element-ssr` changed too: the runtime from `getOrCreateRadiantElementSsrRuntime()` no longer has `renderView` or `getHostAttributes`; `RadiantElement.getSlotProjectionScriptTag()` is replaced by `getProjectedSlotPayload()`; `prepareForSsr()` no longer flushes `@bindTo`; the second argument of `createRadiantElementSsrService(host).renderHostToString(options, attributes)` is now overrides merged over the prepared attributes; and `getHostAttributes()` / `getRadiantElementHostSsrAttributes(host)` now prepare the host first.

- [#502](https://github.com/ecopages/radiant/pull/502) [`9234d6b`](https://github.com/ecopages/radiant/commit/9234d6bef0b29f4081a7b174aff240c3db703864) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** Remove two deprecated surfaces.

    - The `@ecopages/radiant/server/radiant-element-ssr-bridge` entry is gone. Import from `@ecopages/radiant/server/radiant-element-ssr`, which exports the same names.
    - `@contextSelector(...)` decorates fields only. On a method it no longer type-checks and throws a `TypeError` naming `@onContextUpdate`, in standard and legacy decorator modes. Replace `@contextSelector({ context, select })` on a method with `@onContextUpdate({ context, select })`; it runs the same delivery, so the method behaves as before.

- [#462](https://github.com/ecopages/radiant/pull/462) [`f48dc1a`](https://github.com/ecopages/radiant/commit/f48dc1adbd1e43f6bfa3e0aa1ba2f28e3f3f3a4b) Thanks [@andeeplus](https://github.com/andeeplus)! - Serialize each Element Host once per `renderComponent()` call, so host attributes, view content, and provider hydration payloads describe the same prepared state. `preview` now wraps that markup, matching `renderController()`. Callers of `renderComponentWithPreview()` in plain mode no longer receive a hydrate-mode preview with `data-radiant-ssr` and hydration markers.

    **Breaking:** Server rendering resolves consumed context after construction: before `initialize` (`renderComponent`, and `renderController` inside an active provider) and before `@onUpdated` callbacks. A host gets one `connectedContextCallback`, mounted event and context update callback per provider and value. Constructors and field initializers no longer see consumed context during SSR; read it in `initialize`, `@onUpdated` or `render()`.

    Custom server adapters: `runSsrPreparationCallbacks(host)` no longer resolves consumed context. Call `runSsrPreparationCallbacks(host, true)` first, inside the SSR provider scope, then `runSsrPreparationCallbacks(host)`.

### Patch Changes

- [#464](https://github.com/ecopages/radiant/pull/464) [`ab9404f`](https://github.com/ecopages/radiant/commit/ab9404ff953a66222c6aa7a472ebf6b9adde7228) Thanks [@andeeplus](https://github.com/andeeplus)! - Use a registered custom-element class directly as a JSX element type (`<UserCard name="Ada" />`). Declare its public props with `declare readonly [JSX_PROPS]?: Props` (`import type { JSX_PROPS } from '@ecopages/jsx'`); a tag listed in `HTMLElementTagNameMap` gets the same props. JSX finds the tag from `@customElement(...)` metadata or `customElements.getName()`, on the server too. Rendering an unregistered class, or one that extends a built-in element other than `HTMLElement`, throws a `TypeError` naming the class. `CUSTOM_ELEMENT_TAG_NAME` and `getCustomElementTagName()` are exported from `@ecopages/jsx`. Existing `JsxCustomIntrinsicElements` augmentations keep working. `getCustomElementTagName()` resolves a class's own `@customElement(...)` tag, else its `customElements` registration (on the server too), so a subclass defined with `customElements.define()` renders, and server-renders, under its own tag instead of its parent's.

- [#493](https://github.com/ecopages/radiant/pull/493) [`977785f`](https://github.com/ecopages/radiant/commit/977785fc73b327648642d4eb3a317c6e19b7ffbb) Thanks [@andeeplus](https://github.com/andeeplus)! - `createResource(...)` starts on the client connect pass, after authored attributes sync and the initial render or hydration, just before `onConnected()`, so the first fetch uses authored prop values instead of the defaults.

- [#503](https://github.com/ecopages/radiant/pull/503) [`817a98d`](https://github.com/ecopages/radiant/commit/817a98dd64b93d9fe08c2604b68d76949e61c669) Thanks [@andeeplus](https://github.com/andeeplus)! - Security fix: a custom element placed inside `svg` or `math` no longer lets text in a `style`, `xmp`, `noframes`, `iframe` or other raw-text tag under it create elements in SSR output. Its light DOM and view used to serialize as HTML, so that text was emitted raw, while the browser parses it as foreign content. They now serialize in the namespace the element sits in: the text is entity-escaped, and the browser decodes it back to the same characters. This covers a host's Authored Children, its own `render()`, a Children Value from a parent view, slotted children and nested hosts. Under an SVG `foreignObject`, `desc` or `title`, and anywhere in HTML, CSS such as `@media (width < 600px)` is still emitted unchanged. Plain JSX such as `<svg><desc><style>` now keeps that CSS raw too, as browsers read it. Custom-element render hooks get the namespace as `context.foreignContent`, and `renderToString` and `renderServerLightDom` accept it, so an integration that serializes a host itself can do the same.

- [#497](https://github.com/ecopages/radiant/pull/497) [`719b466`](https://github.com/ecopages/radiant/commit/719b466308b749d2864b8e184dff1583e8c476dc) Thanks [@andeeplus](https://github.com/andeeplus)! - Security fix: SSR no longer lets Authored Children text create elements when it sits in a `style`, `script`, `xmp`, `iframe`, `noembed` or `noframes` tag inside `svg` or `math`. Those tags are ordinary elements there, so their text is now entity-escaped, anywhere under `math` (including `mi` and `mtext`) and under `svg` outside `foreignObject`, `desc` and `title`. In HTML they stay raw text, and only a matching closing tag (`</style` followed by whitespace, `/` or `>`) is rewritten, also when it is split across text nodes, so CSS such as `@media (width < 600px)` is emitted unchanged. Parsed markup such as `<svg><style>a&amp;b</style></svg>` now decodes its character references there, as browsers do, so changing it does not double-escape the text. Inside `svg` and `math` the server DOM also reads comments and `<![CDATA[…]]>` sections as browsers do, so a `</style>` inside them no longer ends the element, and a changed SVG icon keeps its CDATA-wrapped CSS.

- [#477](https://github.com/ecopages/radiant/pull/477) [`b5d2dad`](https://github.com/ecopages/radiant/commit/b5d2dade53815a474c11cddf7e32d3ea8fb87338) Thanks [@andeeplus](https://github.com/andeeplus)! - A View-owned Shell (a host without a `render()` override) no longer ships its children a second time as a slot-projection payload. Render-owning hosts with Authored Children keep the payload whether or not their server-time view contains a `<slot>`.

- [#506](https://github.com/ecopages/radiant/pull/506) [`df1b225`](https://github.com/ecopages/radiant/commit/df1b2250e54f7245edcebc81e6207d96d226599d) Thanks [@andeeplus](https://github.com/andeeplus)! - Security fix: a host whose view puts `<slot />` inside `svg` or `math` no longer lets text in a slotted `style`, `xmp`, `noframes` or other raw-text tag create elements in SSR output. The slotted light-DOM nodes were emitted as HTML, where that text is raw, while the browser parses them as foreign content. They are now emitted in the namespace of the slot, so the text is entity-escaped and the browser decodes it back to the same characters, for default and named slots, in plain and hydrate mode, and for nested hosts among the slotted children. For a host in HTML, a slot in HTML, or under an SVG `foreignObject`, `desc` or `title`, emits CSS such as `@media (width < 600px)` unchanged. Client rendering is unchanged.

- [#475](https://github.com/ecopages/radiant/pull/475) [`a7409b7`](https://github.com/ecopages/radiant/commit/a7409b7b8573d28c656230b5870dee7c6aed0dd3) Thanks [@andeeplus](https://github.com/andeeplus)! - `<script>` children are now text-content parts on the client like other raw-text children, so a signal child stays live. String SSR joins each element's children before escaping. In HTML it rewrites only the element's matching closing-tag sequence, so CSS such as `@media (width < 600px)` stays byte-identical; inside `svg` or `math`, where these tags are ordinary elements, it entity-escapes the text. `RAW_TEXT_ELEMENT_NAMES` is exported from `@ecopages/jsx/server`, which Radiant uses for its server HTML parser.

    A `foreignObject` inside `<math>` keeps its MathML parsing, so raw-text tags under it are entity-escaped; only an SVG `foreignObject` switches back to HTML.

- Updated dependencies [[`ab9404f`](https://github.com/ecopages/radiant/commit/ab9404ff953a66222c6aa7a472ebf6b9adde7228), [`817a98d`](https://github.com/ecopages/radiant/commit/817a98dd64b93d9fe08c2604b68d76949e61c669), [`a2789eb`](https://github.com/ecopages/radiant/commit/a2789ebb21f5c077fbb393a0fddae89d22d38477), [`a7409b7`](https://github.com/ecopages/radiant/commit/a7409b7b8573d28c656230b5870dee7c6aed0dd3), [`828dd15`](https://github.com/ecopages/radiant/commit/828dd15882a04e81b98e152a4d5dbd78716f5393), [`76b8c27`](https://github.com/ecopages/radiant/commit/76b8c27e8e73db1b69ed1ba056c10b41232d43b1)]:
    - @ecopages/jsx@0.6.0
    - @ecopages/signals@0.6.0

## 0.5.1

### Patch Changes

- [#408](https://github.com/ecopages/radiant/pull/408) [`49fb7bc`](https://github.com/ecopages/radiant/commit/49fb7bc6047677635cb54bca72d1407bc4736024) Thanks [@andeeplus](https://github.com/andeeplus)! - Ship Radiant's development warnings in the published package: the delegated `@onEvent` listener on a non-bubbling event such as `focus`, the JSX child marked `slot="name"` and the nodes appended to a host fed by a view, and the tag defined after a view rendered it. The published files now keep the `process.env.NODE_ENV` check, so an app's development build logs these warnings and its production build removes them. A page that loads the files without a bundler gets no warnings and no error.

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

- [#409](https://github.com/ecopages/radiant/pull/409) [`a212331`](https://github.com/ecopages/radiant/commit/a2123318f90aa39d759de50047ba816bb3653532) Thanks [@andeeplus](https://github.com/andeeplus)! - A render-owning `RadiantElement` inside another host's view now keeps its server-rendered node when the parent hydrates, instead of being replaced by a new client instance. Its view, the children the parent passed it (as JSX children or through a property), focus, selection and typed input survive, the parent no longer builds a second instance of it, and `isServerRendered` reports `true`.

    - In hydrate-mode SSR, a nested host that receives JSX children is stamped `data-radiant-ssr="children"`. With the hydrator installed it stays inert until the parent's view hands it its children (no event bindings; the first `@bindTo` flush, `onConnected()` and `updated()` wait, and so do render requests; a write to a `@bindTo` field still reaches its target), then hydrates, whichever of the two tags is defined first. A nested host whose parent never renders on the client stays inert server markup.
    - A server-rendered host now hydrates even when its own view has no hydration marker, for example a view whose only bindings are on the hosts it renders.
    - `hydrate()` from `@ecopages/jsx` keeps the server node of a custom element that takes its children as a value (`CUSTOM_ELEMENT_CHILDREN_SYMBOL`) and binds only that element's own attributes, properties, events and children. It counts hydration markers inside nested custom elements when deciding whether the target holds server output, and inserts empty text nodes of a child list, which the server markup has no node for.
    - Other custom elements, a tag defined only after the parent hydrated, and server markup that does not match the view are still rendered again by the parent.

- [#436](https://github.com/ecopages/radiant/pull/436) [`7a8d32b`](https://github.com/ecopages/radiant/commit/7a8d32b97e9fb883be3b05c13814d2a45b81d91f) Thanks [@andeeplus](https://github.com/andeeplus)! - Reconnect a markerless page root when a nested element that owns its content through its own client root, such as a custom-element host, has already hydrated or rendered itself, even if it updated since, preserving that element's node, its state and its named-slot content.

- [#422](https://github.com/ecopages/radiant/pull/422) [`78b36b6`](https://github.com/ecopages/radiant/commit/78b36b6ec11f2213136db1d911546139fa0860b3) Thanks [@andeeplus](https://github.com/andeeplus)! - Honor the shared `@ecopages/jsx` development-warning switch for Radiant development warnings.

- [#424](https://github.com/ecopages/radiant/pull/424) [`a806505`](https://github.com/ecopages/radiant/commit/a806505a57bd6f0b36b9eafbb16a61c985f487d0) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking (types only): the `rui-meter`, `rui-toc`, `rui-toast`, `rui-toaster`, `rui-date-input` and `rui-calendar` tags reject children.** These tags are rendered by their views and never read children, so a body child is now a type error. To migrate, remove the children, or pass the content through the view's props.

    Also changed: a hydrated element's properties are written once instead of twice, the separator view rejects children like the other views, and the docs and the published typings describe named regions as properties.

- Updated dependencies [[`cf99195`](https://github.com/ecopages/radiant/commit/cf99195398fcea80d4fe305f5478635d56fb15a7), [`6c0c391`](https://github.com/ecopages/radiant/commit/6c0c391f9304fda1156f3241c4d3fdbff68d6c50), [`a212331`](https://github.com/ecopages/radiant/commit/a2123318f90aa39d759de50047ba816bb3653532), [`eb9bbde`](https://github.com/ecopages/radiant/commit/eb9bbde483950e544fdc490c4cf0a660a9cd5a28), [`9ee89f9`](https://github.com/ecopages/radiant/commit/9ee89f964fdffc0f7ae3e9a727a02cff3a306115), [`4f73e51`](https://github.com/ecopages/radiant/commit/4f73e51003ad801448614461528930e2e2b5036d), [`7a8d32b`](https://github.com/ecopages/radiant/commit/7a8d32b97e9fb883be3b05c13814d2a45b81d91f), [`f1bbbf6`](https://github.com/ecopages/radiant/commit/f1bbbf6b8edd833e2b934779857338c5013c83d1), [`a806505`](https://github.com/ecopages/radiant/commit/a806505a57bd6f0b36b9eafbb16a61c985f487d0)]:
    - @ecopages/jsx@0.5.1
    - @ecopages/signals@0.5.1

## 0.5.0

### Minor Changes

- [#361](https://github.com/ecopages/radiant/pull/361) [`9627747`](https://github.com/ecopages/radiant/commit/9627747aa6d583dcb256d1e46190cfe58802f02e) Thanks [@andeeplus](https://github.com/andeeplus)! - An `@attr` with neither `type` nor `converter.fromAttribute` returns the attribute as a string, so under standard decorators it now needs a `string | null | undefined` field, a string literal union included. A `number` or `boolean` field used to compile and held a string once the attribute was set (`"5" + 1` is `"51"`).

    **Breaking:** add the `type` that parses the attribute, keep the field a string, or pass a parser that owns the value type:

    ```ts
    // before: compiled, but `count` holds the string "5"
    @attr({ source: 'data-count' }) count!: number;
    @attr({ defaultValue: 0 }) total!: number;
    @attr() enabled?: boolean;
    // after
    @attr({ source: 'data-count', type: Number }) count!: number;
    @attr({ type: Number, defaultValue: 0 }) total!: number;
    @attr({ type: Boolean }) enabled?: boolean;
    @attr({ converter: { fromAttribute: (v) => Number(v) } }) count!: number;
    ```

    `@attr() title = ''` and a field typed by a type parameter of a generic host still compile as they did.

    The error for a `number` field without `type` reads `Type 'number' is not assignable to type 'string'` under `Unable to resolve signature of property decorator`, or `Property 'type' is missing` when an option such as `defaultValue` is given.

    An explicit generic is checked in both decorator modes: write `@attr<number>({ type: Number, defaultValue: 0 })`, because `@attr<number>({ defaultValue: 0 })` no longer compiles. An options object annotated as `AttrOptions<number, NumberConstructor>` has `type` optional in its type, so it is checked as an `@attr` without `type` and fails too; declare it with `satisfies AttrOptions<number, NumberConstructor>` or pass it inline.

    Under legacy decorators (`experimentalDecorators`) the field is never seen, so only an option that is not a string without `type` is rejected, such as `@attr({ defaultValue: 0 })`. `converter.toAttribute` receives `string | null | undefined` there without `type` or `converter.fromAttribute`, and `unknown` with either; pass the field type, as in `@attr<number>(...)`, when it needs the value.

- [#380](https://github.com/ecopages/radiant/pull/380) [`6ccd110`](https://github.com/ecopages/radiant/commit/6ccd110e62a2b562a5d1e5e2e9f62ea29eb6c340) Thanks [@andeeplus](https://github.com/andeeplus)! - Under standard decorators, `@bindTo` on a `@signal` field types `map` with the signal's value, the value it already received at runtime. Before, the types gave `map` the `WritableSignal<number>`, so `(v) => v.toFixed()` did not compile and `(v) => v.get().toFixed()` compiled but threw on the first paint.

    **Breaking:** a `map` whose parameter is annotated with the signal type no longer compiles. Drop the annotation, or annotate it with the value:

    ```ts
    // before: compiled, threw at runtime ("v.get is not a function")
    @bindTo({ attr: 'data-n', map: (v: WritableSignal<number>) => v.get().toFixed() }) @signal({ initial: 0 }) n!: WritableSignal<number>;
    // after
    @bindTo({ attr: 'data-n', map: (v) => v.toFixed() }) @signal({ initial: 0 }) n!: WritableSignal<number>;
    ```

    A parameter annotated `unknown`, the old workaround, still compiles. A field whose type is not a signal is typed as before, except that a callback parameter annotated with a generic host's own type parameter (`map: (v: V) => v` on `h!: V`) no longer compiles: leave it unannotated. Under legacy decorators (`experimentalDecorators`) the field is never seen: pass the whole field type as the type argument, `@bindTo<WritableSignal<number>>(...)`.

- [#367](https://github.com/ecopages/radiant/pull/367) [`c5a80bc`](https://github.com/ecopages/radiant/commit/c5a80bc279ec0a99c067eef356b88662da2be929) Thanks [@andeeplus](https://github.com/andeeplus)! - `@contextSelector`, `@consumeContext` and `@provideContext` check the declared field under standard decorators: the field has to be able to hold the value the decorator writes. That is the provider of the decorator's own context for `@consumeContext` and `@provideContext`, and the context value, or what `select` returns, for `@contextSelector`.

    **Breaking:** a field that cannot hold the written value compiled before and held a value outside its type at runtime. Declare the type the decorator writes:

    ```ts
    const ctx = createContext<{ count: number }>('counter');

    // before: compiled
    @contextSelector({ context: ctx }) whole!: { count: 1 };
    @consumeContext(ctx) provider!: ProviderSubclassWithMembers;
    @consumeContext(ctxA) other!: ContextProvider<typeof ctxB>;
    @provideContext({ context: ctxA }) provided!: ContextProvider<typeof ctxB>;
    @provideContext({ context: ctx }) maybe?: ContextProvider<typeof ctx>;
    // after
    @contextSelector({ context: ctx }) whole!: { count: number };
    @consumeContext(ctx) provider!: ContextProvider<typeof ctx>;
    @consumeContext(ctxA) other!: ContextProvider<typeof ctxA>;
    @provideContext({ context: ctxA }) provided!: ContextProvider<typeof ctxA>;
    @provideContext({ context: ctx }) always!: ContextProvider<typeof ctx>;
    ```

    `@provideContext` always installs a provider, so its field cannot be optional. `@consumeContext` can be: `provider?: ContextProvider<typeof ctx>` holds `undefined` until a provider connects.

    With `select`, `@contextSelector` also accepts an optional field, which holds `undefined` until the first delivery, and a field wider than the selection, such as `number | string`. Both used to fail:

    ```ts
    @contextSelector({ context: ctx, select: (c) => c.count }) count?: number;
    ```

    `@contextSelector` on a field no longer throws a `TypeError` for a target that does not match its context, a call that bypasses the types; the method form still checks its target. Legacy decorators never see the field type and compile as before.

- [#353](https://github.com/ecopages/radiant/pull/353) [`c7b9520`](https://github.com/ecopages/radiant/commit/c7b9520b8c3e81383432f31eac3f5b08e6a66cd5) Thanks [@andeeplus](https://github.com/andeeplus)! - **@ecopages/radiant**

    `@query` and `@event` check the declared field against the value they install, under standard decorators, and the type argument of `@query` and `createQuery` is now the element type. The context decorators, `@querySlot` and `createQuerySlot` are covered in their own entries.

    **Breaking:** a single-element `@query` field must include `null`, because the query returns `null` when nothing matches. With `all: true` the field is an array. A field that leaves `null` out, or an array field without `all: true`, compiled before and no longer does:

    ```ts
    // before: compiled, and `this.input.focus()` threw when the ref was missing
    @query({ ref: 'input' }) input!: HTMLInputElement;
    @query({ ref: 'item' }) items!: HTMLLIElement[];
    // after
    @query({ ref: 'input' }) input!: HTMLInputElement | null;
    @query({ ref: 'item', all: true }) items!: HTMLLIElement[];
    ```

    `all` has to be a literal `true` or `false`, or left out, because it picks the field type. `createQuery`'s `.value` is `T[]` with `all: true` and `T | null` otherwise. With a `boolean` variable for `all` it is `Element[] | Element | null`, and `createQuery` then takes no type argument. The type argument used to be the whole result:

    ```ts
    // before
    @query<HTMLElement[]>({ selector: '.item', all: true }) items!: HTMLElement[];
    createQuery<HTMLElement[]>(this, { selector: '.item', all: true });
    // after
    @query<HTMLElement>({ selector: '.item', all: true }) items!: HTMLElement[];
    createQuery<HTMLElement>(this, { selector: '.item', all: true });
    ```

    **Breaking:** `@event` installs an `EventEmitter`, so its field has to be one, and cannot be optional:

    ```ts
    // before: compiled
    @event({ name: 'change' }) change!: string;
    @event({ name: 'select' }) select?: EventEmitter<string>;
    // after
    @event({ name: 'change' }) change!: EventEmitter<string>;
    @event({ name: 'select' }) select!: EventEmitter<string>;
    ```

    Legacy decorators never see the field type and compile as before.

    **@ecopages/radiant-ui**

    Components declare their `@query` fields with `| null` and guard the places that used them. Behaviour with complete markup is unchanged.

- [#368](https://github.com/ecopages/radiant/pull/368) [`54fe77a`](https://github.com/ecopages/radiant/commit/54fe77a6e688b65cd0481ff273387b5782fedcc6) Thanks [@andeeplus](https://github.com/andeeplus)! - Legacy `@query` (`experimentalDecorators: true`) no longer caches its result by default, matching standard decorators, `createQuery` and the docs: a field without `cache` runs the lookup on every read and returns the live node. A legacy field used to keep returning the first element it found, even after a re-render replaced it.

    A legacy-mode component that relied on the cached node passes `cache: true`, which keeps the first element found and does not refresh it while the host stays connected:

    ```ts
    // before: cached without asking
    @query({ ref: 'status' }) status!: HTMLElement | null;
    // after
    @query({ ref: 'status', cache: true }) status!: HTMLElement | null;
    ```

- [#357](https://github.com/ecopages/radiant/pull/357) [`9ffeb18`](https://github.com/ecopages/radiant/commit/9ffeb18017b38af04dbed5c56f689bf9ae5b4e04) Thanks [@andeeplus](https://github.com/andeeplus)! - `@querySlot` and `createQuerySlot` match `@query` and `createQuery`: the type argument is the element type, and `all` picks the value type.

    **Breaking:** under standard decorators, a single-element `@querySlot` field must include `null`, because the query returns `null` while nothing is assigned to the slot. With `all: true` the field is an array, empty while nothing is assigned. A field that leaves `null` out, or an array field without `all: true`, compiled before and no longer does:

    ```ts
    // before: compiled, and `this.label.textContent` threw while the slot was empty
    @querySlot({ name: 'label' }) label!: HTMLParagraphElement;
    @querySlot() items!: HTMLElement[];
    // after
    @querySlot({ name: 'label' }) label!: HTMLParagraphElement | null;
    @querySlot({ all: true }) items!: HTMLElement[];
    ```

    `all` has to be a literal `true` or `false`, or left out. `createQuerySlot`'s `.value` is `T[]` with `all: true` and `T | null` otherwise. With a `boolean` variable for `all` it is `Element[] | Element | null`, and `createQuerySlot` then takes no type argument. The type argument used to be the whole result, and the value was typed `| null` even with `all: true`:

    ```ts
    // before: value is HTMLLIElement[] | null
    createQuerySlot<HTMLLIElement[]>(this, { all: true });
    // after: value is HTMLLIElement[]
    createQuerySlot<HTMLLIElement>(this, { all: true });
    ```

    Under standard decorators, `@querySlot` also requires a `RadiantElement` host instead of accepting any class. Runtime behaviour is unchanged.

- [#347](https://github.com/ecopages/radiant/pull/347) [`ce702f5`](https://github.com/ecopages/radiant/commit/ce702f503fc6b231f1a7910b62a5b0e37d7fd258) Thanks [@andeeplus](https://github.com/andeeplus)! - The `type` constant on `@prop` and `@attr` has to fit the field under standard decorators: `String` needs a `string` field, `Number` a `number`, `Boolean` a `boolean`, `Array` an array (readonly or not) and `Object` an object that is not an array, with `null` and `undefined` allowed. The runtime already parses the attribute with `type`, so a field of another type held a value outside its type.

    **Breaking:** a field whose type disagrees with `type` compiled before and now fails. An array field needs `Array`, because an `Object` attribute rejects arrays at runtime:

    ```ts
    // before: compiled, but `size` holds a number
    @prop({ type: Number }) size?: string;
    @prop({ type: Object }) tags!: string[];
    // after
    @prop({ type: Number }) size?: number;
    @prop({ type: Array }) tags!: string[];
    ```

    **Breaking:** a field typed as a union of several parsed types, such as `number | 'auto'`, fits no single constant. Narrow the field to what `type` parses, or pass `transform.fromAttribute` (`@prop`) or `converter.fromAttribute` (`@attr`). A parser owns the value type, and `type` is not checked then:

    ```ts
    // before: compiled
    @prop({ type: Number }) size!: number | 'auto';
    // after
    @prop({ type: Number, transform: { fromAttribute: (v) => (v === 'auto' ? v : Number(v)) } }) size!: number | 'auto';
    ```

    The parser has to be part of the option's type, so pass it inline or declare it with `satisfies`. A transform annotated as `const csv: PropTransform<string[]> = { fromAttribute }` has `fromAttribute` optional in its type, so `type` is still checked against the field:

    ```ts
    // before: compiled
    const csv: PropTransform<string[]> = { fromAttribute: (v) => (v ? v.split(',') : []) };
    @prop({ type: String, transform: csv }) tags!: string[];
    // after
    const csv = { fromAttribute: (v: string | null) => (v ? v.split(',') : []) } satisfies PropTransform<string[]>;
    @prop({ type: String, transform: csv }) tags!: string[];
    ```

    **Breaking:** a field typed by a type parameter of the host class, such as `value: V` on `class Select<V extends string>`, fits no constant because TypeScript cannot resolve its type there. On `@attr`, drop `type: String`, which reads a present attribute the same way; an absent one reads `undefined`, or the `defaultValue`, instead of `''`. On `@prop`, pass a parser that keeps the raw value:

    ```ts
    // before: compiled
    @prop({ type: String }) value!: V;
    @attr({ type: String }) label!: V;
    // after
    @prop({ type: String, transform: { fromAttribute: (v) => v as V } }) value!: V;
    @attr() label!: V;
    ```

    An explicit generic is checked against `type` in both decorator modes: `@prop<string>({ type: Number })` no longer compiles. Under legacy decorators without an explicit generic, `type` is not checked.

    A failed check reports `No overload matches this call`. A `type` mismatch names the two constructors, such as `Type 'NumberConstructor' is missing the following properties from type 'StringConstructor'`; on a union field the expected type is `never`.

- [#341](https://github.com/ecopages/radiant/pull/341) [`e2fbfed`](https://github.com/ecopages/radiant/commit/e2fbfedd7b3e9847228ed699061e7c27da8b92d3) Thanks [@andeeplus](https://github.com/andeeplus)! - `@prop`, `@attr` and `@signal` take their value type from the declared field. Under standard decorators, the options that carry a value (`defaultValue`, `transform`, `converter`, `initial`, `source`) are checked against the field, as `@bindTo`'s `map` already was, so these need no explicit generic any more:

    ```ts
    @attr({ defaultValue: 'a' }) mode!: 'a' | 'b';
    @signal({ initial: 'a' }) mode!: WritableSignal<'a' | 'b'>;
    @signal({ initial: [] }) items!: WritableSignal<string[]>;
    ```

    The `type` constant is checked against the field as well, as described for the `type` constant on `@prop` and `@attr`.

    **Breaking:** a field whose type disagrees with a value-carrying option compiled before and held a value of another type at runtime. Make the field type match the value the decorator writes:

    ```ts
    // before: compiled, but `count` holds a number
    @prop({ type: Number, defaultValue: 0 }) count!: string;
    // after
    @prop({ type: Number, defaultValue: 0 }) count!: number;
    ```

    **Breaking, legacy decorators (`experimentalDecorators`):** legacy decorators never receive the field type, so nothing is checked against the field, and the value type of `@prop`, `@signal` and `@attr` with `type` or a parser is no longer inferred from the options: it is `unknown` unless passed explicitly. A callback that uses the value needs the type:

    ```ts
    // before: compiled, `v` was inferred as number from defaultValue
    @prop({ type: Number, defaultValue: 0, transform: { toAttribute: (v) => v.toFixed() } }) count = 0;
    // after
    @prop<number>({ type: Number, defaultValue: 0, transform: { toAttribute: (v) => v.toFixed() } }) count = 0;
    ```

    An explicit generic on `@prop` or `@attr` has to name the whole field type, `undefined` included. On `count?: number`, `@prop<number>(...)` compiled before and now fails; write `@prop<number | undefined>(...)`.

    A failed `@attr` check names the option and field types, such as `Type 'number' is not assignable to type 'string'`. `@signal(options)` reports the option error plus `Unable to resolve signature of property decorator`. `@signal` no longer throws a `TypeError` when called with a target that does not match, which only a call that bypasses the types can do.

### Patch Changes

- [#362](https://github.com/ecopages/radiant/pull/362) [`965f3ff`](https://github.com/ecopages/radiant/commit/965f3ff94e73e437f09082bd6bcaa69457e30127) Thanks [@andeeplus](https://github.com/andeeplus)! - Export the helper types that decorator results are made of. A library that exports a shared decorator needs them to compile with `declaration: true`; without them TypeScript reports `TS2883` or `TS4023`:

    ```ts
    export const count = prop({ type: Number, defaultValue: 0 });
    export const onClick = onEvent({ type: 'click' });
    export const debounced = debounce(300);
    export const watch = onUpdated('count');
    ```

    From `@ecopages/radiant`: `ValueFieldDecorator`, `BoundedFieldDecorator`, `ReactivePropHost`, `QueryDecoratorHost`, `ReactiveAttributeHostLike`, `ReactiveHostLike` and `BindToHost` for field decorators, and `Method` and `UpdatedHost` for method decorators. From `@ecopages/radiant/context`: `ContextHostLike` and `ContextUpdateMethod`.

- [#358](https://github.com/ecopages/radiant/pull/358) [`2d5caa5`](https://github.com/ecopages/radiant/commit/2d5caa52eded75d05b4b34e66f20b86137a8ec97) Thanks [@andeeplus](https://github.com/andeeplus)! - `@prop` and `@attr` accept `defaultValue: null`, and skip the check of `defaultValue` against `type` when a parser is given, `transform.fromAttribute` on `@prop` or `converter.fromAttribute` on `@attr`, because the parser owns the value type. Both used to throw, `@prop` when the class loaded and `@attr` when the attribute was installed. A default that does not fit `type` without a parser still throws.

    ```ts
    @prop({ type: Number, defaultValue: null }) count!: number | null;
    ```

    An absent attribute reads `null` on an `@attr` with `type` and `defaultValue: null`.

- Updated dependencies []:
    - @ecopages/jsx@0.5.0
    - @ecopages/signals@0.5.0

## 0.4.0

### Minor Changes

- [#326](https://github.com/ecopages/radiant/pull/326) [`375b200`](https://github.com/ecopages/radiant/commit/375b20007b1a93778e1f907838e6365881420260) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RadiantElement#isServerRendered`, a supported signal that a host was first connected from markup that hydrate-mode SSR produced. Hydrate-mode SSR now stamps every host it serializes with a `data-radiant-ssr` attribute, which the host reads once at first connect and then removes, as hydration markers are.

    `hasHydrationMarkers` cannot answer this: it only finds markers where a view has bindings, and the JSX children of a custom element carry none. A host that adopts server-rendered content, such as light-DOM children its parent view authored, should check `isServerRendered` instead. The stamp name is exported as `SERVER_RENDERED_HOST_ATTRIBUTE` for integrators that write the host tag around `renderViewToString`. Plain-mode hosts are not stamped. Exact-match assertions on hydrate-mode host tags need `data-radiant-ssr` added.

### Patch Changes

- [#320](https://github.com/ecopages/radiant/pull/320) [`33f9c54`](https://github.com/ecopages/radiant/commit/33f9c549f4bb23c5c6dcd8efc98d4f070a8ce88d) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix two SSR minimal-DOM parsing bugs. Markup-like strings inside `script` and `style` (such as `"<div>"`) no longer open tags and swallow the rest of the parent element, and `textContent` of parsed HTML no longer leaks attribute text after a `>` in an attribute value.

- [#320](https://github.com/ecopages/radiant/pull/320) [`3f137ca`](https://github.com/ecopages/radiant/commit/3f137caf6c7418c4b105c45a23422c5a44f70fcb) Thanks [@andeeplus](https://github.com/andeeplus)! - Harden the SSR minimal DOM serializer. Serializing a tree after a mutation no longer takes time exponential in its depth, parsed text is only written back from its source while that source still means the same thing, and self-closing custom elements nested in parsed markup serialize with an explicit close tag so browsers re-parse the same tree.

- [#320](https://github.com/ecopages/radiant/pull/320) [`dc5b87f`](https://github.com/ecopages/radiant/commit/dc5b87f6f5d4b2275cff0eb2dd9b4904f0321107) Thanks [@andeeplus](https://github.com/andeeplus)! - The SSR minimal DOM now parses conforming HTML the way browsers do:

    - **Character references:** decoded from the full WHATWG table, including legacy references without a semicolon, the attribute exception, and the C1 remap.
    - **Comments:** they are real comment nodes, and bogus comments and `<!doctype>` follow the spec.
    - **`textarea` and `title`:** their content is text.
    - **Newlines:** CRLF becomes LF, and the newline after `<pre>` is dropped on parse and restored on serialize.
    - **Plain `<`:** a `<` that cannot start a tag is text.
    - **Duplicate attributes:** the first one wins.
    - **`insertAdjacentHTML`:** it honors its position argument. `insertBefore` is added.

- [#320](https://github.com/ecopages/radiant/pull/320) [`e5b9ff6`](https://github.com/ecopages/radiant/commit/e5b9ff62ac3ed1eba201d08e8054a12142d045c2) Thanks [@andeeplus](https://github.com/andeeplus)! - The SSR minimal DOM gains the node-traversal and node-editing APIs that component code reads: `prepend`, `before`, `after`, `replaceWith`, `remove`, `firstChild`, `lastChild`, `nextSibling`, `previousSibling`, the `*ElementChild` / `*ElementSibling` accessors, `childElementCount`, `document.createComment` and `document.createElementNS`.

    The DOM-detection probe no longer reads accessors on an object that is not an element. Real engines reject that read with "Illegal invocation", so SSR setup now works when it runs inside a browser.

- [#320](https://github.com/ecopages/radiant/pull/320) [`0121714`](https://github.com/ecopages/radiant/commit/0121714d5e3358e65256c5231cd614bd8ab81c60) Thanks [@andeeplus](https://github.com/andeeplus)! - Slot projection payloads no longer include the data of comment nodes. The payload is turned into markup on the client, and comment data was written into it unescaped.

- [#320](https://github.com/ecopages/radiant/pull/320) [`dad8379`](https://github.com/ecopages/radiant/commit/dad8379fae51087328da8946e6a0c53bdb55f724) Thanks [@andeeplus](https://github.com/andeeplus)! - Server-rendered Radiant hosts now receive their JSX children as light-DOM nodes rather than an HTML string that the minimal DOM parses back. Text and attribute values are never escaped and re-parsed, and `<style>` children keep their CSS (the string path escaped `>` and `&` inside it).

    New in jsx:

    - **`renderServerLightDom(value, ownerDocument)`** is exported from `@ecopages/jsx/server`.
    - **Text-only element helpers** for `script`, `style`, `textarea` and `title` now live in a DOM-free module that the server and the client share.

- [#320](https://github.com/ecopages/radiant/pull/320) [`4bf5a10`](https://github.com/ecopages/radiant/commit/4bf5a10a96e2c72ffb21714b5442516eb86baf7d) Thanks [@andeeplus](https://github.com/andeeplus)! - Context consumers passed as JSX children of a provider host now resolve that provider during SSR, where they used to render their fallback.

    - **jsx:** `withServerCustomElementRenderHook` takes an `ownsChildren` option. With it, the hook context's `applyChildren()` lets the framework choose when the children serialize; `context.children` holds the raw JSX.
    - **Radiant:** the bridge uses this to apply a host's children inside its context providers.

    Hooks registered without the option behave as before.

- [#320](https://github.com/ecopages/radiant/pull/320) [`2f53f5b`](https://github.com/ecopages/radiant/commit/2f53f5b1c67ae9ae52092b75fb30bb84acdb0234) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix SSR double-escaping of HTML entities. The minimal DOM now decodes entities in parsed text and attribute values, so `&amp;` inside a custom element no longer renders as `&amp;amp;` and JSON in `data-*` attributes and slot projection payloads survives hydration. Parsed HTML now serializes exactly as written until it is mutated, so entities the decoder does not know (such as `&euro;`) are kept too. `setAttribute` and child insertion on a parsed element no longer drop its children, and `script` / `style` content is never escaped.
- Updated dependencies [[`c9cc095`](https://github.com/ecopages/radiant/commit/c9cc095366e09d0251684a290d049f68f4c75369), [`dad8379`](https://github.com/ecopages/radiant/commit/dad8379fae51087328da8946e6a0c53bdb55f724), [`4bf5a10`](https://github.com/ecopages/radiant/commit/4bf5a10a96e2c72ffb21714b5442516eb86baf7d), [`6ff24ce`](https://github.com/ecopages/radiant/commit/6ff24cee309429cf2332d8be6e95c9a73ea194d1)]:
    - @ecopages/jsx@0.4.0
    - @ecopages/signals@0.4.0

## 0.3.0

First stable of the light-DOM platform. Custom elements render into authored light DOM, host state is signals-backed, and SSR keeps the JSX server entry off the client.

### Breaking Changes

- Light DOM only: `renderRootMode` and the `scope` option on `@query`, `@onEvent`, `createQuery`, and `createEventListener` are gone.
- `RadiantElement` and `RadiantController` no longer expose `notifyUpdate`, `getReactiveBinding` (use `bind`), `registerPostSyncCallback`, `registerUpdatedCallback`, `registerContextProvider`, `registerHydrationBinding`, `getContextProviders`, `getHydrationBindings`, `getSsrContextProviders`, `getSsrHydrationBindings`, `flushPostSyncCallbacks`, or `registerEventEmitter`. Decorators and SSR adapters use `REACTIVE_HOST`.
- Removed `trackReactiveRead`, `registerReactiveDependencyReader`, and the exported `ReactiveField` type. Use `createReactiveField` / `@state`. Host members are `State`; tracking is `State.get()`.
- Removed the legacy internal-state and property decorator aliases. Use `@state` and `@prop(...)`.
- SSR boot is `@ecopages/radiant/server/install-ssr-runtime`. Deep imports of `install-ssr-scope-adapters` and `withForcedServerCustomElementRendering` are gone.
- Removed `@ecopages/radiant/core/reactive-jsx-value` and `@ecopages/radiant/tools/render-jsx-template`. `@ecopages/radiant/server/radiant-element-ssr-bridge` is a deprecated alias of `radiant-element-ssr`.
- `render-component` no longer ships fragment HTTP header constants or header-builder helpers.

| Old                                                               | Use instead                                        |
| ----------------------------------------------------------------- | -------------------------------------------------- |
| `install-ssr-scope-adapters`                                      | `@ecopages/radiant/server/install-ssr-runtime`     |
| `bindReactiveValue` / `@ecopages/radiant/core/reactive-jsx-value` | `this.bind(...)` / `this.$.key`                    |
| `@ecopages/radiant/tools/render-jsx-template`                     | `@ecopages/jsx` `render(...)` or `renderComponent` |
| `@ecopages/radiant/server/radiant-element-ssr-bridge` (new code)  | `@ecopages/radiant/server/radiant-element-ssr`     |

### Minor Changes

- [#65](https://github.com/ecopages/radiant/pull/65) [`ba60c0a`](https://github.com/ecopages/radiant/commit/ba60c0a4336d47ede31d6540c4fb15fcc284733a) Thanks [@andeeplus](https://github.com/andeeplus)! - Move SSR ambient render state to Node `AsyncLocalStorage` and keep client bundles free of the JSX server entry. Import `@ecopages/radiant/server/install-ssr-runtime` before rendering hosts outside the browser. Bundlers must resolve a single `@ecopages/*` instance.

- [#60](https://github.com/ecopages/radiant/pull/60) [`017f705`](https://github.com/ecopages/radiant/commit/017f70500dbf86d0e8912e8840f8775a7eada9c4) Thanks [@andeeplus](https://github.com/andeeplus)! - Back reactive host members with `@ecopages/signals` `State`, and wire JSX derived bindings through `computed`. `@ecopages/signals` is a direct dependency. Legacy `@state` / `@prop` register `State` during post-construction. `createReactiveMember`, `registerReactiveMember`, and `getReactiveMember` support advanced host integrations.

- [#226](https://github.com/ecopages/radiant/pull/226) [`a68c13a`](https://github.com/ecopages/radiant/commit/a68c13ad59c80b88d4792fc58eeb76f992de09f8) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `@bindTo` to copy a reactive field onto the host or a `data-ref` / selector descendant without a `render()` tree.

    **@ecopages/radiant**

    - `@bindTo(target)` or `@bindTo(target[])` writes `attr`, `bool`, `prop`, or `text` (optional `invert` / `map`). Omit `ref` and `selector` to patch the host (`this` / `this.element`).
    - Flushes after attribute catch-up and the initial hydrate/update, before `onConnected()`, including on reconnect. Missing nodes and non-reactive fields are skipped.
    - A target with zero or several write kinds, or both `ref` and `selector`, throws when the decorator is applied.
    - Events stay `@onEvent`; procedures and derived state stay `@onUpdated`. Import from `@ecopages/radiant` or `@ecopages/radiant/decorators/bind-to`.

- [#278](https://github.com/ecopages/radiant/pull/278) [`0f56507`](https://github.com/ecopages/radiant/commit/0f565075d056e7dca32ab525be2460c683cff6dd) Thanks [@andeeplus](https://github.com/andeeplus)! - Serialize false-default booleans as HTML presence on SSR and the client. Booleans that default to `true` still emit `"true"` / `"false"` so an explicit false survives upgrade.

- [#287](https://github.com/ecopages/radiant/pull/287) [`86cafb6`](https://github.com/ecopages/radiant/commit/86cafb674cd14daaf43389b8357e7073a53fd056) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `FormAssociatedElement` for custom elements that list on native `FormData`. Import it from `@ecopages/radiant/form-associated-element`; subclasses supply `formValue()` and `restoreFormState()`, and the base owns `name`, `disabled`, fieldset disability, reset, and `setFormValue()`. An explicit `defaultValue: undefined` on `@prop` stays `undefined` instead of falling back to the type default (`0` for `Number`).

- [#278](https://github.com/ecopages/radiant/pull/278) [`98646b9`](https://github.com/ecopages/radiant/commit/98646b99034500d7ccf67e373baf23b615fee7cb) Thanks [@andeeplus](https://github.com/andeeplus)! - Remove shadow render mode: `renderRootMode` and the `scope` option on `@query`, `@onEvent`, `createQuery`, and `createEventListener` are gone. Radiant renders into light DOM only.

- [#168](https://github.com/ecopages/radiant/pull/168) [`0b8bb9e`](https://github.com/ecopages/radiant/commit/0b8bb9ed513f95b557d9f24fcd45cbad5b0a6c76) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `protected onConnected()` on `RadiantElement` for post-catch-up connect work. Override it instead of `connectedCallback` + `queueMicrotask(sync)` so authored attributes and the initial hydrate/update are visible; it runs on every connection.

    **@ecopages/radiant**

    - `onConnected()` fires after first-connect attribute catch-up and, when `render()` is overridden, after the initial hydrate/update. Rebuild work torn down in `disconnectedCallback` here; guard once-only bootstrapping with an explicit flag.
    - This is not `registerConnectedCallback()`, which still runs synchronously at the start of `connectedCallback`.

- [#287](https://github.com/ecopages/radiant/pull/287) [`74cebba`](https://github.com/ecopages/radiant/commit/74cebba03780009d80e9963f7b6882486b9a18a4) Thanks [@andeeplus](https://github.com/andeeplus)! - Harden the update cycle and keep framework plumbing off the public host API.

    - A removed host no longer stays subscribed to a shared `@signal` source, and server rendering no longer adds subscribers to one. Changes made while a host is detached still run `@onUpdated` once when it reconnects.
    - `updateComplete` rejects when an `@onUpdated` callback, render, or `updated()` throws, and the next cycle no longer receives the failed cycle's changes.
    - `update()` runs the update cycle on every host, so hosts without `render()` can flush `@onUpdated` and `updated()` synchronously.
    - Legacy decorators no longer run `@onUpdated` for a `@state` initializer on first connect, matching standard decorators.
    - `RadiantElement` and `RadiantController` no longer expose `notifyUpdate`, `getReactiveBinding` (use `bind`), `registerPostSyncCallback`, `registerUpdatedCallback`, `registerContextProvider`, `registerHydrationBinding`, `getContextProviders`, `getHydrationBindings`, `getSsrContextProviders`, `getSsrHydrationBindings`, `flushPostSyncCallbacks`, or `registerEventEmitter`. Decorators and SSR adapters reach that plumbing through `REACTIVE_HOST`.

- [#278](https://github.com/ecopages/radiant/pull/278) [`8006f98`](https://github.com/ecopages/radiant/commit/8006f98f45dc5559ea928d767b3cc54743f33828) Thanks [@andeeplus](https://github.com/andeeplus)! - Batch `@onUpdated` into one update cycle per host, and keep a property write made before first-connect sync from being replaced by the authored attribute.

    - `@onUpdated` runs once per cycle for the members it watches, before the render commits. `updated(changed)` runs after the commit. `updateComplete` resolves when the cycle finishes, including the first connect render.
    - A property assigned before upgrade, or through its accessor before the connect sync, wins over the authored attribute.

### Patch Changes

- [#198](https://github.com/ecopages/radiant/pull/198) [`9742d57`](https://github.com/ecopages/radiant/commit/9742d57d406d822c149a877ec1c0bed06b13ddc6) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop the SSR light-DOM shim from recursing through `CSS.escape`, and make delegated `subscribeEvent(...)` matching ancestor-aware like `@onEvent`. Client ref selectors use native `CSS.escape`.

- [#244](https://github.com/ecopages/radiant/pull/244) [`60abe6d`](https://github.com/ecopages/radiant/commit/60abe6d3f15b98f6bcab5b0088b8f2e7e2431e6d) Thanks [@andeeplus](https://github.com/andeeplus)! - Warn in dev when a delegated `@onEvent` subscribes to a non-bubbling event.

    **@ecopages/radiant**

    - Delegated `selector` / `ref` listeners attach on the host in the bubble phase, so `focus`, `blur`, `mouseenter`, and `mouseleave` never reach them. Registering one without `options: { capture: true }` now logs a dev warning suggesting the bubbling twin (`focusin`, `focusout`, `mouseover`, `mouseout`).
    - `onEvent` event names now autocomplete bubbling event names while still accepting custom event strings; the union is exported as `DelegatedEventType`.

- [#239](https://github.com/ecopages/radiant/pull/239) [`c551ecf`](https://github.com/ecopages/radiant/commit/c551ecf17aa743055e11f1c4ffc51fc923e9d2bd) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep inherited decorator setup, reactive prop metadata, event subscriptions, and context updates isolated so subclassing and overlapping listeners no longer multiply or skip work.

- [#230](https://github.com/ecopages/radiant/pull/230) [`9f1419b`](https://github.com/ecopages/radiant/commit/9f1419b8c2c80522f67f2e9b1eaf6531f0e8d9b3) Thanks [@andeeplus](https://github.com/andeeplus)! - Reflect the normalized property value when a synchronous update callback changes an assignment.

- [#217](https://github.com/ecopages/radiant/pull/217) [`a960b90`](https://github.com/ecopages/radiant/commit/a960b90220221bf34b792cdd57abb0941f0ee9de) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep an authored `value` through custom-element first-connect. A property assigned before upgrade, or an attribute set before first connect, is no longer replaced by an empty reflected `defaultValue`.

- [#234](https://github.com/ecopages/radiant/pull/234) [`74bc685`](https://github.com/ecopages/radiant/commit/74bc68577bdd5b61a8d9689cbedc774b3bfc4608) Thanks [@andeeplus](https://github.com/andeeplus)! - Add optional `transform` to `@prop` for custom attribute ↔ property conversion, including `fromProperty` normalization on JS writes and omission of reflected attributes when `toAttribute` returns null or an empty string.

- [#294](https://github.com/ecopages/radiant/pull/294) [`6213258`](https://github.com/ecopages/radiant/commit/621325874450fc8892b78f91ec381c94d19e0c01) Thanks [@andeeplus](https://github.com/andeeplus)! - Preserve assigned empty strings and arrays when reflected attributes are omitted, instead of feeding the attribute removal back into the property.

- [#259](https://github.com/ecopages/radiant/pull/259) [`ac0c874`](https://github.com/ecopages/radiant/commit/ac0c87487de99b1239968e015887f9d9a40745d1) Thanks [@andeeplus](https://github.com/andeeplus)! - Flush post-sync callbacks during custom-element SSR so `@bindTo` copies reactive fields onto light-DOM targets before serialization.

- [#259](https://github.com/ecopages/radiant/pull/259) [`5327ee5`](https://github.com/ecopages/radiant/commit/5327ee5e0bda108dbea6591ff1cb962cdb0064cc) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop leftover `</div>` text from appearing next to date fields during SSR. Void inputs no longer serialize as `</input>`, and the HTML tokenizer matches element bounds with a tag-name stack so stray void closing tags do not split ancestor wrappers. Stack walks skip eager `innerHtml` extraction so boundary scans stay linear.

- [#294](https://github.com/ecopages/radiant/pull/294) [`6213258`](https://github.com/ecopages/radiant/commit/621325874450fc8892b78f91ec381c94d19e0c01) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop failed update cycles from running changes or renders that a throwing callback queued, including self-updaters that reach the cycle limit.

- Removing a reflected boolean attribute now sets the property to `false`, not `null`.
- Restored automatic `observedAttributes` registration for `@prop` so attribute ↔ property sync works without a manual `static observedAttributes`.
- Fixed light-DOM slot projection dropping assigned nodes when they move under an inner render wrapper.

- Updated dependencies:
    - `@ecopages/jsx@0.3.0`
    - `@ecopages/signals@0.3.0`

## 0.2.0

### Minor Changes

- [#37](https://github.com/ecopages/radiant/pull/37) [`bf7d904`](https://github.com/ecopages/radiant/commit/bf7d9045b5c0ab06e8c111ff2a97e4ab6a278ab7) Thanks [@andeeplus](https://github.com/andeeplus)! - This update introduce the possibility to use stage 3 decorators. This refactor changed the RadiantElement class to be more concise and organised.

## 0.1.8

### Patch Changes

- [`dd0689c`](https://github.com/ecopages/radiant/commit/dd0689c36181be128d393c37e014396373ffda16) - Added @bound decorator to simplify the binding of methods that runs in untracked events

## 0.1.7

### Patch Changes

- [`1504dff`](https://github.com/ecopages/radiant/commit/1504dffb70da7dfd955faf61ea45f03b2427803b) - - Changed the way hydration on context occurs to follow the best practices for web components. Now the hydration data is not passed anymore as an attribute but using a script tag of type json with a `data-hydration` attribute.
    - Refactored `stringifyAttribute` to `stringifyTyped` for better clarity and flexibility. Updated the function to handle both JSON stringification and type preservation based on generic parameters. Now it is possible to return both the type (for jsx usage on atribute) or a string (i.e. for context hydration)

## 0.1.6

### Patch Changes

- [#31](https://github.com/ecopages/radiant/pull/31) [`1af1051`](https://github.com/ecopages/radiant/commit/1af1051af5f119e92690b3aa6a653075faddbc03) Thanks [@andeeplus](https://github.com/andeeplus)! - - added propertyConfigMap and updatesRegistry to keep a more detailed overview of the element.
    - Removed the prefixed property and just kept the base one to simplify the code in the legacy prop decorator alias
    - Added observedAttributes to keep track of the dom changes happening via setAttribute

## 0.1.5

### Patch Changes

- [#28](https://github.com/ecopages/radiant/pull/28) [`e6e083f`](https://github.com/ecopages/radiant/commit/e6e083fe6cdb0c021bf435f2e312c0d892c4867f) Thanks [@andeeplus](https://github.com/andeeplus)! - Added debounce decorator

- [#27](https://github.com/ecopages/radiant/pull/27) [`33434fd`](https://github.com/ecopages/radiant/commit/33434fd54342e99670c852709dd9546be13f3f71) Thanks [@andeeplus](https://github.com/andeeplus)! - Added the possibility to listen for window and document events using the onEvent decorator

## 0.1.4

### Patch Changes

- [#21](https://github.com/ecopages/radiant/pull/21) [`de834a6`](https://github.com/ecopages/radiant/commit/de834a6692da41f5c671abeb16ddc325367aca7e) Thanks [@andeeplus](https://github.com/andeeplus)! - Improved type control on the legacy prop decorator alias

## 0.1.3

### Patch Changes

- [#19](https://github.com/ecopages/radiant/pull/19) [`023e09c`](https://github.com/ecopages/radiant/commit/023e09c48ef4b8d0a34864c847475abf926baace) Thanks [@andeeplus](https://github.com/andeeplus)! - added defaultValue support to the legacy prop decorator alias and improved attribute readers

## 0.1.2

### Patch Changes

- [#16](https://github.com/ecopages/radiant/pull/16) [`aeff3d8`](https://github.com/ecopages/radiant/commit/aeff3d827f59c326d130926e14c7060304e99852) Thanks [@andeeplus](https://github.com/andeeplus)! - Enhanced the @event decorator to ensure uniqueness of EventEmitter instances per class field by utilizing Symbol for keys, improving event handling isolation and configuration specificity.

## 0.1.1

### Patch Changes

- [#13](https://github.com/ecopages/radiant/pull/13) [`b1f6fe2`](https://github.com/ecopages/radiant/commit/b1f6fe27f61e4451f66dc2e188d5b6dfabc27d73) Thanks [@andeeplus](https://github.com/andeeplus)! - Updated query decorator logic and added playground to test it in a realenvironment, esbuild now can bundle the lib properly

## 0.1.0

### Minor Changes

- [#7](https://github.com/ecopages/radiant/pull/7) [`da5a521`](https://github.com/ecopages/radiant/commit/da5a52132d1fe3bc198d3d654dbf927c4fc676d2) Thanks [@andeeplus](https://github.com/andeeplus)! - This update prepares the package for public release. It includes necessary configurations and optimizations to ensure the package is ready for distribution.
