---
'@ecopages/signals': patch
---

- New `batch(write)`: signals changed inside `write` notify once each, with their last value, when it returns. A single `set()` outside a batch still notifies before it returns.
- A computed signal no longer skips its subscribers when something else read it first during the same change.
- Signals use less memory until they are watched.
