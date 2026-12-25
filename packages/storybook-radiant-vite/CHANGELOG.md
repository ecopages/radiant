# @ecopages/storybook-radiant-vite

## 0.2.7

### Patch Changes

- Updated dependencies [[`8b5cfed`](https://github.com/ecopages/radiant/commit/8b5cfed6fbbb59502f8ac2a81f0dcb8d1c84ae5d), [`6cd8966`](https://github.com/ecopages/radiant/commit/6cd8966a9ec3126bc351dede83f44e1f938a9105), [`e7065cd`](https://github.com/ecopages/radiant/commit/e7065cdf4e5965bcd8084bc93014c84af8bcc60a), [`dde6f0a`](https://github.com/ecopages/radiant/commit/dde6f0aefd1d0e3df506184fc45103f558b1a963), [`b471c88`](https://github.com/ecopages/radiant/commit/b471c8880208301ec6889b58b7b69a771416b634), [`5eca1c3`](https://github.com/ecopages/radiant/commit/5eca1c3d5ddc3cb3843d98334708319b6a29a6b6), [`cfa6a65`](https://github.com/ecopages/radiant/commit/cfa6a655d83cc1ca2dfea9b6633d3d02ce3f1a8f)]:
    - @ecopages/jsx@0.17.0
    - @ecopages/vite-plugin-radiant@0.2.7
    - @ecopages/radiant@0.17.0
    - @ecopages/signals@0.17.0

## 0.2.6

### Patch Changes

- [#898](https://github.com/ecopages/radiant/pull/898) [`d3ed188`](https://github.com/ecopages/radiant/commit/d3ed188d91d852a0a1931a40c9acd26bbd0ba91b) Thanks [@serberci](https://github.com/serberci)! - An `ssr-hydrate` or `ssr-static` story now renders on the server under `@storybook/addon-vitest`. The addon's `storybookTest()` plugin turns each story module into a test file that imports `vitest`, and the SSR middleware loaded that rewritten module, so the server render failed (`ReferenceError: exports is not defined` in `expect-type`, or `customEqualityTesters` of `undefined`) and the play function found an empty canvas. The middleware now loads a story module, and any story module it imports, as `<path>?radiant-ssr-story`, which story globs that end in the file extension do not match, so the server evaluates the story as authored while the browser still runs it as a test.

- [#919](https://github.com/ecopages/radiant/pull/919) [`0a604bd`](https://github.com/ecopages/radiant/commit/0a604bddd1890ae1425a9fd6eaf6bc50cac0f6fb) Thanks [@andeeplus](https://github.com/andeeplus)! - Declare `engines.node` `>=22.12.0`, the version the README already requires, so package managers warn on an older Node.

- [#912](https://github.com/ecopages/radiant/pull/912) [`94bb710`](https://github.com/ecopages/radiant/commit/94bb710b8f9a187a7047d1bd48f970810007797b) Thanks [@andeeplus](https://github.com/andeeplus)! - Start Storybook with only the required peers installed. Importing `@ecopages/vite-plugin-radiant` no longer needs `nitro`, and `@ecopages/storybook-radiant-vite` now depends on the Babel packages its decorator lowering uses. `radiant({ decorators: 'babel' })` also resolves its Babel plugins from the plugin package, so it no longer fails with `Cannot find package '@babel/plugin-syntax-typescript'` when the project cannot resolve them itself, as under pnpm without its `.bin` shim.

- [#916](https://github.com/ecopages/radiant/pull/916) [`7ad985b`](https://github.com/ecopages/radiant/commit/7ad985b2a3192c4c23f4d883802ed4a66f1bdcca) Thanks [@andeeplus](https://github.com/andeeplus)! - `ssr-hydrate` and `ssr-static` stories now render under a strict `node_modules` layout, such as pnpm's, without `@ecopages/vite-plugin-radiant` as a direct dependency. The main entry of the plugin now type-checks with `skipLibCheck: false` when `nitro` is not installed, and `engines` states the Node versions its Vite peer runs on, `^20.19.0 || >=22.12.0`, in place of `>=18`.
- Updated dependencies [[`7b34619`](https://github.com/ecopages/radiant/commit/7b3461964efd9c968b1b945e441e22bfeccffbb9), [`94bb710`](https://github.com/ecopages/radiant/commit/94bb710b8f9a187a7047d1bd48f970810007797b), [`7ad985b`](https://github.com/ecopages/radiant/commit/7ad985b2a3192c4c23f4d883802ed4a66f1bdcca), [`36c1e67`](https://github.com/ecopages/radiant/commit/36c1e67bee946cdf1c6a712d2d83419a1d9b3d3f)]:
    - @ecopages/vite-plugin-radiant@0.2.6
    - @ecopages/jsx@0.15.3
    - @ecopages/radiant@0.15.3
    - @ecopages/signals@0.15.3

## 0.2.5

### Patch Changes

- Updated dependencies [[`2a33a2c`](https://github.com/ecopages/radiant/commit/2a33a2c20614c8fd247bb7b4b410cf5a834600b3), [`3bd6c7c`](https://github.com/ecopages/radiant/commit/3bd6c7c8453c04fa3ab60ea3b5ca9ffe12f52d69), [`d99d166`](https://github.com/ecopages/radiant/commit/d99d166c2ba4158b7b941656d4b54843f1cfdc64), [`86c93e6`](https://github.com/ecopages/radiant/commit/86c93e6287d1dd103bdd22baf9e3d4dec3e14be5), [`47b99de`](https://github.com/ecopages/radiant/commit/47b99de48a52470f6dbc6d2231da2dd4e4ecf6b9)]:
    - @ecopages/radiant@0.12.0
    - @ecopages/jsx@0.12.0
    - @ecopages/vite-plugin-radiant@0.2.5
    - @ecopages/signals@0.12.0

## 0.2.4

### Patch Changes

- [#771](https://github.com/ecopages/radiant/pull/771) [`e7eab07`](https://github.com/ecopages/radiant/commit/e7eab07b4aac4911ebf87776027a031a1f32336f) Thanks [@andeeplus](https://github.com/andeeplus)! - Publish one file per source module so bundlers can tree-shake Radiant, JSX and Signals, and ship the JSX renderer only to apps that use JSX.

    - The dists are built with Rolldown `preserveModules` and keep `@__PURE__` annotations. `@ecopages/jsx` now declares `sideEffects`. Importing one decorator from `@ecopages/radiant` costs about 3 kB, not about 84 kB.
    - Radiant no longer imports the JSX DOM renderer. `@ecopages/jsx` installs it when `@ecopages/jsx/jsx-runtime` loads and on the first `jsx()` call, and Radiant reads it through `getDomRenderer()`, so existing apps need no changes. An element without a JSX view no longer bundles the renderer: the js-framework-benchmark `radiant` app drops from 92 kB to 47 kB. Without the renderer, a view that returns a plain value or a DOM node still renders; any other non-JSX view needs `import '@ecopages/jsx/jsx-runtime'` once, and `render()` throws an error naming it otherwise.
    - `ContextEventsTypes` from `@ecopages/radiant/context` is a constant object instead of a TypeScript `enum`. Values and the `ContextEventsTypes` type are unchanged; a member used as a type, such as `ContextEventsTypes.PROVIDER`, becomes `typeof ContextEventsTypes.PROVIDER`.
    - `@onEvent({ ref })` builds its part selector once per listener instead of on every event.
    - The Storybook SSR style walk in `@ecopages/storybook-radiant-vite` stops at modules it has already visited. An import cycle, which per-module packages can contain, made it recurse until the stack overflowed.

- Updated dependencies [[`e7eab07`](https://github.com/ecopages/radiant/commit/e7eab07b4aac4911ebf87776027a031a1f32336f)]:
    - @ecopages/radiant@0.11.2
    - @ecopages/jsx@0.11.2
    - @ecopages/signals@0.11.2
    - @ecopages/vite-plugin-radiant@0.2.4

## 0.2.3

### Patch Changes

- [#738](https://github.com/ecopages/radiant/pull/738) [`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd) Thanks [@andeeplus](https://github.com/andeeplus)! - Published type declarations now use explicit file extensions on relative imports, so TypeScript projects on `moduleResolution` `node16` or `nodenext` resolve the packages' types.
- Updated dependencies [[`a5aca39`](https://github.com/ecopages/radiant/commit/a5aca39abf138870d9642d7b1996d5c2fca643d1), [`075da44`](https://github.com/ecopages/radiant/commit/075da444e9d2d903b2100f99cc294c27cc0e5d1b), [`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd), [`4bfd993`](https://github.com/ecopages/radiant/commit/4bfd993d735b3f29aeb4fe37840ba01a174954b0), [`cb85c93`](https://github.com/ecopages/radiant/commit/cb85c93eac1732f30f82c4b5cb83d56e187bb8a0), [`ed3c7f0`](https://github.com/ecopages/radiant/commit/ed3c7f0f2718ae26cf32403333a0bf129587ed32), [`c8239ff`](https://github.com/ecopages/radiant/commit/c8239ff1b73b5fa740b8cdf6479c3af6259a71ab), [`175124f`](https://github.com/ecopages/radiant/commit/175124f3c59a0cb12caa0f35d9d4ae5b9588aa79), [`1052bcc`](https://github.com/ecopages/radiant/commit/1052bcc9312db7490ee264f5ca303a4c6912044a), [`45d2dbb`](https://github.com/ecopages/radiant/commit/45d2dbbad4e2c4c7028afd74d4edfac7e03df8a4)]:
    - @ecopages/jsx@0.10.0
    - @ecopages/radiant@0.10.0
    - @ecopages/signals@0.10.0
    - @ecopages/vite-plugin-radiant@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies [[`2abd106`](https://github.com/ecopages/radiant/commit/2abd106079f005b388d49337da87118e5f51dabe), [`4e8cc2d`](https://github.com/ecopages/radiant/commit/4e8cc2de239ff9fc433e5086eec073bedcbe4a61)]:
    - @ecopages/radiant@0.8.1
    - @ecopages/vite-plugin-radiant@0.2.2
    - @ecopages/jsx@0.8.1
    - @ecopages/signals@0.8.1

## 0.2.1

### Patch Changes

- [#589](https://github.com/ecopages/radiant/pull/589) [`cfc3762`](https://github.com/ecopages/radiant/commit/cfc3762102af8191c640b793d9ffd130a45b6031) Thanks [@andeeplus](https://github.com/andeeplus)! - Render SSR stories whose `meta.component` is a custom-element constructor and that have no `render`. The server and the hydrated preview rendered such a story by calling the class as a function, which threw `Class constructor ... cannot be invoked without 'new'`; they now render its host element with the story args, as the client render does.
- Updated dependencies [[`786847b`](https://github.com/ecopages/radiant/commit/786847bf357488d556ae55246d065d3e6bbebc71), [`cabe09e`](https://github.com/ecopages/radiant/commit/cabe09ed8aa153864d40b2f04ac21dfafbfb9428), [`1f83249`](https://github.com/ecopages/radiant/commit/1f832490e487ef0f775a939d3f084b33902c9c39), [`c51327f`](https://github.com/ecopages/radiant/commit/c51327fa3d18f03a51527ed90c6c9671845ee487), [`bdd45b5`](https://github.com/ecopages/radiant/commit/bdd45b53ef136b0af26e30cd41357960f61dd32e), [`29500e8`](https://github.com/ecopages/radiant/commit/29500e818f8295e3496a408f326df48fb4f7067a), [`7455450`](https://github.com/ecopages/radiant/commit/7455450bcd1207303991cd74e8ad69c67873032d), [`df5747b`](https://github.com/ecopages/radiant/commit/df5747ba1ed3d69ac7a0aa59cd9085647ad97b65), [`77d430e`](https://github.com/ecopages/radiant/commit/77d430e864a4570b2b9c0af242fbc0de449e4094), [`985768c`](https://github.com/ecopages/radiant/commit/985768c652634565ffc5f2611e9b2b923085457f), [`61c48dc`](https://github.com/ecopages/radiant/commit/61c48dc4641d2a65414f931995ab33460963f242), [`27d5705`](https://github.com/ecopages/radiant/commit/27d57053c4a0124b867025bc6894bc1ee63c42f4), [`c05f033`](https://github.com/ecopages/radiant/commit/c05f0330e0ac37d6a48efb06875d68f6f55d1c85), [`28baef3`](https://github.com/ecopages/radiant/commit/28baef3940b6a6a5d4993d3909f787c2d3ef07f0)]:
    - @ecopages/jsx@0.7.0
    - @ecopages/radiant@0.7.0
    - @ecopages/signals@0.7.0
    - @ecopages/vite-plugin-radiant@0.2.1

## 0.2.0

### Patch Changes

- [#464](https://github.com/ecopages/radiant/pull/464) [`ab9404f`](https://github.com/ecopages/radiant/commit/ab9404ff953a66222c6aa7a472ebf6b9adde7228) Thanks [@andeeplus](https://github.com/andeeplus)! - Use a registered custom-element class directly as a JSX element type (`<UserCard name="Ada" />`). Declare its public props with `declare readonly [JSX_PROPS]?: Props` (`import type { JSX_PROPS } from '@ecopages/jsx'`); a tag listed in `HTMLElementTagNameMap` gets the same props. JSX finds the tag from `@customElement(...)` metadata or `customElements.getName()`, on the server too. Rendering an unregistered class, or one that extends a built-in element other than `HTMLElement`, throws a `TypeError` naming the class. `CUSTOM_ELEMENT_TAG_NAME` and `getCustomElementTagName()` are exported from `@ecopages/jsx`. Existing `JsxCustomIntrinsicElements` augmentations keep working. `getCustomElementTagName()` resolves a class's own `@customElement(...)` tag, else its `customElements` registration (on the server too), so a subclass defined with `customElements.define()` renders, and server-renders, under its own tag instead of its parent's.

- [#502](https://github.com/ecopages/radiant/pull/502) [`db4b297`](https://github.com/ecopages/radiant/commit/db4b297aebbe76657c45d52ce7fbd34319969796) Thanks [@andeeplus](https://github.com/andeeplus)! - Remove the unused internal `inferScriptModuleFromViewModule` helper. It was not a package export.
- Updated dependencies [[`0197e16`](https://github.com/ecopages/radiant/commit/0197e16dbd34e70755807051b29c5ed868f6cb58), [`4058bf9`](https://github.com/ecopages/radiant/commit/4058bf9c4a2cf98db9a50938c5ee0fdca7915ffd), [`1d35d3e`](https://github.com/ecopages/radiant/commit/1d35d3ed090dfbcc2819d03cf6beeae10e9d89ed), [`ab9404f`](https://github.com/ecopages/radiant/commit/ab9404ff953a66222c6aa7a472ebf6b9adde7228), [`977785f`](https://github.com/ecopages/radiant/commit/977785fc73b327648642d4eb3a317c6e19b7ffbb), [`817a98d`](https://github.com/ecopages/radiant/commit/817a98dd64b93d9fe08c2604b68d76949e61c669), [`a2789eb`](https://github.com/ecopages/radiant/commit/a2789ebb21f5c077fbb393a0fddae89d22d38477), [`719b466`](https://github.com/ecopages/radiant/commit/719b466308b749d2864b8e184dff1583e8c476dc), [`64010bf`](https://github.com/ecopages/radiant/commit/64010bf58e782ad78439f378d1e6aef9c234e87d), [`9234d6b`](https://github.com/ecopages/radiant/commit/9234d6bef0b29f4081a7b174aff240c3db703864), [`21883b1`](https://github.com/ecopages/radiant/commit/21883b183f4b982beb0dc7fb41b77cda748854ab), [`b5d2dad`](https://github.com/ecopages/radiant/commit/b5d2dade53815a474c11cddf7e32d3ea8fb87338), [`df1b225`](https://github.com/ecopages/radiant/commit/df1b2250e54f7245edcebc81e6207d96d226599d), [`f48dc1a`](https://github.com/ecopages/radiant/commit/f48dc1adbd1e43f6bfa3e0aa1ba2f28e3f3f3a4b), [`a7409b7`](https://github.com/ecopages/radiant/commit/a7409b7b8573d28c656230b5870dee7c6aed0dd3), [`828dd15`](https://github.com/ecopages/radiant/commit/828dd15882a04e81b98e152a4d5dbd78716f5393), [`76b8c27`](https://github.com/ecopages/radiant/commit/76b8c27e8e73db1b69ed1ba056c10b41232d43b1)]:
    - @ecopages/vite-plugin-radiant@0.2.0
    - @ecopages/radiant@0.6.0
    - @ecopages/jsx@0.6.0
    - @ecopages/signals@0.6.0

## 0.1.1

### Patch Changes

- [#435](https://github.com/ecopages/radiant/pull/435) [`d78d2d0`](https://github.com/ecopages/radiant/commit/d78d2d08e438cfa89acc0c1d4d9da13ae796944d) Thanks [@andeeplus](https://github.com/andeeplus)! - Load server-discovered Radiant element modules before creating the app JSX so page-level hosts hydrate without late-definition rebuilds. The `bootstrap` callback now runs after those modules load and the hosts upgrade; move code that must run before a host connects into a module loaded earlier.
- Updated dependencies [[`49fb7bc`](https://github.com/ecopages/radiant/commit/49fb7bc6047677635cb54bca72d1407bc4736024), [`cf99195`](https://github.com/ecopages/radiant/commit/cf99195398fcea80d4fe305f5478635d56fb15a7), [`6c0c391`](https://github.com/ecopages/radiant/commit/6c0c391f9304fda1156f3241c4d3fdbff68d6c50), [`a212331`](https://github.com/ecopages/radiant/commit/a2123318f90aa39d759de50047ba816bb3653532), [`eb9bbde`](https://github.com/ecopages/radiant/commit/eb9bbde483950e544fdc490c4cf0a660a9cd5a28), [`9ee89f9`](https://github.com/ecopages/radiant/commit/9ee89f964fdffc0f7ae3e9a727a02cff3a306115), [`4f73e51`](https://github.com/ecopages/radiant/commit/4f73e51003ad801448614461528930e2e2b5036d), [`7a8d32b`](https://github.com/ecopages/radiant/commit/7a8d32b97e9fb883be3b05c13814d2a45b81d91f), [`78b36b6`](https://github.com/ecopages/radiant/commit/78b36b6ec11f2213136db1d911546139fa0860b3), [`f1bbbf6`](https://github.com/ecopages/radiant/commit/f1bbbf6b8edd833e2b934779857338c5013c83d1), [`d78d2d0`](https://github.com/ecopages/radiant/commit/d78d2d08e438cfa89acc0c1d4d9da13ae796944d), [`a806505`](https://github.com/ecopages/radiant/commit/a806505a57bd6f0b36b9eafbb16a61c985f487d0)]:
    - @ecopages/radiant@0.5.1
    - @ecopages/jsx@0.5.1
    - @ecopages/vite-plugin-radiant@0.1.1
    - @ecopages/signals@0.5.1

## 0.1.0

First stable of the Storybook Vite framework for Radiant (client and SSR → hydrate story modes).

### Minor Changes

- First publish of the Storybook Vite framework for Radiant.

### Patch Changes

- [#214](https://github.com/ecopages/radiant/pull/214) [`90304d9`](https://github.com/ecopages/radiant/commit/90304d98a4146a05a0c8e3a864794c8d42ec5073) Thanks [@andeeplus](https://github.com/andeeplus)! - Install required Storybook preview packages on Node `globalThis` during Vite SSR so `ssrLoadModule` can evaluate stories and shared helper modules that import `storybook/test` and sibling preview packages.

- Updated dependencies:
    - `@ecopages/radiant@0.3.0`
    - `@ecopages/jsx@0.3.0`
    - `@ecopages/vite-plugin-radiant@0.1.0`
    - `@ecopages/signals@0.3.0`
