---
'@ecopages/radiant-ui': patch
---

A `RuiConversation` written from its parts keeps its place, its focus and typed text when a view around it hydrates. `AnnouncerController` uses the live regions a view writes in the container, marked `data-live-region="polite"` and `data-live-region="assertive"`, instead of adding its own.
