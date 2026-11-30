---
'@ecopages/radiant-ui': patch
---

Add scrolling controllers to `@ecopages/radiant-ui/controllers`.

- `StickToBottomController` and `createStickToBottomController` keep a scroller pinned to its newest content while the reader is at the bottom, including items that grow as text streams in. A scroll up stops following, the items appended after it count as `unseen`, and `scrollToBottom({ behavior })` follows again. Content prepended above the first visible item keeps that item in place. State arrives through `onState` as `{ following, atBottom, unseen }`. The docs have a Chat log recipe with a "new messages" button.
