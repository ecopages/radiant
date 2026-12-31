---
'@ecopages/jsx': patch
'@ecopages/signals': patch
---

Speed up JSX hot update paths:

- Text child subscriptions switch to a lean handler after the first apply, avoiding range checks and string conversion for every update.
- Template updates fast-path same-shape template patches and text child updates without rebuilding child ranges.
- JSX element creation skips class normalization and iterable wrapping when there is nothing to normalize, reads whether a tag is a custom or void element once per tag, and converts a list child in one pass.
- Effects reuse their dependency tracking set and recorder between runs instead of allocating them on every run.
