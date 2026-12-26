# @ecopages/radiant-blocks

## 0.11.2

### Patch Changes

- Updated dependencies [[`66edd84`](https://github.com/ecopages/radiant/commit/66edd84379fd2cd6a9639430372044558dead2e0)]:
    - @ecopages/radiant-ui@0.11.2

## 0.11.1

### Patch Changes

- Updated dependencies [[`dce7f8a`](https://github.com/ecopages/radiant/commit/dce7f8aff4f37969744c078974c9df75e0ebb87b), [`33fc6e3`](https://github.com/ecopages/radiant/commit/33fc6e3f2891238f5ed9fa6c63b1b057ec7085a0), [`0c82f22`](https://github.com/ecopages/radiant/commit/0c82f221e3927d1d3a66add837fc90a71d31debc), [`4bd8e57`](https://github.com/ecopages/radiant/commit/4bd8e5729d627ac4d4390e57a094d58994031542), [`854d5f5`](https://github.com/ecopages/radiant/commit/854d5f5b93658612ecc404617326bbe880be0045)]:
    - @ecopages/radiant-ui@0.11.1

## 0.11.0

### Minor Changes

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`aeec02f`](https://github.com/ecopages/radiant/commit/aeec02f222a1783029c7cdd833d387273571fb52) Thanks [@andeeplus](https://github.com/andeeplus)! - First release: page sections built with `@ecopages/radiant-ui`, each with its own entry and stylesheet.

    - **Openings:** `RbHero`, `RbPageHeader`, `RbSpotlight`, `RbProfile`.
    - **Reading:** `RbArticle`, `RbProse`, `RbFigure`, `RbGallery`, `RbListing`, `RbLinkList`, `RbPageNav`.
    - **Facts and work:** `RbChronicle`, `RbFacts`, `RbPoints`, `RbNumbers`, `RbLogos`, `RbPeople`, `RbQuotes`.
    - **Offers and answers:** `RbPlans`, `RbComparison`, `RbQuestions`, `RbNotice`, `RbInvite`.
    - **Forms:** `RbAuth`, to sign in, sign up and recover an account, and `RbContact`. Both post as native forms.
    - **Layout:** `RbSiteHeader`, `RbSiteFooter`, `RbGrid`, `RbSlider`, `RbGridSlider`.

    A block is built from its props, or composed from its parts, such as `RbPlan` and `RbHeroContent`; `RbProse` has no parts. No block needs a script. Two are optional: `@ecopages/radiant-blocks/arrows` shows the arrow buttons of `RbSlider` and `RbGridSlider`, and `@ecopages/radiant-blocks/passkey` the passkey button of `RbAuth`. `@ecopages/radiant-blocks/style-dependencies` lists the stylesheets each block needs.

### Patch Changes

- Updated dependencies [[`ba54bb4`](https://github.com/ecopages/radiant/commit/ba54bb428c992ce114b136f79f2e20ef59ab33f1), [`8b5cfed`](https://github.com/ecopages/radiant/commit/8b5cfed6fbbb59502f8ac2a81f0dcb8d1c84ae5d), [`d378e6c`](https://github.com/ecopages/radiant/commit/d378e6c5a042a5cc639fe51bd1b3e6862919aa97), [`7450306`](https://github.com/ecopages/radiant/commit/74503068623af0d8fbbc5d8c8c2844d1b9a9f0b8), [`6cd8966`](https://github.com/ecopages/radiant/commit/6cd8966a9ec3126bc351dede83f44e1f938a9105), [`eac220a`](https://github.com/ecopages/radiant/commit/eac220aa183c129f71e9a03dc713ac8a0d60ed32), [`e7065cd`](https://github.com/ecopages/radiant/commit/e7065cdf4e5965bcd8084bc93014c84af8bcc60a), [`cb73261`](https://github.com/ecopages/radiant/commit/cb73261e8161d3212de5d7ab7bfaaad006189ddd), [`09acfaf`](https://github.com/ecopages/radiant/commit/09acfaf0bde6448fb702f1782cae1adaffe1fcdd), [`81157c5`](https://github.com/ecopages/radiant/commit/81157c55f1a1885ed5f9736efb066ee801b633a9), [`40a450b`](https://github.com/ecopages/radiant/commit/40a450bce24fbe21285204c15d162dddef5fa311), [`f16b3a1`](https://github.com/ecopages/radiant/commit/f16b3a15b80363921f568df7e7e4ed7456969e61), [`eac220a`](https://github.com/ecopages/radiant/commit/eac220aa183c129f71e9a03dc713ac8a0d60ed32), [`b471c88`](https://github.com/ecopages/radiant/commit/b471c8880208301ec6889b58b7b69a771416b634), [`83dbeb0`](https://github.com/ecopages/radiant/commit/83dbeb04f0ca4ed3df4e485a556ac902c01da42d), [`1098ad0`](https://github.com/ecopages/radiant/commit/1098ad0a4be85a49e4a49ef3326705ca898fcbb6), [`5eca1c3`](https://github.com/ecopages/radiant/commit/5eca1c3d5ddc3cb3843d98334708319b6a29a6b6), [`cfa6a65`](https://github.com/ecopages/radiant/commit/cfa6a655d83cc1ca2dfea9b6633d3d02ce3f1a8f), [`0953c28`](https://github.com/ecopages/radiant/commit/0953c2865cc68545a5f0cb505ef735c0c50194d0), [`292be7e`](https://github.com/ecopages/radiant/commit/292be7e5b6315b21fd735bbdf2e8ad647eb59bf4), [`2b00028`](https://github.com/ecopages/radiant/commit/2b00028f98f07501333556c62151d48398d262ea), [`0a70376`](https://github.com/ecopages/radiant/commit/0a7037640b0be30f04a7e691b9c9b9aeb50493ff), [`22009ae`](https://github.com/ecopages/radiant/commit/22009ae326a3a2ba7ca155a7be140a0f9db16b51), [`4ec2002`](https://github.com/ecopages/radiant/commit/4ec2002b8d1b67eecab8f9e39ceb3e89580759b5), [`a485b1f`](https://github.com/ecopages/radiant/commit/a485b1f9d5d13386597d3c3cd7fffa3a612b4f9b)]:
    - @ecopages/radiant-ui@0.11.0
    - @ecopages/jsx@0.17.0
