---
'@ecopages/radiant-themes': patch
---

Mirror the complete themes' component overrides in right-to-left layouts. The switch thumb (GitHub, Material, macOS), the dialog close box (Windows 95, Mac OS Classic), the Mac OS Classic alert close button, tree guides, table header and scrollbar corner borders, the macOS table separators, and the VS Code and Zed boxed tab separators and table text alignment use logical properties, and the Mac OS Classic disclosure and treegrid triangles turn down from the inline end, so they follow the inline axis under `dir="rtl"`. Left-to-right layouts are unchanged.
