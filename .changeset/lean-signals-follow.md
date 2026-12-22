---
'@ecopages/signals': patch
'@ecopages/jsx': patch
---

Reactive values in list rows cost less.

- A computed and a signal with one subscriber keep about 30% less memory, and subscribe and unsubscribe faster.
- A signal used alone in `classes` binds as directly as one in `class`.
- A signal in `class` that holds `true` or `false` adds no class, as a plain boolean does. It used to write `class="true"` or `class="false"`.
