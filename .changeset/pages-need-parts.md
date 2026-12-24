---
'@ecopages/radiant-blocks': minor
---

First release: page sections built with `@ecopages/radiant-ui`, each with its own entry and stylesheet.

- **Openings:** `RbHero`, `RbPageHeader`, `RbSpotlight`, `RbProfile`.
- **Reading:** `RbArticle`, `RbProse`, `RbFigure`, `RbGallery`, `RbListing`, `RbLinkList`, `RbPageNav`.
- **Facts and work:** `RbChronicle`, `RbFacts`, `RbPoints`, `RbNumbers`, `RbLogos`, `RbPeople`, `RbQuotes`.
- **Offers and answers:** `RbPlans`, `RbComparison`, `RbQuestions`, `RbNotice`, `RbInvite`.
- **Forms:** `RbAuth`, to sign in, sign up and recover an account, and `RbContact`. Both post as native forms.
- **Layout:** `RbSiteHeader`, `RbSiteFooter`, `RbGrid`, `RbSlider`, `RbGridSlider`.

A block is built from its props, or composed from its parts, such as `RbPlan` and `RbHeroContent`; `RbProse` has no parts. No block needs a script. Two are optional: `@ecopages/radiant-blocks/arrows` shows the arrow buttons of `RbSlider` and `RbGridSlider`, and `@ecopages/radiant-blocks/passkey` the passkey button of `RbAuth`. `@ecopages/radiant-blocks/style-dependencies` lists the stylesheets each block needs.
