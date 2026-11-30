---
'@ecopages/radiant-ui': patch
---

Add scrolling controllers to `@ecopages/radiant-ui/controllers`.

- `StickToBottomController` and `createStickToBottomController` keep a scroller pinned to its newest content while the reader is at the bottom, including items that grow as text streams in. A scroll up stops following, the items appended after it count as `unseen`, and `scrollToBottom({ behavior })` follows again. Content prepended above the first visible item keeps that item in place. State arrives through `onState` as `{ following, atBottom, unseen }`. The docs have a Chat log recipe with a "new messages" button.
- `VirtualizerController` and `createVirtualizerController` work out which rows of a long list are in view and report them through `onRange` with their offsets and the total size, so a component renders only those. `measure(index, element)` corrects an estimated size, `scrollToIndex(index, { align })` scrolls a row to the start, center or end, and `findable` adds `hidden="until-found"` stand-ins so find in page reaches rows that are not rendered. The range math is in `@ecopages/radiant-ui/helpers` as `virtualOffsets`, `findVirtualRange` and `alignVirtualOffset`. The docs have a Virtual list recipe with 10,000 rows.
