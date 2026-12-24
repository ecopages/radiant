---
'@ecopages/radiant-ui': patch
---

`@ecopages/radiant-ui/pagination/view` exports the parts `RuiPagination` is drawn with, without its custom element: `RuiPaginationList`, `RuiPaginationLink`, `RuiPaginationEllipsis` and `getPageItems`, to draw a pagination of real links that needs no script. Its gaps now stay in a narrow row that shows no page position.
