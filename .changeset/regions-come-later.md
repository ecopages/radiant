---
'@ecopages/radiant-ui': patch
---

`AnnouncerController` also uses the live regions of a view that arrive after it started, as in a `RuiConversation` whose children come later. A message whose region is replaced before it is written waits a moment longer, so that a screen reader hears it.
