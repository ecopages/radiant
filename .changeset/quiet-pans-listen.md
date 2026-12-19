---
'@ecopages/radiant-ui': patch
---

A control whose custom element is not defined yet is no longer reported as valid. Nothing is reported for it until it is defined, so a fact your app reported for its path stays. The form's own store now uses that fact meanwhile, and a form registration with no `getValidity` reader no longer reports `null`.

Server-rendered chip remove buttons now include the chip's label, as they do in the browser.
