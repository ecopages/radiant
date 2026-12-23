---
'@ecopages/radiant-blocks': patch
---

Every block except `prose` exports its parts, such as `RbPlan` and `RbHeroContent`, so it can be composed from them as well as built from its props. The data types of list entries end in `Data`, such as `RbPlanData`.
