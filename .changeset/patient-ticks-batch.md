---
'@ecopages/signals': patch
---

- New `batch(write)`: signals changed inside `write` notify once each, with their last value, when it returns. A single `set()` still notifies before it returns, unless a batch is running or notifying.
- A computed signal no longer skips its subscribers when something else read it first during the same change.
- Signals use less memory until they are watched.
