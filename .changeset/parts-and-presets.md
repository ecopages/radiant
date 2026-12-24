---
'@ecopages/radiant-blocks': patch
---

Every block except `prose` exports its parts, such as `RbPlan` and `RbHeroContent`, so it can be composed from them as well as built from its props. The data types of list entries end in `Data`, such as `RbPlanData`.

Each part takes the native props and `class` of its element, and an intro part takes `titleId`. The longer text of the `article`, `profile` and `spotlight` props form is `body`. A quote's source is written as `RbQuoteSource` with `RbQuoteMedia`, `RbQuotePerson`, `RbQuoteName` and `RbQuoteRole`.
