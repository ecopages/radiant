---
'@ecopages/jsx': patch
'@ecopages/radiant': patch
---

Render a host once when its tag is defined before the HTML parser reaches it, and keep comments in its children on the server.

- A `RadiantElement` whose tag was already defined, by a classic or `async` script, connected before the parser added its children. It rendered an empty view and left the server's view, or the children written in HTML, after it. It now waits until the parser has finished it. When nothing follows it in the page, that is when the document stops loading, and `updateComplete` stays pending until then.
- Comments among the direct children of a host that overrides `render()` now reach the server output, so a framework that marks children with a comment finds it. A comment whose data would end it early is still left out.
