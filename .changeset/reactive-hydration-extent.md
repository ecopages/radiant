---
'@ecopages/jsx': patch
---

A reactive child (a signal, a binding or `MapItems`) hydrates correctly when the client's value holds fewer or more nodes than the server rendered, as after a client-side navigation that kept a store. Before, hydration sized the child from the client's value, so a shorter list left the extra server rows in the page and could duplicate the rows after it. Now a child that is its element's only content owns the whole element, and in hydrate mode the server wraps a reactive child that sits beside other nodes in `<!--[-->` and `<!--]-->` comments, which hydration removes. A reactive child's snapshot takes binding marker indexes from a namespace of its own, so the markers after it no longer drift. A reactive child also reconnects its server nodes instead of rebuilding them, keeping focus and listeners, and one at the root of a fragment now hydrates instead of falling back to a client render.

Hydration is faster: it plans each template shape once instead of once per row, skips a second update pass over child ranges it already reconnected, and writes an attribute only when its value differs. Hydrating the benchmark lists takes about half the time it did.
