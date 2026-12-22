---
'@ecopages/radiant-ui': minor
---

Give the Sidebar a configurable shortcut, and a resize handle in every open mode.

- **Behaviour change:** Cmd or Ctrl plus B no longer toggles the Sidebar by default. Set `shortcut="mod+b"` to keep it, or choose another key.
- The shortcut leaves text fields and keys that were already handled alone, and never hides a pane with `collapsible="off"` on desktop.
- `resizable` also works with `collapsible="icon"` and `"full"` while the pane is open, and the pane keeps up with the pointer during a drag.
- `defaultWidth` applies when the Sidebar is rendered in the browser. It started at 256 pixels before.
- An uncontrolled Sidebar that is moved in the page keeps its open state and follows `mobileDefaultOpen`.
- A Sidebar with a `mobileBreakpoint` below 768 pixels shows its pane in the widths between.
- `HotkeyController` leaves alone keys typed in a text field inside an open shadow root.
