---
'@ecopages/radiant-ui': patch
---

Fix the command palette's search row. The input no longer shows its own field frame and focus ring inside the row, which drew a second box and a double ring under some stylesheet orders and themes; focus now shows as one line under the row. The close button is centred on the row, and a theme's dialog padding, such as Material's, no longer insets the palette.
