---
'@ecopages/radiant-ui': patch
'@ecopages/radiant-themes': patch
---

Add `RuiCard`, `RuiEmptyState`, `RuiSkeleton` and `RuiKbd`, which need no script.

`RuiAvatar` keeps its initials behind the image, so they show while it loads and when it fails, and takes your own `img` or `picture` as `image`. The avatar is now one image named by `alt`; the `img` inside has an empty `alt`.
