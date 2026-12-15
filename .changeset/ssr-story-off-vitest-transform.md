---
'@ecopages/storybook-radiant-vite': patch
---

An `ssr-hydrate` or `ssr-static` story now renders on the server under `@storybook/addon-vitest`. The addon's `storybookTest()` plugin turns each story module into a test file that imports `vitest`, and the SSR middleware loaded that rewritten module, so the server render failed (`ReferenceError: exports is not defined` in `expect-type`, or `customEqualityTesters` of `undefined`) and the play function found an empty canvas. The middleware now loads a story module as `<path>?radiant-ssr-story`, which no story glob matches, so the server evaluates the story as authored while the browser still runs it as a test.
