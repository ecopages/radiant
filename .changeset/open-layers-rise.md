---
'@ecopages/radiant-ui': patch
---

Add an opt-in `topLayer` prop to Dialog, Drawer and the Sidebar's mobile drawer.

- It shows the open modal in the browser's top layer, so an ancestor with `transform`, `filter` or `contain` no longer confines or clips it. Toasts and modals opened over it stay on top.
- Popups that other libraries add to `document.body` are painted behind such a modal, so it is off by default.
- `ModalController` takes the same choice as `getTopLayer`.
- A dialog opened inside the Sidebar's mobile drawer now covers the screen and not only the pane.
