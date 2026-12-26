# @ecopages/radiant-themes

## 0.11.2

### Patch Changes

- Updated dependencies [[`66edd84`](https://github.com/ecopages/radiant/commit/66edd84379fd2cd6a9639430372044558dead2e0)]:
    - @ecopages/radiant-ui@0.11.2

## 0.11.1

### Patch Changes

- Updated dependencies [[`dce7f8a`](https://github.com/ecopages/radiant/commit/dce7f8aff4f37969744c078974c9df75e0ebb87b), [`33fc6e3`](https://github.com/ecopages/radiant/commit/33fc6e3f2891238f5ed9fa6c63b1b057ec7085a0), [`0c82f22`](https://github.com/ecopages/radiant/commit/0c82f221e3927d1d3a66add837fc90a71d31debc), [`4bd8e57`](https://github.com/ecopages/radiant/commit/4bd8e5729d627ac4d4390e57a094d58994031542), [`854d5f5`](https://github.com/ecopages/radiant/commit/854d5f5b93658612ecc404617326bbe880be0045)]:
    - @ecopages/radiant-ui@0.11.1

## 0.11.0

### Patch Changes

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`aeec02f`](https://github.com/ecopages/radiant/commit/aeec02f222a1783029c7cdd833d387273571fb52) Thanks [@andeeplus](https://github.com/andeeplus)! - GitHub theme: small blue text, such as the line above a heading, is now readable in dark mode.

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`40a450b`](https://github.com/ecopages/radiant/commit/40a450bce24fbe21285204c15d162dddef5fa311) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiDetails`, `RuiDetailsSummary` and `RuiDetailsPanel`, a `<details>` in the disclosure's classes that needs no script.

    A `RuiButton` with `aria-disabled="true"` now looks disabled and stays in the tab order. In an interactive `RuiItem`, controls outside the actions stay above the title's link, and a title link with `aria-current="page"` is underlined.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`eac220a`](https://github.com/ecopages/radiant/commit/eac220aa183c129f71e9a03dc713ac8a0d60ed32) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiCard`, `RuiEmptyState`, `RuiSkeleton` and `RuiKbd`, which need no script.

    `RuiAvatar` keeps its initials behind the image, so they show while it loads and when it fails, and takes your own `img` or `picture` as `image`. The avatar is now one image named by `alt`; the `img` inside has an empty `alt`.

- Updated dependencies [[`ba54bb4`](https://github.com/ecopages/radiant/commit/ba54bb428c992ce114b136f79f2e20ef59ab33f1), [`d378e6c`](https://github.com/ecopages/radiant/commit/d378e6c5a042a5cc639fe51bd1b3e6862919aa97), [`7450306`](https://github.com/ecopages/radiant/commit/74503068623af0d8fbbc5d8c8c2844d1b9a9f0b8), [`eac220a`](https://github.com/ecopages/radiant/commit/eac220aa183c129f71e9a03dc713ac8a0d60ed32), [`cb73261`](https://github.com/ecopages/radiant/commit/cb73261e8161d3212de5d7ab7bfaaad006189ddd), [`09acfaf`](https://github.com/ecopages/radiant/commit/09acfaf0bde6448fb702f1782cae1adaffe1fcdd), [`81157c5`](https://github.com/ecopages/radiant/commit/81157c55f1a1885ed5f9736efb066ee801b633a9), [`40a450b`](https://github.com/ecopages/radiant/commit/40a450bce24fbe21285204c15d162dddef5fa311), [`f16b3a1`](https://github.com/ecopages/radiant/commit/f16b3a15b80363921f568df7e7e4ed7456969e61), [`eac220a`](https://github.com/ecopages/radiant/commit/eac220aa183c129f71e9a03dc713ac8a0d60ed32), [`83dbeb0`](https://github.com/ecopages/radiant/commit/83dbeb04f0ca4ed3df4e485a556ac902c01da42d), [`1098ad0`](https://github.com/ecopages/radiant/commit/1098ad0a4be85a49e4a49ef3326705ca898fcbb6), [`0953c28`](https://github.com/ecopages/radiant/commit/0953c2865cc68545a5f0cb505ef735c0c50194d0), [`292be7e`](https://github.com/ecopages/radiant/commit/292be7e5b6315b21fd735bbdf2e8ad647eb59bf4), [`2b00028`](https://github.com/ecopages/radiant/commit/2b00028f98f07501333556c62151d48398d262ea), [`0a70376`](https://github.com/ecopages/radiant/commit/0a7037640b0be30f04a7e691b9c9b9aeb50493ff), [`22009ae`](https://github.com/ecopages/radiant/commit/22009ae326a3a2ba7ca155a7be140a0f9db16b51), [`4ec2002`](https://github.com/ecopages/radiant/commit/4ec2002b8d1b67eecab8f9e39ceb3e89580759b5), [`a485b1f`](https://github.com/ecopages/radiant/commit/a485b1f9d5d13386597d3c3cd7fffa3a612b4f9b)]:
    - @ecopages/radiant-ui@0.11.0

## 0.10.0

### Minor Changes

- [#958](https://github.com/ecopages/radiant/pull/958) [`dc4a715`](https://github.com/ecopages/radiant/commit/dc4a715fce6b86492bc77cbe2322a6b3ea3f2f55) Thanks [@andeeplus](https://github.com/andeeplus)! - Add a Drawer, and hold the page properly behind every modal.

    - `RuiDrawer` opens from any edge, closes on Escape, the backdrop, a close button or a drag, and is styled in every theme.
    - The Sidebar's mobile drawer takes focus, keeps Tab inside and returns focus on close. Escape closes a tooltip or menu open inside it first.
    - **Behaviour change:** the page behind an open dialog, drawer or mobile Sidebar is now `inert`, and does not scroll. `rui-toaster` stays usable. When upgrading, add `data-modal-keep` to anything else that must stay usable, such as a `portal-container` outside the dialog.
    - The dialog or drawer opened last is painted on top, wherever it sits in the page.
    - `ModalController` in `@ecopages/radiant-ui/controllers` does the same for your own modals.

### Patch Changes

- [#961](https://github.com/ecopages/radiant/pull/961) [`8cc36bf`](https://github.com/ecopages/radiant/commit/8cc36bf4e6e379501468aa1c8d84f230675699df) Thanks [@andeeplus](https://github.com/andeeplus)! - Tabs now work inside the panel of other tabs. Selecting an inner tab no longer hides the content of both, and inner tabs keep the look of their own variant in every theme.
- Updated dependencies [[`dc4a715`](https://github.com/ecopages/radiant/commit/dc4a715fce6b86492bc77cbe2322a6b3ea3f2f55), [`e1d3eb2`](https://github.com/ecopages/radiant/commit/e1d3eb2dc95f4d3685a96b11623243d7a186e539), [`ba666d6`](https://github.com/ecopages/radiant/commit/ba666d63c4b9c190836acec8a4f3da4cab16ebff), [`8cc36bf`](https://github.com/ecopages/radiant/commit/8cc36bf4e6e379501468aa1c8d84f230675699df), [`14cdfdf`](https://github.com/ecopages/radiant/commit/14cdfdf9da869dd3cd80039dd8237d35f68155bc)]:
    - @ecopages/radiant-ui@0.10.0

## 0.9.0

### Patch Changes

- Updated dependencies [[`6426e05`](https://github.com/ecopages/radiant/commit/6426e05683559031db6d4f3a4bbf0ce6e22dbaf6), [`660110c`](https://github.com/ecopages/radiant/commit/660110c730ceda3b5310b683f7778f5be85bd81b)]:
    - @ecopages/radiant-ui@0.9.0

## 0.8.13

### Patch Changes

- Updated dependencies [[`c0bc859`](https://github.com/ecopages/radiant/commit/c0bc8591a86280c72c54c155c068d6461bd3b273)]:
    - @ecopages/radiant-ui@0.8.13

## 0.8.12

### Patch Changes

- Updated dependencies [[`a2ff010`](https://github.com/ecopages/radiant/commit/a2ff010aaf884a4a4c450d1190cca14ab0d52348)]:
    - @ecopages/radiant-ui@0.8.12

## 0.8.11

### Patch Changes

- Updated dependencies [[`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0), [`dda1606`](https://github.com/ecopages/radiant/commit/dda16065ff395e2f26c332549bb44a9f715407d4), [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0), [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0), [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0), [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0), [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0), [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0)]:
    - @ecopages/radiant-ui@0.8.11

## 0.8.10

### Patch Changes

- [#913](https://github.com/ecopages/radiant/pull/913) [`42d90fe`](https://github.com/ecopages/radiant/commit/42d90fe4caa60a27474788d3fbb0e92942e88a7a) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix the accessibility violations axe finds in component markup, and raise the contrast of muted text to 4.5:1 in every theme.

    Markup and names that change:

    - A selected `RuiTag`, and each chip of a multiple `RuiSelect` or `RuiCombobox`, carries `data-selected` in place of `aria-selected`. Restyle custom CSS or update queries that used `[aria-selected]` on a tag. A selected tag of `rui-tag-group` also has `aria-description="Selected"`.
    - `rui-field` and `fieldAria` write no `aria-required` on a `group` or `list` target. Date segments carry it instead. A checkbox group or tag group has no control that can, so say in its label that it is required.
    - `RuiButtonGroup` has no `aria-orientation`.
    - `RuiCalendar` puts `role="grid"` around the weekday headers and the week rows (`[data-calendar-grid]` is now its `rowgroup`), and sets `aria-multiselectable` on that grid.
    - `RuiTree` list items have `role="none"`. Add it to the `li` elements of your own tree markup.
    - The date popups are named "Choose date" and "Choose date range", and a `RuiPopover` dialog is named after its trigger, unless you give it an `aria-label` or `aria-labelledby`, also after it connected. Server-rendered date segments of a required or invalid `RuiField` already carry `aria-required` or `aria-invalid`.
    - A selected day of a neighbouring month in `RuiCalendar` is no longer faded.
    - The carousel rotation button is named `Play rotation` whether or not it rotates, in place of `Start rotation` and `Pause rotation`; `aria-pressed` carries the state.
    - The command palette trigger's name includes the shortcut hint it shows.

    Muted text mixes `--on-surface` by `--rui-text-muted-mix` in place of `--opacity-muted`, which still styles disabled states.

- [#901](https://github.com/ecopages/radiant/pull/901) [`7b34619`](https://github.com/ecopages/radiant/commit/7b3461964efd9c968b1b945e441e22bfeccffbb9) Thanks [@andeeplus](https://github.com/andeeplus)! - Ship the MIT `LICENSE` file in the package, as the other published packages do.
- Updated dependencies [[`3b87e8e`](https://github.com/ecopages/radiant/commit/3b87e8ec472f0b9b09d3a6ba53e501708337fecb), [`e83e92d`](https://github.com/ecopages/radiant/commit/e83e92dac957e251cec757b45768bb335d8c11db), [`42d90fe`](https://github.com/ecopages/radiant/commit/42d90fe4caa60a27474788d3fbb0e92942e88a7a), [`54a0f3e`](https://github.com/ecopages/radiant/commit/54a0f3e6c175d20194f8e73e944e0d3ea9e52968), [`33ccbca`](https://github.com/ecopages/radiant/commit/33ccbca8e9b20355a46c418fea50765da1b114a1), [`eca5591`](https://github.com/ecopages/radiant/commit/eca55913687b59b821b9014843401c384dcf3329), [`953f449`](https://github.com/ecopages/radiant/commit/953f449b5235c209303e195575fa18623e15cea2), [`95add62`](https://github.com/ecopages/radiant/commit/95add623ff8fa0b7c7f635d9129a3b23e67cf6d6), [`7b34619`](https://github.com/ecopages/radiant/commit/7b3461964efd9c968b1b945e441e22bfeccffbb9), [`ee532bd`](https://github.com/ecopages/radiant/commit/ee532bd464b04370374d756c36a3150b099b9ddd), [`36c1e67`](https://github.com/ecopages/radiant/commit/36c1e67bee946cdf1c6a712d2d83419a1d9b3d3f)]:
    - @ecopages/radiant-ui@0.8.10

## 0.8.9

### Patch Changes

- Updated dependencies [[`6d3d60b`](https://github.com/ecopages/radiant/commit/6d3d60bdefb492f581e6f7b2a9f3e390fb108233), [`501c575`](https://github.com/ecopages/radiant/commit/501c575834b5d99dfe80d3267c0c4a47a3aee5d4), [`48aacbf`](https://github.com/ecopages/radiant/commit/48aacbf5100a7c3dc639cbe8212ada3ec614756b), [`fe685f6`](https://github.com/ecopages/radiant/commit/fe685f652e71290a62416bd99a36cd5ebeb51a95)]:
    - @ecopages/radiant-ui@0.8.9

## 0.8.8

### Patch Changes

- [#877](https://github.com/ecopages/radiant/pull/877) [`287c437`](https://github.com/ecopages/radiant/commit/287c4378dbc4a266b864336256c5634890bba3f1) Thanks [@andeeplus](https://github.com/andeeplus)! - The GitHub theme draws the `info`, `success` and `warning` badges as outlined pills in their status color, like its other badge variants.
- Updated dependencies []:
    - @ecopages/radiant-ui@0.8.8

## 0.8.7

### Patch Changes

- Updated dependencies [[`b7c9120`](https://github.com/ecopages/radiant/commit/b7c9120d78fd67a88079e63b3505704baf07a9be)]:
    - @ecopages/radiant-ui@0.8.7

## 0.8.6

### Patch Changes

- [#871](https://github.com/ecopages/radiant/pull/871) [`1b0702a`](https://github.com/ecopages/radiant/commit/1b0702ae83ff9f6475f1816d9525335b53eb6bd0) Thanks [@andeeplus](https://github.com/andeeplus)! - GitHub theme: the selected tab's underline now sits on the tab list's divider, as in Primer's underline nav, instead of floating one pixel above it.
- Updated dependencies [[`9e8d8de`](https://github.com/ecopages/radiant/commit/9e8d8def6c69bb4231f2d9b90a10b2f297638ef4), [`b1d906c`](https://github.com/ecopages/radiant/commit/b1d906c62f60d4324bf877859d5628fb2301cdd9)]:
    - @ecopages/radiant-ui@0.8.6

## 0.8.5

### Patch Changes

- Updated dependencies [[`9171d00`](https://github.com/ecopages/radiant/commit/9171d00113d61976478b753e370251b4b0282e1b)]:
    - @ecopages/radiant-ui@0.8.5

## 0.8.4

### Patch Changes

- Updated dependencies [[`5473823`](https://github.com/ecopages/radiant/commit/54738232babc92ccc8cd24a538b4984dc959081b), [`98fb057`](https://github.com/ecopages/radiant/commit/98fb057d7aecb34413382cef72ad72253118942b)]:
    - @ecopages/radiant-ui@0.8.4

## 0.8.3

### Patch Changes

- Updated dependencies [[`08f2e99`](https://github.com/ecopages/radiant/commit/08f2e9959988eaf65a5287f3304ecdfcd22bb36e)]:
    - @ecopages/radiant-ui@0.8.3

## 0.8.2

### Patch Changes

- Updated dependencies [[`2d3c58e`](https://github.com/ecopages/radiant/commit/2d3c58e904ee3c04b2cb637691ac7646ae6165d6)]:
    - @ecopages/radiant-ui@0.8.2

## 0.8.1

### Patch Changes

- Updated dependencies [[`aa2af74`](https://github.com/ecopages/radiant/commit/aa2af746c367f3ec20dd554f6c1a7ac5d1e199b5)]:
    - @ecopages/radiant-ui@0.8.1

## 0.8.0

### Patch Changes

- [#843](https://github.com/ecopages/radiant/pull/843) [`8f172f2`](https://github.com/ecopages/radiant/commit/8f172f208087cd6f1afa5e0a25deccb072321d54) Thanks [@andeeplus](https://github.com/andeeplus)! - Switch theme colors on `color-scheme`. Every color that differs in dark mode is now a `light-dark()` pair, so a theme follows the system with no script, `.dark` and the new `.light` pin the scheme, and a site with another dark-mode marker (such as `[data-theme='dark']` or a Tailwind `@custom-variant`) only needs to set `color-scheme` on an ancestor. Breaking: with no marker the page follows the system, so a page that never set `.dark` turns dark on a dark system. Migrate:

    - A light-only site sets `color-scheme: light` on `:root`, or `class="light"` on `<html>`.
    - A theme switch that only removed `.dark` for light mode adds `.light` (or sets `color-scheme: light`) instead, or uses `ColorSchemeController`.
    - A custom theme that sets dark values in a `.dark` block gets them only while `.dark` is set, not when the page follows a dark system. Write each color as `light-dark(<light>, <dark>)` instead, as the bundled themes do. The audio visualizer resolves a theme color through a hidden probe, because a canvas cannot draw with a `light-dark()` pair.

- [#847](https://github.com/ecopages/radiant/pull/847) [`0b3d6c0`](https://github.com/ecopages/radiant/commit/0b3d6c0c0f70550cdfee1bfee2fd0e53439032a0) Thanks [@andeeplus](https://github.com/andeeplus)! - Mirror the complete themes' component overrides in right-to-left layouts. The switch thumb (GitHub, Material, macOS), the dialog close box (Windows 95, Mac OS Classic), the Mac OS Classic alert close button, tree guides, table header and scrollbar corner borders, the macOS table separators, and the VS Code and Zed boxed tab separators and table text alignment use logical properties, and the Mac OS Classic disclosure and treegrid triangles turn down from the inline end, so they follow the inline axis under `dir="rtl"`. Left-to-right layouts are unchanged.
- Updated dependencies [[`4ee6d6d`](https://github.com/ecopages/radiant/commit/4ee6d6da3a9077bef650dfa20b8e797ec5265a42), [`73a8002`](https://github.com/ecopages/radiant/commit/73a800275bf0fb9b4fa3a05b2718908763b4973a), [`9859e1f`](https://github.com/ecopages/radiant/commit/9859e1f715786d96a376b9c85147315e210a78bf), [`8f172f2`](https://github.com/ecopages/radiant/commit/8f172f208087cd6f1afa5e0a25deccb072321d54), [`add63eb`](https://github.com/ecopages/radiant/commit/add63ebec4e0f763335de54e2639b494422619ae), [`e761d4d`](https://github.com/ecopages/radiant/commit/e761d4dbbfc5a310a4a4e6d824beb0a22d8fb2be), [`d216afe`](https://github.com/ecopages/radiant/commit/d216afe6ef5a80568a64a9014ec967e3dd777588), [`69f0af6`](https://github.com/ecopages/radiant/commit/69f0af6d730b6617456d48e79f8d5da172ef4bba), [`06b1caf`](https://github.com/ecopages/radiant/commit/06b1cafa37b0310c10da667d09bd518861f6ad19), [`758e826`](https://github.com/ecopages/radiant/commit/758e826b676308ba1618f834b2fb54a24af23474), [`3452ae2`](https://github.com/ecopages/radiant/commit/3452ae2a97362280733e7e84c208e8650f264d5a), [`523e0a5`](https://github.com/ecopages/radiant/commit/523e0a5fbc7a35d2d73529428567a0933a1c7adf), [`f668a3d`](https://github.com/ecopages/radiant/commit/f668a3dea0ccfb6d4854cae44194ea5dbddcb136), [`078ac95`](https://github.com/ecopages/radiant/commit/078ac953923d3cc077ea95f686b040606b8e26d1), [`858d02e`](https://github.com/ecopages/radiant/commit/858d02e054f9224bed91d2a56612429caaf98085), [`2d40712`](https://github.com/ecopages/radiant/commit/2d40712bd6c29562b26c18df7673a189f9581d17), [`68876c8`](https://github.com/ecopages/radiant/commit/68876c8691f70ef7cfb99964ecd17c37cede6342)]:
    - @ecopages/radiant-ui@0.8.0

## 0.7.1

### Patch Changes

- Updated dependencies [[`bc68696`](https://github.com/ecopages/radiant/commit/bc68696af7803602263ec15895870b5c99b55c68), [`6c2e7b7`](https://github.com/ecopages/radiant/commit/6c2e7b73d9951622c7591a3a020f44c6e4ad269f)]:
    - @ecopages/radiant-ui@0.7.1

## 0.7.0

### Patch Changes

- Updated dependencies [[`27755c2`](https://github.com/ecopages/radiant/commit/27755c2ec920da4d77d00b4de485fe7f3c1f6016), [`883c0de`](https://github.com/ecopages/radiant/commit/883c0deb7584ede4c879e4a14b17735f45653474), [`aa7221e`](https://github.com/ecopages/radiant/commit/aa7221eb271caaf248dcc3c821a1672c1333cadf), [`45fad77`](https://github.com/ecopages/radiant/commit/45fad7722167e309fd3c4fca4bbca2b7e97fbcd7), [`9cf7186`](https://github.com/ecopages/radiant/commit/9cf718630efb33b311e7a28c7294b90ff151fb37)]:
    - @ecopages/radiant-ui@0.7.0

## 0.6.2

### Patch Changes

- Updated dependencies [[`ac33075`](https://github.com/ecopages/radiant/commit/ac3307564e51368043973b8f9b6da22ce7a66ee2)]:
    - @ecopages/radiant-ui@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies [[`81314a8`](https://github.com/ecopages/radiant/commit/81314a8bac19b1456945c45d475c2f0b0d99e897)]:
    - @ecopages/radiant-ui@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [[`86a1244`](https://github.com/ecopages/radiant/commit/86a1244b8b296a7fa256df596780335a83e101bc)]:
    - @ecopages/radiant-ui@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [[`630f08d`](https://github.com/ecopages/radiant/commit/630f08da261769d09eebedcc569b6fb2825637cb), [`8fa1fdc`](https://github.com/ecopages/radiant/commit/8fa1fdc79ecc2140fd04b155314e449a656d6ec5), [`b8a3b7f`](https://github.com/ecopages/radiant/commit/b8a3b7f29656001bfc74c75266e13cf8627f4785), [`04f038b`](https://github.com/ecopages/radiant/commit/04f038bd6577ee7baf254980b38cb8557978f932)]:
    - @ecopages/radiant-ui@0.5.0

## 0.4.3

### Patch Changes

- Updated dependencies [[`cfa48c8`](https://github.com/ecopages/radiant/commit/cfa48c86b25798f7903ef4c8d29800cc9186b5ba), [`c83ae91`](https://github.com/ecopages/radiant/commit/c83ae91fdcce6561cf60a32e65a97f19e961a519), [`cb88ca7`](https://github.com/ecopages/radiant/commit/cb88ca794a793c9823157c9a00d359a38f6f1c73), [`ca16ce5`](https://github.com/ecopages/radiant/commit/ca16ce5faabc45aa6b6cf8214fac80a3aa81b61c), [`8de8063`](https://github.com/ecopages/radiant/commit/8de806399291a8d4a85e3ce24157530fc703ccd4)]:
    - @ecopages/radiant-ui@0.4.3

## 0.4.2

### Patch Changes

- Updated dependencies [[`85393df`](https://github.com/ecopages/radiant/commit/85393df25720fb32e8ecf8c5eff7d2f7bcf084a0), [`36e3bdc`](https://github.com/ecopages/radiant/commit/36e3bdc5b505583079ef5a6499de542c690484bc), [`2602ae3`](https://github.com/ecopages/radiant/commit/2602ae35c5de42673c1842582d988526835afc64), [`85393df`](https://github.com/ecopages/radiant/commit/85393df25720fb32e8ecf8c5eff7d2f7bcf084a0), [`1b7401f`](https://github.com/ecopages/radiant/commit/1b7401ff416625a68cbe645bd928eebf960d622d), [`5142f11`](https://github.com/ecopages/radiant/commit/5142f118c96bca1858686bce025d3f38476d6384), [`d5aa006`](https://github.com/ecopages/radiant/commit/d5aa0061c7ac8f4eaa2a37bce825c045b3860f3e), [`3d6503d`](https://github.com/ecopages/radiant/commit/3d6503d0761d68b6503fbb74a88c20188f58c632), [`52cb1bf`](https://github.com/ecopages/radiant/commit/52cb1bf7a7b8daf56c9ce45300ca28edc0af59bb), [`9a17b23`](https://github.com/ecopages/radiant/commit/9a17b23349654f62e6979f2f7df01772bd7532ae), [`1943a69`](https://github.com/ecopages/radiant/commit/1943a6971a0fbc195c0bc67a6600782d9a66b43e), [`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd), [`b9c3d9c`](https://github.com/ecopages/radiant/commit/b9c3d9c9c0c3bd4e9e1f32f27d8680afa115fdba), [`52cb1bf`](https://github.com/ecopages/radiant/commit/52cb1bf7a7b8daf56c9ce45300ca28edc0af59bb), [`2602ae3`](https://github.com/ecopages/radiant/commit/2602ae35c5de42673c1842582d988526835afc64)]:
    - @ecopages/radiant-ui@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies [[`f84a117`](https://github.com/ecopages/radiant/commit/f84a117a63433195b8cadf84931763bdc54caf8d), [`2067d66`](https://github.com/ecopages/radiant/commit/2067d66fbbd499fd01df451754908ba9b63f8551), [`a7be74d`](https://github.com/ecopages/radiant/commit/a7be74d61238c256db4b740ddb75141d5ab1704a)]:
    - @ecopages/radiant-ui@0.4.1

## 0.4.0

### Patch Changes

- Updated dependencies [[`4d1137b`](https://github.com/ecopages/radiant/commit/4d1137bbffca86cc36c4f547acda200b0e164941)]:
    - @ecopages/radiant-ui@0.4.0

## 0.3.6

### Patch Changes

- Updated dependencies [[`81c44f7`](https://github.com/ecopages/radiant/commit/81c44f70bd8ed8b8c195fe8f4ad782e966dd1205)]:
    - @ecopages/radiant-ui@0.3.6

## 0.3.5

### Patch Changes

- Updated dependencies [[`201fd64`](https://github.com/ecopages/radiant/commit/201fd649b8ca672e44830dfb1e289f4effa1e88d)]:
    - @ecopages/radiant-ui@0.3.5

## 0.3.4

### Patch Changes

- Updated dependencies [[`5f154a0`](https://github.com/ecopages/radiant/commit/5f154a07abb3570e8f31f519b9c6f5c4b52c3155)]:
    - @ecopages/radiant-ui@0.3.4

## 0.3.3

### Patch Changes

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Add the Zed theme, inspired by the Zed editor's One Light and One Dark: flat, dense surfaces, 4px controls, hairline borders, and translucent accent hover and selection fills. Import `@ecopages/radiant-themes/zed` or `@ecopages/radiant-themes/zed/compact`, or the matching `compiled/zed.css` entries. The theme names IBM Plex Sans, IBM Plex Mono, and Lilex but bundles no font files.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Buttons now move down by `--press-shift` (1px) while pressed, the small nudge shadcn uses, using a new `--ease-out-strong` curve, and the button transition drops from 300ms to `--duration-fast` and animates only color, shadow and transform. The icon toggle and clear buttons press the same way. Button hover styling applies only on devices that support hover, and `prefers-reduced-motion` disables the movement. The Windows 95, Mac OS Classic and macOS themes set `--press-shift: 0px` so their controls do not move.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Radiant Default is close to the Zed theme's density, one step larger on the controls: 28, 32, and 36px controls (was 32, 40, and 48px), 14px control text, 10px by 4px control padding, and the 4px-base spacing scale, so control rows are compact inside evenly spaced layouts while hit areas stay well above the 24px WCAG 2.2 minimum. `--rui-density` still scales the sizes and the spacing together. The Vercel theme is also one size step smaller: 28, 32, and 40px controls with 13px control text and trimmed menu, tab, and tooltip padding; its colors, borders, and radii are unchanged.

    The `@ecopages/radiant-ui/tokens/spacing/comfortable` pack keeps the earlier 32/40/48px controls, and every other complete theme in `@ecopages/radiant-themes` imports it, so their sizes do not change. Import it after `themes/default` to restore the earlier Radiant Default density. The `compact` and `wide` packs are unchanged.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Popups, dialogs and value changes now animate with short, origin-aware motion. Floating popups (select, combobox, menus, popover, date pickers) fade and scale in from the side facing their anchor and leave faster than they arrive; tooltips fade; hover cards and the dialog surface scale in, and the dialog backdrop fades. The toast stack uses `--duration-slow` and `--ease-out-strong` instead of 400ms. The meter fill, slider range fill and thumb, and knob arc ease between values (sliders and knobs skip the transition while dragging through a new `data-dragging` attribute), checkbox and radio marks scale in, and disclosure, tree and treegrid chevrons share the strong ease-out. New `--popup-*`, `--tooltip-duration`, `--hover-card-enter-duration`, `--dialog-*`, `--backdrop-duration` and `--check-duration` tokens tune or disable it, `prefers-reduced-motion` removes the movement, and `PopoverController` keeps a portaled surface mounted until its exit finishes. The Windows 95 and Mac OS Classic themes set these durations to `0ms` so popups appear instantly.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - The toast close button now sits inside the toast, at the end of the row (at the start for toasters positioned at the start of the screen), as a 24px ghost button with a 14px icon instead of a 20px badge on the corner whose icon filled the circle. The knob arc ends follow `--rui-knob-linecap` (`round`, `butt` or `square`, default `round`); the sharp radius pack and the Zed, VS Code, High Contrast, Windows 95 and Mac OS Classic themes set `butt`, and a `--rui-radius-scale` of exactly 0 squares the ends too.

    Tags in `RuiTagGroup` and their remove buttons follow the radius scale (`--radius-control` and `--radius-sm`) instead of staying fully rounded, so a square or lightly rounded theme gets square tags.

- Updated dependencies [[`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889), [`367d225`](https://github.com/ecopages/radiant/commit/367d225ef217a645ab262edbe8f56703f5c032c2), [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889), [`e8bb10e`](https://github.com/ecopages/radiant/commit/e8bb10ec1dd3b4d9e63fde96128d34f71287df13), [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889), [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889), [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889), [`26f6150`](https://github.com/ecopages/radiant/commit/26f61508f3ebba9b643fc93ab457f2e384452667), [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889), [`311dea5`](https://github.com/ecopages/radiant/commit/311dea533f361dd4a9057f51081774dac27135f7)]:
    - @ecopages/radiant-ui@0.3.3

## 0.3.2

### Patch Changes

- Updated dependencies [[`9dd78b7`](https://github.com/ecopages/radiant/commit/9dd78b7c85550a8b5c6f984dfe58d58249f826a8)]:
    - @ecopages/radiant-ui@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies [[`0877ec5`](https://github.com/ecopages/radiant/commit/0877ec5a738d7bc9addbb59da2880c10f134be2b), [`26dbfe5`](https://github.com/ecopages/radiant/commit/26dbfe523af7230f95998e99869d8680fd820726), [`dfc9317`](https://github.com/ecopages/radiant/commit/dfc93175c2b794e5a7867cbf34d47dc7bf8cbd15), [`399bb68`](https://github.com/ecopages/radiant/commit/399bb68facb18896f7d4b2c104e280cc8c443a2a), [`48a9e27`](https://github.com/ecopages/radiant/commit/48a9e271ebf26745d88e5acd3e5b3c3b49297a3a), [`b42042d`](https://github.com/ecopages/radiant/commit/b42042dfe959759cd9ad27d2399d326d1c78297c), [`93a35d0`](https://github.com/ecopages/radiant/commit/93a35d0944f35ffd132fd2b337af8021a8842085), [`0c555a6`](https://github.com/ecopages/radiant/commit/0c555a6120961b88380b275ca76a8f18c9eddd71), [`bf2eb5f`](https://github.com/ecopages/radiant/commit/bf2eb5f718d082fbc5c21d10ddc1b22cfdb5796f), [`fe20f16`](https://github.com/ecopages/radiant/commit/fe20f166f19fb8374993ff70a3b388c7fded021e), [`f59e06a`](https://github.com/ecopages/radiant/commit/f59e06a891eaa8e8daef8fca8ac6ad6494889e07), [`506ace3`](https://github.com/ecopages/radiant/commit/506ace361a42f6df767f6d30c9f9d287df8db84b), [`c51327f`](https://github.com/ecopages/radiant/commit/c51327fa3d18f03a51527ed90c6c9671845ee487), [`6c2c8c2`](https://github.com/ecopages/radiant/commit/6c2c8c23d59fe0b83e56fad75aab03b76a2777a7), [`e653858`](https://github.com/ecopages/radiant/commit/e6538588a1c5672394e0d2ce40683ae9553f5bc0), [`73ff9f6`](https://github.com/ecopages/radiant/commit/73ff9f666001d8307c80ea7dbaa8691292b1b45f), [`f7d50d2`](https://github.com/ecopages/radiant/commit/f7d50d299619c7609c6aae12e1571f9ec2621af9), [`a56ca9a`](https://github.com/ecopages/radiant/commit/a56ca9a06b8cfb84d68de276022a3356704eadce), [`770593e`](https://github.com/ecopages/radiant/commit/770593ed18759acc5248b8e41cc3ee19e3954cd1), [`0002ba5`](https://github.com/ecopages/radiant/commit/0002ba5e08e5e4c6735097d942892c9fba9d0d60), [`79f2a05`](https://github.com/ecopages/radiant/commit/79f2a057696a0ac6637cb3899f6235edf0eafd66), [`4a9ee57`](https://github.com/ecopages/radiant/commit/4a9ee571580bbfccdff5b88d695e8efa74377030), [`6e256fc`](https://github.com/ecopages/radiant/commit/6e256fcb188bf665b84a04c1daf1c1a95634f110)]:
    - @ecopages/radiant-ui@0.3.1

## 0.3.0

### Patch Changes

- [#445](https://github.com/ecopages/radiant/pull/445) [`8f08f63`](https://github.com/ecopages/radiant/commit/8f08f63de84be88224d435d4d5752033c60213d1) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep the open navigation menu trigger filled under the pointer in every theme; a theme's ghost-button hover used to replace the fill while the text kept its on-container color, so Windows 95 showed white text on gray. The macOS theme also fills boxed tab panels with the white content surface instead of a gray tint, and keeps pressed ghost buttons filled on hover.

    The Windows 95 theme draws a calendar inside a date popover without its own raised frame, so the popover is one bevel and the calendar title bar sits 3px from it.

    macOS calendar days are circles, and a selected range is one continuous band with a disc on each end instead of a row of separate ovals.

- Updated dependencies [[`af659ff`](https://github.com/ecopages/radiant/commit/af659ff374c7185f6500abb71af22b2ef118dee0), [`1d35d3e`](https://github.com/ecopages/radiant/commit/1d35d3ed090dfbcc2819d03cf6beeae10e9d89ed), [`5e83088`](https://github.com/ecopages/radiant/commit/5e83088ddb39d40a4c4401be77155ae1626e8a20), [`8f08f63`](https://github.com/ecopages/radiant/commit/8f08f63de84be88224d435d4d5752033c60213d1)]:
    - @ecopages/radiant-ui@0.3.0

## 0.2.5

### Patch Changes

- Updated dependencies [[`138e059`](https://github.com/ecopages/radiant/commit/138e0593b3e33026834663deb9661240deff9e44), [`a806505`](https://github.com/ecopages/radiant/commit/a806505a57bd6f0b36b9eafbb16a61c985f487d0), [`a28be28`](https://github.com/ecopages/radiant/commit/a28be2820c65923727be2a93eae6fcb75a06dce7)]:
    - @ecopages/radiant-ui@0.2.5

## 0.2.4

### Patch Changes

- Updated dependencies [[`b2bce55`](https://github.com/ecopages/radiant/commit/b2bce5517d10fc846b8a05885f7d5bf9f0ea6a1b)]:
    - @ecopages/radiant-ui@0.2.4

## 0.2.3

### Patch Changes

- [#384](https://github.com/ecopages/radiant/pull/384) [`c56c0ee`](https://github.com/ecopages/radiant/commit/c56c0ee2533292f0663c7252ca50c35524545845) Thanks [@andeeplus](https://github.com/andeeplus)! - macOS tabs render as a 24px segmented control at 13px in both tab variants, and boxed tabs sit on the top edge of their panel, as `NSTabView` does. The catalog's variant styles no longer override the theme's tab size, padding and font.
- Updated dependencies [[`6a097db`](https://github.com/ecopages/radiant/commit/6a097db52875b557ca267146f91ea7f43324b883), [`1a08f6d`](https://github.com/ecopages/radiant/commit/1a08f6d040c27dbdaed14343facc6511fab40611)]:
    - @ecopages/radiant-ui@0.2.3

## 0.2.2

### Patch Changes

- [#381](https://github.com/ecopages/radiant/pull/381) [`a33c600`](https://github.com/ecopages/radiant/commit/a33c60099eb614df9880d1b0a105f13f85143609) Thanks [@andeeplus](https://github.com/andeeplus)! - Make the optional themes match the systems they reference.

    - Windows 95 gains a flat menu bar with navy menu highlights, a trackbar slider, raised arrow buttons on drop-downs and combo boxes, sunken list boxes and tree views with plus/minus boxes, pale yellow tooltips, and a dark mode whose bevels read as relief. The calendar title text is no longer navy on navy.
    - Mac OS Classic styles table and tree headers, menus, tooltips, tags, sliders and progress bars as Platinum, and unselected tabs in dark mode meet 4.5:1.
    - macOS follows Sonoma AppKit: SF Pro at 13px, hairline-outlined push buttons, accent-filled default buttons, pop-up buttons, segmented tabs above their panel, and translucent menus and popovers.
    - GitHub uses Primer's roles: blue for links, focus and selected states, green limited to the primary button, the meter and success states, and Primer's grey and danger buttons.
    - Vercel uses current Geist colors and menus, VS Code follows Light Modern and Dark Modern (26px controls at 13px, secondary buttons, editor-style tabs), Cloudflare no longer uses orange for selected items and has Kumo's 26, 36 and 40px controls, Material uses the Material 3 baseline scheme, and High Contrast keeps radios round and muted text above 7:1.
    - Popovers, toasts and table headers are styled on the elements that draw them in the themes that style them: `.rui-popover`, `.rui-toast` and `.rui-table__column`.
    - The sidebar stylesheet is layered in `@layer components`, so themes can style the active item.

- Updated dependencies [[`c7b9520`](https://github.com/ecopages/radiant/commit/c7b9520b8c3e81383432f31eac3f5b08e6a66cd5), [`a33c600`](https://github.com/ecopages/radiant/commit/a33c60099eb614df9880d1b0a105f13f85143609)]:
    - @ecopages/radiant-ui@0.2.2

## 0.2.1

### Patch Changes

- [#322](https://github.com/ecopages/radiant/pull/322) [`09b2088`](https://github.com/ecopages/radiant/commit/09b208841fca88373ae77c3c9e7db4e4436af225) Thanks [@andeeplus](https://github.com/andeeplus)! - Refine the theme catalog released in 0.2.0.

    - Composite fields draw one frame in every theme, including the classic-theme field treatments, and the standalone `rui-date-input` surface follows the same rule.
    - Treegrids read as trees in every theme: no divider under each row, only the header rule. VS Code, GitHub, macOS, Mac OS Classic and Windows 95 add per-level indentation and their native disclosure affordances.
    - Cloudflare's primary orange is `#cc3a00` in light and dark mode (5:1 against white) instead of switching to the brighter orange in dark mode.
    - Polish theme catalog controls across the optional themes.

- Updated dependencies [[`09b2088`](https://github.com/ecopages/radiant/commit/09b208841fca88373ae77c3c9e7db4e4436af225)]:
    - @ecopages/radiant-ui@0.2.1

## 0.2.0

### Minor Changes

- [#306](https://github.com/ecopages/radiant/pull/306) [`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821) Thanks [@andeeplus](https://github.com/andeeplus)! - Radiant UI now ships one OKLCH-derived Radiant Default theme with stronger control boundaries and shared accessibility support. `@ecopages/radiant-themes` adds High Contrast, Windows 95, Mac OS Classic, macOS, and Material Design alongside GitHub, VS Code, and Vercel. Each optional theme includes its own font stacks, a compact variant, and component-specific styling where needed.

    If your app used an earlier Radiant palette or preset export, switch to the single default theme and tune `--rui-primary`, `--rui-secondary`, and `--rui-neutral`, or install `@ecopages/radiant-themes/<theme>` for a complete visual system. For compact spacing, import `@ecopages/radiant-ui/tokens/spacing/compact` after Radiant Default, or use a complete theme's `/compact` export, such as `@ecopages/radiant-themes/github/compact`. See the [theme migration guide](https://radiant.ecopages.app/docs/getting-started/theming).

- [#306](https://github.com/ecopages/radiant/pull/306) [`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821) Thanks [@andeeplus](https://github.com/andeeplus)! - Rework Windows 95 around its native two-tone bevels, and Mac OS Classic as Mac OS 9 Platinum, using the Mac OS 8 Human Interface Guidelines metrics: seven system greys, black-outlined push buttons with a default ring, bevelled check boxes, shaded radios, trapezoid tabs, and striped title bars. Their dark modes now use dark fields, which fixes white-on-white select and input text. Button treatments vary by theme: Cloudflare uses a contrast-safe orange primary fill, VS Code uses its blue fill for dark-mode filled buttons, and Cloudflare, GitHub, and Vercel use saturated fills with white text for dark-mode destructive buttons. Switch tracks are visible again in Cloudflare, Vercel, and macOS, and alerts keep their tone colors.

- [#306](https://github.com/ecopages/radiant/pull/306) [`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821) Thanks [@andeeplus](https://github.com/andeeplus)! - Add Cloudflare, led by Cloudflare orange on Kumo-inspired neutral layers, with blue links and a yellow amber warning.
  Align GitHub's semantic roles with Primer: green primary actions and success, neutral secondary surfaces, blue links,
  and the coral selected-tab underline.

- [#306](https://github.com/ecopages/radiant/pull/306) [`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821) Thanks [@andeeplus](https://github.com/andeeplus)! - Make decorative borders recede. Radiant Default's semantic border alpha drops from 40% to 20%, and GitHub, VS Code, Material Design, and macOS use their subtle divider colors for `--border` instead of the strong control-border color. Control borders stay solid for accessible contrast.

### Patch Changes

- Updated dependencies [[`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821), [`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821)]:
    - @ecopages/radiant-ui@0.2.0
