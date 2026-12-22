---
'@ecopages/radiant-ui': patch
'@ecopages/radiant-themes': patch
---

Add a Drawer, and hold the page properly behind every modal.

- `RuiDrawer` opens from any edge, closes on Escape, the backdrop, a close button or a drag, and is styled in every theme.
- The Sidebar's mobile drawer takes focus, keeps Tab inside and returns focus on close. Escape closes a tooltip or menu open inside it first.
- The page behind an open dialog, drawer or mobile Sidebar is now `inert`, and does not scroll. `rui-toaster` stays usable; mark anything else that should with `data-modal-keep`, such as a `portal-container` outside the dialog.
- The dialog or drawer opened last is painted on top, wherever it sits in the page.
- `ModalController` in `@ecopages/radiant-ui/controllers` does the same for your own modals.
