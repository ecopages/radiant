# @ecopages/radiant-ui

## 0.11.2

### Patch Changes

- [#1017](https://github.com/ecopages/radiant/pull/1017) [`66edd84`](https://github.com/ecopages/radiant/commit/66edd84379fd2cd6a9639430372044558dead2e0) Thanks [@andeeplus](https://github.com/andeeplus)! - - `RuiKnob` and `RuiSlider` take `drag="relative"`, a `scale` (`linear`, `log`, `powerScale()` or your own), `formatValue`, `origin` and `snap="input"`. A value set during a drag is now taken and dragged on from, and disabling a control or making it read-only ends its drag, keeping the value.
    - With `scale` and `drag="relative"`, Shift makes an arrow key finer.
    - A knob or slider no longer writes a `value` outside `min` and `max` back clamped; it only shows it so.
    - `RuiKnob` can be composed from `RuiKnobControl` (with `indicator` and `disc`), `RuiKnobLabel` and `RuiKnobValue`.
    - `RuiSlider` takes `marks`, and an upright one fills its place with a track length of `100%`.
    - `RuiMeter` takes `orientation`. New `RuiLevelMeter` shows channels with peak hold and warm and hot zones at frame rate.
    - `PointerDragController` has a `cancel()` method.
    - Sliders, knobs and meters keep their parts apart in forced colors.

## 0.11.1

### Patch Changes

- [#1016](https://github.com/ecopages/radiant/pull/1016) [`dce7f8a`](https://github.com/ecopages/radiant/commit/dce7f8aff4f37969744c078974c9df75e0ebb87b) Thanks [@andeeplus](https://github.com/andeeplus)! - Three controllers for work that depends on what is in view, in `@ecopages/radiant-ui/controllers`.

    - `createIntersectionController` tells whether any of some elements is in view.
    - `createFrameLoopController` runs a callback on one `requestAnimationFrame` loop for the page, which rests when nothing changes.
    - `createDeferredContentController` (experimental) has content built shortly before it comes into view and removed when it is far, keeping its height.

- [#1014](https://github.com/ecopages/radiant/pull/1014) [`33fc6e3`](https://github.com/ecopages/radiant/commit/33fc6e3f2891238f5ed9fa6c63b1b057ec7085a0) Thanks [@andeeplus](https://github.com/andeeplus)! - `AnnouncerController` also uses the live regions of a view that arrive after it started, as in a `RuiConversation` whose children come later. A message whose region is replaced before it is written waits a moment longer, so that a screen reader hears it.

- [#1012](https://github.com/ecopages/radiant/pull/1012) [`0c82f22`](https://github.com/ecopages/radiant/commit/0c82f221e3927d1d3a66add837fc90a71d31debc) Thanks [@andeeplus](https://github.com/andeeplus)! - A `RuiConversation` written from its parts keeps its place, its focus and typed text when a view around it hydrates. `AnnouncerController` uses the live regions a view writes in the container, marked `data-live-region="polite"` and `data-live-region="assertive"`, instead of adding its own.

- [#1012](https://github.com/ecopages/radiant/pull/1012) [`4bd8e57`](https://github.com/ecopages/radiant/commit/4bd8e5729d627ac4d4390e57a094d58994031542) Thanks [@andeeplus](https://github.com/andeeplus)! - `style-dependencies.json` lists the styles that `toast` and `sidebar` draw in their scripts: those of `button`, and for `toast` also `primitives.css`. An app that imports the styles per component gets the buttons and icons styled.

- [#1013](https://github.com/ecopages/radiant/pull/1013) [`854d5f5`](https://github.com/ecopages/radiant/commit/854d5f5b93658612ecc404617326bbe880be0045) Thanks [@andeeplus](https://github.com/andeeplus)! - Uploads can be stopped. `RuiAttachmentList` and `RuiFileUpload` show a button for it beside the remove button of each file that uploads. The file stays, holds the form back, and has a button to try again.

    - With `manual`, `startUploads({ signal })` stops the uploads it started when `signal` is aborted, such as on `rui-stop` of a composer. Their files wait again, and it gives `false`. Each call has its own promise.
    - With `manual`, the uploads of a `startUploads()` no longer start again when the element comes back to the page. They wait for the next call.
    - `AttachmentsController` has `stop(id)`, and `retry(id)` also starts a stopped file.
    - `RuiAttachmentStop`, `RuiAttachmentRetry` and `RuiAttachmentRemove` are the buttons, for a list of your own.
    - `AttachmentState` and `RuiAttachmentState` have a new value, `stopped`. Add it where your code handles every state, and where it looks for `error` to offer another try.
    - `RuiUploadTexts` has two new words, `stop` and `stopped`. A translated app adds them to `uploadTexts`, or shows them in English. Code that types a full `RuiUploadTexts` does not compile without them.
    - `RuiAttachment` styles its buttons with those of `RuiButton`. If you import the styles of each component, add `@ecopages/radiant-ui/button/styles.css` when you use the new buttons.

## 0.11.0

### Minor Changes

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`7450306`](https://github.com/ecopages/radiant/commit/74503068623af0d8fbbc5d8c8c2844d1b9a9f0b8) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiFileUpload`, a native file input with a drop area and a list. It works in a plain form and in `RuiField`, and applies `accept` and its limits to dropped files. Give it `upload` and it uploads each file, shows progress, offers another try, and puts the string that `upload` returns into the form.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`09acfaf`](https://github.com/ecopages/radiant/commit/09acfaf0bde6448fb702f1782cae1adaffe1fcdd) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiContextMenu`, a menu for what is under the pointer. It opens on a secondary click, a held touch, the context menu key and Shift+F10, and has the keyboard behaviour and look of the menu button.

    `applyFloatingPosition`, `attachFloating` and `PopoverController` can place a surface at a point in an element (`FloatingPoint`) instead of beside the element.

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`40a450b`](https://github.com/ecopages/radiant/commit/40a450bce24fbe21285204c15d162dddef5fa311) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiDetails`, `RuiDetailsSummary` and `RuiDetailsPanel`, a `<details>` in the disclosure's classes that needs no script.

    A `RuiButton` with `aria-disabled="true"` now looks disabled and stays in the tab order. In an interactive `RuiItem`, controls outside the actions stay above the title's link, and a title link with `aria-current="page"` is underlined.

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`f16b3a1`](https://github.com/ecopages/radiant/commit/f16b3a15b80363921f568df7e7e4ed7456969e61) Thanks [@andeeplus](https://github.com/andeeplus)! - Add entries for the parts of a form that need no custom element: `@ecopages/radiant-ui/alert/view` (with `RuiAlertSurface`), `@ecopages/radiant-ui/field/view` (with `RuiStaticField`) and `@ecopages/radiant-ui/one-time-code/view` (`RuiOneTimeCodeInput`). Each is exported from its component's own entry too.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`eac220a`](https://github.com/ecopages/radiant/commit/eac220aa183c129f71e9a03dc713ac8a0d60ed32) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiCard`, `RuiEmptyState`, `RuiSkeleton` and `RuiKbd`, which need no script.

    `RuiAvatar` keeps its initials behind the image, so they show while it loads and when it fails, and takes your own `img` or `picture` as `image`. The avatar is now one image named by `alt`; the `img` inside has an empty `alt`.

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`83dbeb0`](https://github.com/ecopages/radiant/commit/83dbeb04f0ca4ed3df4e485a556ac902c01da42d) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiStaticTable` and its parts, a native table for values that are only read, from `@ecopages/radiant-ui/table/view`. It registers no custom element and needs no script. It is exported from `@ecopages/radiant-ui/table` too.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`1098ad0`](https://github.com/ecopages/radiant/commit/1098ad0a4be85a49e4a49ef3326705ca898fcbb6) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiProgress`, a bar or a ring that shows how far a task has come, or that it is still going when the amount is unknown. It needs no script.

- [#999](https://github.com/ecopages/radiant/pull/999) [`0953c28`](https://github.com/ecopages/radiant/commit/0953c2865cc68545a5f0cb505ef735c0c50194d0) Thanks [@andeeplus](https://github.com/andeeplus)! - Server markup has the same ids on each request.

    - The ids components generate, such as those of a combobox's input and list, were random in each server render, so a page never gave the same HTML twice. They now follow the place of the component in the render when the integration that renders the page passes an `idPrefix`. `uniqueId()` does the same.
    - When server markup is in a page twice, the components give the second copy ids of its own.
    - After hydration the trigger and the search field of a server-rendered `RuiSelect` point `aria-controls` at its list again.
    - A `<label>` right before a server-rendered `RuiCombobox` or `RuiDateField` names the control again after hydration, so a click on the label focuses it.
    - Requires `@ecopages/jsx` and `@ecopages/radiant` with `createRenderId`.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`292be7e`](https://github.com/ecopages/radiant/commit/292be7e5b6315b21fd735bbdf2e8ad647eb59bf4) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiStepper`, `RuiTimeline`, `RuiRating`, `RuiRatingInput`, `RuiOneTimeCode`, `RuiToggleGroup`, `RuiScrollArea` and `RuiItem`. The stepper, timeline, rating, scroll area and item need no script.

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`2b00028`](https://github.com/ecopages/radiant/commit/2b00028f98f07501333556c62151d48398d262ea) Thanks [@andeeplus](https://github.com/andeeplus)! - `@ecopages/radiant-ui/pagination/view` exports the parts `RuiPagination` is drawn with, without its custom element: `RuiPaginationList`, `RuiPaginationLink`, `RuiPaginationEllipsis` and `getPageItems`, to draw a pagination of real links that needs no script. Its gaps now stay in a narrow row that shows no page position.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`22009ae`](https://github.com/ecopages/radiant/commit/22009ae326a3a2ba7ca155a7be140a0f9db16b51) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `HoverIntentController`, which opens and closes a surface as the pointer or focus moves over its trigger. The tooltip, hover card and navigation menu use it.

    - `RuiTooltip` takes `closeDelay`, in milliseconds. Default: `80`.
    - A hover card stays open while its trigger or its content has keyboard focus and the pointer leaves, and closes when focus leaves its content.
    - A navigation menu panel opened on hover stays open while something in it has keyboard focus.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`4ec2002`](https://github.com/ecopages/radiant/commit/4ec2002b8d1b67eecab8f9e39ceb3e89580759b5) Thanks [@andeeplus](https://github.com/andeeplus)! - Add the parts of a chat:

    - `RuiMessage` and its parts, with no script.
    - `RuiAttachment` and its parts, for a file in a message or a form. `state` shows whether it is waiting, uploading, failed or done.
    - `RuiConversation`, a log that follows new messages while the reader is at the end and not working in a control inside it, and reads a streamed reply out once it is complete. Its parts, such as `RuiConversationJump`, let you replace the button or leave it out.
    - `RuiComposer`, a message form with a growing text field, tools, and send and stop. The text field keeps focus when the reader sends or stops, and stop is there from the moment of sending. Build it from its props, or from parts such as `RuiComposerInput` and `RuiComposerSend`: leave `RuiComposerStop` out in an app that cannot cancel.
    - `RuiAttachmentList` and `RuiAttachmentInput`, for the files of a form. They come from the dialog, a drop or a paste. Give the list `upload` and it uploads each one, and holds the form back until they are there. `createAttachmentsController` does the same for a list of your own.

    Add `RuiIconArrowUp` and `RuiIconStop`. `StickToBottomController` does not follow while focus is on something inside the scroller, and `unseen` counts every item a render adds at the end, also above a busy one that stays last or a comment the renderer keeps there.

    Add `enctype` to `RuiComposer` and `RuiForm`, for a form that sends files without the script.

- [#1004](https://github.com/ecopages/radiant/pull/1004) [`a485b1f`](https://github.com/ecopages/radiant/commit/a485b1f9d5d13386597d3c3cd7fffa3a612b4f9b) Thanks [@andeeplus](https://github.com/andeeplus)! - `@ecopages/radiant-ui/breadcrumb/view` exports the breadcrumb's parts without its custom element, with `RuiBreadcrumbNav` for the trail's landmark, to draw a trail that needs no script.

### Patch Changes

- [#1008](https://github.com/ecopages/radiant/pull/1008) [`ba54bb4`](https://github.com/ecopages/radiant/commit/ba54bb428c992ce114b136f79f2e20ef59ab33f1) Thanks [@andeeplus](https://github.com/andeeplus)! - Options and tags keep an id of their own when the list changes. In a `RuiCombobox` or `RuiSelect` whose options were replaced, two options could share an id, and a screen reader could announce the wrong one.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`d378e6c`](https://github.com/ecopages/radiant/commit/d378e6c5a042a5cc639fe51bd1b3e6862919aa97) Thanks [@andeeplus](https://github.com/andeeplus)! - Split the field element into smaller modules, with no change in behaviour.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`eac220a`](https://github.com/ecopages/radiant/commit/eac220aa183c129f71e9a03dc713ac8a0d60ed32) Thanks [@andeeplus](https://github.com/andeeplus)! - `@ecopages/radiant-ui/icons` works again: the package had its types but not its code.

- [#1002](https://github.com/ecopages/radiant/pull/1002) [`cb73261`](https://github.com/ecopages/radiant/commit/cb73261e8161d3212de5d7ab7bfaaad006189ddd) Thanks [@andeeplus](https://github.com/andeeplus)! - A closed `RuiSelect` no longer names a list that is not in the page in `aria-controls`.

- [#998](https://github.com/ecopages/radiant/pull/998) [`81157c5`](https://github.com/ecopages/radiant/commit/81157c55f1a1885ed5f9736efb066ee801b633a9) Thanks [@andeeplus](https://github.com/andeeplus)! - `RuiField` no longer warns that a control has no name while a render is still assigning it, as when fields are reordered, and `RuiForm` keeps the registration of a control that is replaced in the same render that removes another field.

- [#1009](https://github.com/ecopages/radiant/pull/1009) [`0a70376`](https://github.com/ecopages/radiant/commit/0a7037640b0be30f04a7e691b9c9b9aeb50493ff) Thanks [@andeeplus](https://github.com/andeeplus)! - The live regions of `AnnouncerController` are `<span>` elements instead of `<div>`. A view that hydrates around an element with such regions can then tell them from the element's own `<div>` children, and keeps those.
- Updated dependencies [[`8b5cfed`](https://github.com/ecopages/radiant/commit/8b5cfed6fbbb59502f8ac2a81f0dcb8d1c84ae5d), [`6cd8966`](https://github.com/ecopages/radiant/commit/6cd8966a9ec3126bc351dede83f44e1f938a9105), [`e7065cd`](https://github.com/ecopages/radiant/commit/e7065cdf4e5965bcd8084bc93014c84af8bcc60a), [`b471c88`](https://github.com/ecopages/radiant/commit/b471c8880208301ec6889b58b7b69a771416b634), [`5eca1c3`](https://github.com/ecopages/radiant/commit/5eca1c3d5ddc3cb3843d98334708319b6a29a6b6), [`cfa6a65`](https://github.com/ecopages/radiant/commit/cfa6a655d83cc1ca2dfea9b6633d3d02ce3f1a8f)]:
    - @ecopages/jsx@0.17.0
    - @ecopages/radiant@0.17.0
    - @ecopages/signals@0.17.0

## 0.10.0

### Minor Changes

- [#958](https://github.com/ecopages/radiant/pull/958) [`dc4a715`](https://github.com/ecopages/radiant/commit/dc4a715fce6b86492bc77cbe2322a6b3ea3f2f55) Thanks [@andeeplus](https://github.com/andeeplus)! - Add a Drawer, and hold the page properly behind every modal.

    - `RuiDrawer` opens from any edge, closes on Escape, the backdrop, a close button or a drag, and is styled in every theme.
    - The Sidebar's mobile drawer takes focus, keeps Tab inside and returns focus on close. Escape closes a tooltip or menu open inside it first.
    - **Behaviour change:** the page behind an open dialog, drawer or mobile Sidebar is now `inert`, and does not scroll. `rui-toaster` stays usable. When upgrading, add `data-modal-keep` to anything else that must stay usable, such as a `portal-container` outside the dialog.
    - The dialog or drawer opened last is painted on top, wherever it sits in the page.
    - `ModalController` in `@ecopages/radiant-ui/controllers` does the same for your own modals.

- [#965](https://github.com/ecopages/radiant/pull/965) [`e1d3eb2`](https://github.com/ecopages/radiant/commit/e1d3eb2dc95f4d3685a96b11623243d7a186e539) Thanks [@andeeplus](https://github.com/andeeplus)! - Give the Sidebar a configurable shortcut, and a resize handle in every open mode.

    - **Behaviour change:** Cmd or Ctrl plus B no longer toggles the Sidebar by default. Set `shortcut="mod+b"` to keep it, or choose another key.
    - The shortcut leaves text fields and keys that were already handled alone, and never hides a pane with `collapsible="off"` on desktop.
    - `resizable` also works with `collapsible="icon"` and `"full"` while the pane is open, and the pane keeps up with the pointer during a drag.
    - `defaultWidth` applies when the Sidebar is rendered in the browser. It started at 256 pixels before.
    - An uncontrolled Sidebar that is moved in the page keeps its open state and follows `mobileDefaultOpen`.
    - A Sidebar with a `mobileBreakpoint` below 768 pixels shows its pane in the widths between.
    - `HotkeyController` leaves alone keys typed in a text field inside an open shadow root.

### Patch Changes

- [#962](https://github.com/ecopages/radiant/pull/962) [`ba666d6`](https://github.com/ecopages/radiant/commit/ba666d63c4b9c190836acec8a4f3da4cab16ebff) Thanks [@andeeplus](https://github.com/andeeplus)! - Add an opt-in `topLayer` prop to Dialog, Drawer and the Sidebar's mobile drawer.

    - It shows the open modal in the browser's top layer, so an ancestor with `transform`, `filter` or `contain` no longer confines or clips it. Toasts and modals opened over it stay on top.
    - Popups that other libraries add to `document.body` are painted behind such a modal, so it is off by default.
    - `ModalController` takes the same choice as `getTopLayer`.
    - A dialog opened inside the Sidebar's mobile drawer now covers the screen and not only the pane.

- [#961](https://github.com/ecopages/radiant/pull/961) [`8cc36bf`](https://github.com/ecopages/radiant/commit/8cc36bf4e6e379501468aa1c8d84f230675699df) Thanks [@andeeplus](https://github.com/andeeplus)! - Tabs now work inside the panel of other tabs. Selecting an inner tab no longer hides the content of both, and inner tabs keep the look of their own variant in every theme.

- [#966](https://github.com/ecopages/radiant/pull/966) [`14cdfdf`](https://github.com/ecopages/radiant/commit/14cdfdf9da869dd3cd80039dd8237d35f68155bc) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix the navigation menu's values and semantics, and what a tooltip does to its trigger.

    - A trigger and panel `value` that contains a quote works. It threw a `SyntaxError` before.
    - Triggers no longer carry `aria-haspopup`: their panel holds links, not a menu. `aria-expanded` and `aria-controls` describe it.
    - A tooltip keeps the ids its trigger lists in `aria-describedby`, so a tooltip around a field's input no longer silences the field's description and error.
    - A tooltip stays while its trigger has keyboard focus, even when the pointer crosses it.
    - `RuiNumberFieldViewProps` is exported from `@ecopages/radiant-ui/number-field`.

- Updated dependencies [[`5c81430`](https://github.com/ecopages/radiant/commit/5c814301fe0c5fd71d41d3692b1949fdd53d2ee6)]:
    - @ecopages/jsx@0.16.3
    - @ecopages/radiant@0.16.3
    - @ecopages/signals@0.16.3

## 0.9.0

### Minor Changes

- [#933](https://github.com/ecopages/radiant/pull/933) [`6426e05`](https://github.com/ecopages/radiant/commit/6426e05683559031db6d4f3a4bbf0ce6e22dbaf6) Thanks [@andeeplus](https://github.com/andeeplus)! - App handlers inside components now run, and component hosts hear only their own value events. Upgrade `@ecopages/jsx`, `@ecopages/radiant` and `@ecopages/radiant-ui` together. This needs the `on:*` listeners on the element that `@ecopages/jsx` adds in the same release.

    - `on:click`, `on:input` and `on:change` work on your own elements inside a select or combobox popup, portaled or not, and `on:click` works on `RuiSelectClear`, `RuiComboboxClear` and `RuiTagRemove`.
    - `onClick` on a `RuiButton` toggle inside `RuiToolbar` now runs, and sees the new `aria-pressed`. The toolbar writes the pressed state after the button's listeners, so `stopPropagation()` in that handler leaves other exclusive toggles pressed. Toggle clicks now also reach listeners above the toolbar, which the toolbar used to stop.
    - `input` and `change` from parts inside a select, combobox, date field or date range picker no longer reach listeners on its host, apart from those of a search text box. Listen for the host's own events and read `event.target.value`.
    - A dialog still closes, and a menu button or menubar still chooses an item, when your `onClick` removes the element it was clicked on.

    Check in your app: your `onClick` now runs before the component reacts, so a select trigger still reads `aria-expanded="false"`, `stopPropagation()` there stops the component, and disabling a menu item there stops it from being chosen.

### Patch Changes

- [#933](https://github.com/ecopages/radiant/pull/933) [`660110c`](https://github.com/ecopages/radiant/commit/660110c730ceda3b5310b683f7778f5be85bd81b) Thanks [@andeeplus](https://github.com/andeeplus)! - In the built-in form store, the error of a validated path now follows its control's native validity when the control registers or finishes loading. An error from a fact the app reported no longer stays after the control loads as valid, and a control that loads as invalid now shows its error. The resolver is not called for this.

    A fact reported during a submission whose resolver rejects is still shown.

- Updated dependencies [[`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e), [`6426e05`](https://github.com/ecopages/radiant/commit/6426e05683559031db6d4f3a4bbf0ce6e22dbaf6), [`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e), [`6426e05`](https://github.com/ecopages/radiant/commit/6426e05683559031db6d4f3a4bbf0ce6e22dbaf6), [`858c804`](https://github.com/ecopages/radiant/commit/858c80456606c73168192b0751d379852709103e)]:
    - @ecopages/signals@0.16.0
    - @ecopages/radiant@0.16.0
    - @ecopages/jsx@0.16.0

## 0.8.13

### Patch Changes

- [#931](https://github.com/ecopages/radiant/pull/931) [`c0bc859`](https://github.com/ecopages/radiant/commit/c0bc8591a86280c72c54c155c068d6461bd3b273) Thanks [@andeeplus](https://github.com/andeeplus)! - A control whose custom element is not defined yet is no longer reported as valid. Nothing is reported for it until it is defined, so a fact your app reported for its path stays. The form's own store now uses that fact meanwhile, and a form registration with no `getValidity` reader no longer reports `null`.

    Server-rendered chip remove buttons now include the chip's label, as they do in the browser.

## 0.8.12

### Patch Changes

- [#929](https://github.com/ecopages/radiant/pull/929) [`a2ff010`](https://github.com/ecopages/radiant/commit/a2ff010aaf884a4a4c450d1190cca14ab0d52348) Thanks [@andeeplus](https://github.com/andeeplus)! - Rendering an empty child again no longer clears nodes other code added to that element, so a parent re-render keeps a field's error message, the chips of a select, combobox or tag group, and the select and slider values. `rui-combobox` also updates the selected label in its input when the option is relabelled or arrives after the value was set.

    Chip remove buttons can be translated, also in server markup, with a `removeLabel` template such as `Retirer {label}`: on `RuiSelect`, `RuiCombobox`, `RuiEmbeddedTagGroup`, `RuiTag` and `rui-tag-group` (`remove-label`).

    `rui-field` seeds its control from the server's `data-default-value` again when no `defaultValue` is set, so server-printed values no longer come up empty.

    `rui-field` leaves `requiredText` unset unless you set it, and still says "Required", so an app can apply its own translation to the fields that set none.

- Updated dependencies [[`a2ff010`](https://github.com/ecopages/radiant/commit/a2ff010aaf884a4a4c450d1190cca14ab0d52348)]:
    - @ecopages/jsx@0.15.4
    - @ecopages/radiant@0.15.4
    - @ecopages/signals@0.15.4

## 0.8.11

### Patch Changes

- [#927](https://github.com/ecopages/radiant/pull/927) [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0) Thanks [@andeeplus](https://github.com/andeeplus)! - An authored `aria-describedby` id that starts with `rui-option-description-` or `rui-required-` is no longer removed from a radio, a checkbox, an option or a required group. Only the ids the library generated are removed.

- [#927](https://github.com/ecopages/radiant/pull/927) [`dda1606`](https://github.com/ecopages/radiant/commit/dda16065ff395e2f26c332549bb44a9f715407d4) Thanks [@andeeplus](https://github.com/andeeplus)! - A single-mode `rui-combobox` with a selection opens with every option and the selected one marked, instead of only the selected one. Filtering starts once the text in the input is edited. The first Arrow Up or Arrow Down press over the selected label moves to the selected option. The combobox marks that input with `data-rui-selection-text`, which `rui-autocomplete` reads as an empty query.

- [#927](https://github.com/ecopages/radiant/pull/927) [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0) Thanks [@andeeplus](https://github.com/andeeplus)! - `RuiEmbeddedTagGroup`, the chip wrapper of a composed multiple select or combobox, is exported from `@ecopages/radiant-ui/select` and `@ecopages/radiant-ui/combobox`. Importing it from there defines no `rui-tag-group` element, unlike `RuiTagGroup embedded` from `./tag-group`.

- [#927](https://github.com/ecopages/radiant/pull/927) [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-field` keeps the `id` you write on its description and error elements, and describes the control with it.

    For a control host that paints its own ARIA, `fieldAria` and `fieldAriaBindings` keep the `aria-describedby` already on the target: the field lists those ids ahead of its own on `fieldContext.describedBy`, and lists none until the target has rendered. `fieldAriaBindings` no longer removes the target's authored attributes before the field publishes.

- [#927](https://github.com/ecopages/radiant/pull/927) [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0) Thanks [@andeeplus](https://github.com/andeeplus)! - A required `rui-field` around a control host that paints its own ARIA on a `group` or `list` target now says so: the id of a hidden `Required` text is part of `fieldContext.describedBy`, so `fieldAria(field, 'group')` and `fieldAriaBindings(selector, 'group')` put it on the target.

- [#927](https://github.com/ecopages/radiant/pull/927) [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0) Thanks [@andeeplus](https://github.com/andeeplus)! - Keyboard focus on a remove button of a select or combobox chip, from before the chips were first painted, moves to the painted remove button of the same value instead of being left on a hidden one, and Enter or Space there removes the chip.

- [#927](https://github.com/ecopages/radiant/pull/927) [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0) Thanks [@andeeplus](https://github.com/andeeplus)! - A key press on a stepper while its button is held with the pointer ends the pointer press, so each sends its own `change`, and the held button stops repeating. `RepeatController` calls `onEnd` for each of the two presses. On a number field, starting a press on one stepper also ends a press on the other, by key or pointer, so each reports its own value. `RepeatController` gains `end()`, which ends the press in progress.

- [#927](https://github.com/ecopages/radiant/pull/927) [`f70be09`](https://github.com/ecopages/radiant/commit/f70be0965893164b1d17c8a184f0bfd85fea52d0) Thanks [@andeeplus](https://github.com/andeeplus)! - Two English strings can now be set, with the same text as the default:

    - `selectedOptionsLabel` on `RuiSelect` and `RuiCombobox` names the chip list of a multiple selection with `options` (`'Selected options'`).
    - `requiredText` on `rui-field` (attribute `required-text`) is the hidden text that says a required `group` or `list` is required (`'Required'`).

    A painted chip list also follows a later change of its wrapper's `label`.

## 0.8.10

### Patch Changes

- [#921](https://github.com/ecopages/radiant/pull/921) [`3b87e8e`](https://github.com/ecopages/radiant/commit/3b87e8ec472f0b9b09d3a6ba53e501708337fecb) Thanks [@andeeplus](https://github.com/andeeplus)! - Close four accessibility gaps:

    - A further `rui-toaster` on the page names its region `Notifications 2`, `Notifications 3` and so on, so each landmark has its own name. A single toaster is still `Notifications`.
    - A required `rui-checkbox-group` in a `RuiField`, and a `rui-tag-group` that is `required` or in a required `RuiField`, says so in the description of its group or list with a hidden `Required` text, after the descriptions already there.
    - Every month of a multi-month `RuiCalendar` has weekday column headers. Those after the first are visually hidden by the new `rui-calendar__weekdays-assistive` class of `calendar.css`.
    - A selected tag keeps the `Selected` start of its `aria-description` when a render rewrites or removes the authored one. One with an `aria-describedby`, which overrides `aria-description`, is also described by a hidden `Selected` text, before your ids.

    Moving focus to a radio group field, as `focusField` does after a failed submit, lands on the checked radio instead of the first enabled one.

- [#906](https://github.com/ecopages/radiant/pull/906) [`e83e92d`](https://github.com/ecopages/radiant/commit/e83e92dac957e251cec757b45768bb335d8c11db) Thanks [@andeeplus](https://github.com/andeeplus)! - Show the clear button of `RuiSelect` and `RuiCombobox` only while the pointer is over the control or focus is inside it, and always on a device that cannot hover. At rest it is transparent but stays in the tab order and the accessibility tree.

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

- [#922](https://github.com/ecopages/radiant/pull/922) [`54a0f3e`](https://github.com/ecopages/radiant/commit/54a0f3e6c175d20194f8e73e944e0d3ea9e52968) Thanks [@andeeplus](https://github.com/andeeplus)! - Bundle the `RuiField` value adapter of a control with that control. An app no longer ships the adapters of the controls it does not import.

    For server-rendered markup of a control whose entry is never imported in the browser, the field still reads and writes a `rui-checkbox`, `rui-checkbox-group`, `rui-switch`, `rui-radio-group` or `rui-number-field` through its native inputs, and now keeps what the visitor chose in them before the scripts loaded. A `rui-select`, `rui-combobox`, `rui-listbox`, `rui-tag-group`, `rui-slider`, `rui-knob` or date control now needs its entry: without it the form submits the markup's `value` attribute as a string (empty without one), no longer as a list or a number, and the field writes nothing into it. A disabled date field or date range picker is then not seen as disabled, so its value is still submitted.

- [#913](https://github.com/ecopages/radiant/pull/913) [`33ccbca`](https://github.com/ecopages/radiant/commit/33ccbca8e9b20355a46c418fea50765da1b114a1) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep the `pattern` rule of `RuiField` through server rendering. A `RegExp` reached the client as `{}`, so the hydrated field did not validate it. It now keeps its source, flags and message. Server-rendered rules also reach a field whose element was defined before the browser finished parsing its markup, which used to drop all of them.

- [#924](https://github.com/ecopages/radiant/pull/924) [`eca5591`](https://github.com/ecopages/radiant/commit/eca55913687b59b821b9014843401c384dcf3329) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix these defects:

    - After `setItems()`, a `RuiField` moves the tag group's label, description, error and `Required` text to the visible list, not the hidden authored one.
    - `RuiField` keeps the ids you list in a control's `aria-describedby`, and adds and removes only its own after them, keeping one that only starts with `rui-field-`.
    - A `rui-toaster` with a `container` no longer leaves a toast subscription behind when it disconnects.
    - A radio added after `rui-radio-group` connects takes the group's `name`, `checked` and `disabled` at once.
    - Each month grid of `RuiCalendar` is named by its month and year.
    - `fieldContext` gives consumers a hydrated `rules.pattern` as a `RegExp`, as its type says, not as `{ source, flags }`.

- [#895](https://github.com/ecopages/radiant/pull/895) [`953f449`](https://github.com/ecopages/radiant/commit/953f449b5235c209303e195575fa18623e15cea2) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-number-field` now matches the Base UI number field in three ways. A typed number outside `min-value`..`max-value` is clamped to the nearest bound when it is committed (Enter or blur), before `change` reaches a listener on the field or a bubble listener above it; a number off the step grid is still kept as typed, and empty or non-numeric input is unchanged. A new `stepper-layout="sides"` attribute (`stepperLayout` on `RuiNumberField`) puts the decrement before the input and the increment after it; the default `end` keeps the current layout. A stepper press now dispatches `input` on each step but `change` once when the press ends, where it used to dispatch `change` on every step of a held press, so a listener that counted per-step `change` events should read `input` instead. `RepeatController` gains an optional `onEnd` callback that runs when a press, key press or click ends; a key press also ends when the button loses focus, or when the other of Enter and Space, or a pointer press, starts before its release, so overlapping Enter and Space presses send one `change` each.

- [#918](https://github.com/ecopages/radiant/pull/918) [`95add62`](https://github.com/ecopages/radiant/commit/95add623ff8fa0b7c7f635d9129a3b23e67cf6d6) Thanks [@andeeplus](https://github.com/andeeplus)! - Accept a `description` on the options of `RuiRadioGroup`, `RuiCheckboxGroup` and `RuiListbox`, and so of `RuiSelect` and `RuiCombobox`. It renders under the label and describes the radio, checkbox or option without joining its name. The select trigger, chips and combobox input show the label only, and typing matches the label.

    A `RuiField` around a hand-written `rui-radio-group` now puts its label, description and error links and its invalid and required state on the `[data-radio-group-root]`, as it does for `RuiRadioGroup`, not on a radio. As there, a press on the field label now focuses nothing.

- [#901](https://github.com/ecopages/radiant/pull/901) [`7b34619`](https://github.com/ecopages/radiant/commit/7b3461964efd9c968b1b945e441e22bfeccffbb9) Thanks [@andeeplus](https://github.com/andeeplus)! - Ship the MIT `LICENSE` file in the package, as the other published packages do.

- [#924](https://github.com/ecopages/radiant/pull/924) [`ee532bd`](https://github.com/ecopages/radiant/commit/ee532bd464b04370374d756c36a3150b099b9ddd) Thanks [@andeeplus](https://github.com/andeeplus)! - A single select or combobox no longer loads the tag group element, its reorder code or the chip list, which makes `@ecopages/radiant-ui/select` and `@ecopages/radiant-ui/combobox` about 27 KiB smaller each, minified.

    A multiple select or combobox loads the code that paints its chips on demand, so the chips are painted shortly after the element connects instead of as it connects. Importing `@ecopages/radiant-ui/select` or `@ecopages/radiant-ui/combobox` no longer defines `rui-tag-group`: import `@ecopages/radiant-ui/tag-group` to use that element.

- [#904](https://github.com/ecopages/radiant/pull/904) [`36c1e67`](https://github.com/ecopages/radiant/commit/36c1e67bee946cdf1c6a712d2d83419a1d9b3d3f) Thanks [@andeeplus](https://github.com/andeeplus)! - Render the `RuiTextarea` value as native textarea content so it is available before hydration. Preserve leading line breaks in server-rendered textarea content and keep pre-hydration edits when the authored value uses CRLF line endings.
- Updated dependencies [[`36c1e67`](https://github.com/ecopages/radiant/commit/36c1e67bee946cdf1c6a712d2d83419a1d9b3d3f)]:
    - @ecopages/jsx@0.15.3
    - @ecopages/radiant@0.15.3
    - @ecopages/signals@0.15.3

## 0.8.9

### Patch Changes

- [#885](https://github.com/ecopages/radiant/pull/885) [`6d3d60b`](https://github.com/ecopages/radiant/commit/6d3d60bdefb492f581e6f7b2a9f3e390fb108233) Thanks [@andeeplus](https://github.com/andeeplus)! - An invalid `rui-checkbox-group` in a `rui-field` now marks each checkbox `aria-invalid="true"` and leaves the group root without `aria-invalid`. The root has `role="group"`, which does not support `aria-invalid` (WAI-ARIA 1.2), so an invalid group was never announced. The root keeps `aria-labelledby` and `aria-describedby`. Clearing the error removes `aria-invalid` from every checkbox, and a checkbox added later is marked too.

    An invalid `rui-date-input`, `rui-date-field` or `rui-date-range-picker` now renders `aria-invalid="true"` on each segment (`spinbutton`, or `textbox` on iOS) and its `role="group"` root no longer carries `aria-invalid`, so an invalid date is announced. The date input reads the field's state from `fieldContext`, so a segment it renders again keeps the attribute. The bordered surface of each date control now shows the `error` border while a segment is invalid, as the Date Field docs already said.

    The rule is one for every target: a `group` or `list` target never carries `aria-invalid`. The tag list (`list`) has none either, as its tags (`listitem`) do not support it; the error reaches it through `aria-describedby`. `rui-radio-group` (`radiogroup`), the select trigger and the other targets keep it on themselves.

    `fieldAria(field, role)` and `fieldAriaBindings(selector, role)` take an optional role of the target a host paints and omit `aria-invalid` for `group` and `list`, so a host that paints its own ARIA follows the same rule. When a host starts painting its own ARIA after the field first painted it, the field also takes back the `aria-invalid` it wrote on the controls that host holds. Mark the controls such a group holds from `field.invalid`:

    ```tsx
    <div role="group" {...fieldAria(field, 'group')}>
    	<input aria-label="Hours" aria-invalid={field?.invalid ? 'true' : undefined} />
    </div>
    ```

- [#881](https://github.com/ecopages/radiant/pull/881) [`501c575`](https://github.com/ecopages/radiant/commit/501c575834b5d99dfe80d3267c0c4a47a3aee5d4) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-knob`, `rui-slider`, `rui-window-splitter` and the `rui-sidebar` resize handle fire `rui-drag-start` and `rui-drag-end` around a pointer drag. Both are bubbling, composed `CustomEvent`s. `rui-drag-start` carries `{ pointerId, value }` with the value before the drag, fired before the press moves anything. `rui-drag-end` carries `{ pointerId, reason, before, value }`, fires once per drag with `reason` of `release`, `cancel` or `destroy`, and on the knob and slider comes before the restoring `input` of a cancel and before the `change` of a release. A sidebar press fires nothing unless `collapsible` is `off`, and the splitter and sidebar add no cancel restore. The detail types are `RuiDragStartDetail<V>` and `RuiDragEndDetail<V>`; the sidebar and splitter value is a `number` (the sidebar in pixels), the slider's a `number[]`.

    `input` and `change` are unchanged. A slider track press now sets `data-dragging` from the press, and a key pressed during a slider drag no longer ends it. The slider track, the splitter separator and the sidebar resize handle set `touch-action: none`, so a touch drag on them is not taken by page scrolling.

- [#888](https://github.com/ecopages/radiant/pull/888) [`48aacbf`](https://github.com/ecopages/radiant/commit/48aacbf5100a7c3dc639cbe8212ada3ec614756b) Thanks [@andeeplus](https://github.com/andeeplus)! - The label of a `RuiField` now has a `for` only when its control is labelable (a native input, button, select, textarea, or a form-associated host). Before, `for` named the ARIA target even when that was a `div`, so the label of a checkbox group, a radio group, a tag group, a date input, a select or a listbox pointed at an element no label can label (`label.control` was `null`, which validators flag). Those controls are still named by `aria-labelledby`, and pressing the label still focuses what it focused before. A `for` the field wrote earlier is taken back when the control stops being labelable, and one the author set stays. A host that paints its own ARIA gets a `for` only when its target is in the document at the field's sync, so a target rendered afterwards has none and is named by `aria-labelledby`. `focusTargetOnLabelPress` takes an optional `getTarget` for a label with no `for`.

- [#883](https://github.com/ecopages/radiant/pull/883) [`fe685f6`](https://github.com/ecopages/radiant/commit/fe685f652e71290a62416bd99a36cd5ebeb51a95) Thanks [@andeeplus](https://github.com/andeeplus)! - Pressing the label of a select now focuses its trigger. The trigger is a `div`, which a browser does not focus from a label, so the press did nothing and ended the field visit when it came from inside the field. A label bound to any focusable control that is not labelable now focuses it, in a `RuiField` or beside a control that wires its own label, including a host's own ARIA target. A label bound to a group of controls (a `fieldset`, or the `group`, `radiogroup` or `list` role) still focuses nothing, even when the group root has a `tabIndex`. A target marked `aria-disabled="true"`, itself or through an ancestor, is not focused, and a press on a link or button inside the label is left to it.

## 0.8.8

## 0.8.7

### Patch Changes

- [#875](https://github.com/ecopages/radiant/pull/875) [`b7c9120`](https://github.com/ecopages/radiant/commit/b7c9120d78fd67a88079e63b3505704baf07a9be) Thanks [@andeeplus](https://github.com/andeeplus)! - `RuiBadge` adds `info`, `success` and `warning` variants. They paint with the same status container roles as `RuiAlert` (`info-container` and `on-info-container`, and the same pair for `success` and `warning`), so they follow the theme, the color scheme and forced colors.

## 0.8.6

### Patch Changes

- [#871](https://github.com/ecopages/radiant/pull/871) [`9e8d8de`](https://github.com/ecopages/radiant/commit/9e8d8def6c69bb4231f2d9b90a10b2f297638ef4) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix the command palette's search row. The input no longer shows its own field frame and focus ring inside the row, which drew a second box and a double ring under some stylesheet orders and themes; focus now shows as one line under the row. The close button is centred on the row, and a theme's dialog padding, such as Material's, no longer insets the palette.

- [#871](https://github.com/ecopages/radiant/pull/871) [`b1d906c`](https://github.com/ecopages/radiant/commit/b1d906c62f60d4324bf877859d5628fb2301cdd9) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix a native form reset inside `rui-form` for `rui-switch`, `rui-checkbox` and `rui-checkbox-group`. The browser resets only their inner checkboxes, so a control whose form default is on came back off: the form found its own state unchanged and wrote nothing back. The form now reads and writes the inner checkboxes these controls submit, so they return to the form's defaults.

## 0.8.5

### Patch Changes

- [#868](https://github.com/ecopages/radiant/pull/868) [`9171d00`](https://github.com/ecopages/radiant/commit/9171d00113d61976478b753e370251b4b0282e1b) Thanks [@andeeplus](https://github.com/andeeplus)! - Command palette recents now keep an item's `data` when it is JSON, so selecting a recent hands `rui-select` the same item as the first time.

## 0.8.4

### Patch Changes

- [#866](https://github.com/ecopages/radiant/pull/866) [`5473823`](https://github.com/ecopages/radiant/commit/54738232babc92ccc8cd24a538b4984dc959081b) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiCommandPalette` (`@ecopages/radiant-ui/command-palette`), a search-engine-agnostic command palette: a trigger opens a modal dialog with an accessible combobox input and grouped results, calls your `search(query, { signal })` with a debounce and a guard that drops out-of-date results, and emits `rui-select` without navigating. It also adds `highlightText` and `splitHighlight` for `<mark>` highlighting, and `RuiIconSearch` (from `@ecopages/radiant-ui/icons`).

- [#866](https://github.com/ecopages/radiant/pull/866) [`98fb057`](https://github.com/ecopages/radiant/commit/98fb057d7aecb34413382cef72ad72253118942b) Thanks [@andeeplus](https://github.com/andeeplus)! - Hide an open popup while its anchor is out of view. A select, combobox, menu, popover or tooltip whose anchor is scrolled out of the viewport, or clipped by an ancestor's overflow, no longer stays pinned to the edge of the screen: it stays open with `visibility: hidden` and `data-anchor-hidden`, and shows again when the anchor scrolls back into view.

## 0.8.3

### Patch Changes

- [#864](https://github.com/ecopages/radiant/pull/864) [`08f2e99`](https://github.com/ecopages/radiant/commit/08f2e9959988eaf65a5287f3304ecdfcd22bb36e) Thanks [@andeeplus](https://github.com/andeeplus)! - Report one focus and one blur per field visit to the form store. This is breaking for a custom `FormStateStore`, which gains two members: `focus(path, { source })` and `getFocusedPath()`. Radiant's own `FormStore` implements both.

    `rui-field` now uses the new `FocusWithinController`: it calls `store.focus(path, { source })` once when focus comes into the field from outside it, and `store.blur(path)` once when focus leaves it, with the blur of the field focus left reported before the focus of the next. A move between the control's own elements, or into the portaled popup of a `rui-select`, `rui-combobox` or `rui-date-range-picker` it owns and back, is the same visit. A blur is reported only while `store.getFocusedPath()` still returns the key the form resolved for the field, so a visit a reset or a row removal ended gets none. A field removed from the document mid-visit reports the blur too, so a store does not keep a visit on a field that is gone. Pressing a label or other non-focusable part of the field while the field holds focus stays one visit: the leave of focus that goes to nothing waits for the click to finish (or the next press, key, focus or window blur), and a press that settles with focus back inside the field reports no blur and no second focus. No timer settles it, so a press that gets no click keeps the visit open until then. A window or tab losing focus is no longer a blur: before, the old `focusout` handler blurred on a tab switch, and now the visit stays open until focus moves elsewhere in the page. Focus that `rui-form` moves itself (`focusField`, such as the first invalid field after a failed submit) is reported with `source: 'program'`; everything else is `'user'`. A field that already holds focus when the form registers it, such as a server-rendered `autofocus` control, opens its visit then. A store that `connect` puts in place of another mid-visit hears the focus; the replaced store hears no blur.

    `FocusWithinController` and `createFocusWithinController` are exported from `@ecopages/radiant-ui/controllers`. `FormFieldHandle` gains `focus(source)` and the `FormStateFocusSource` type is exported.

    Before, a custom store implemented `blur(path)` and heard it on every focus-out of the control, including a move into a portaled popup:

    ```ts
    const store: FormStateStore = {
    	// ...
    	blur(path) {},
    };
    ```

    After, it also implements the two new members:

    ```ts
    const store: FormStateStore = {
    	// ...
    	focus(path, { source }) {
    		focused = path;
    	},
    	getFocusedPath: () => focused,
    	blur(path) {
    		if (focused === path) focused = undefined;
    	},
    	reset() {
    		focused = undefined;
    	},
    };
    ```

## 0.8.2

### Patch Changes

- [#855](https://github.com/ecopages/radiant/pull/855) [`2d3c58e`](https://github.com/ecopages/radiant/commit/2d3c58e904ee3c04b2cb637691ac7646ae6165d6) Thanks [@andeeplus](https://github.com/andeeplus)! - A form keeps text a visitor typed before hydration into a custom host that reports its value with its own `input` and `change` events and wraps a native input. Before, the form read a host's native inputs for an edit only when its adapter declared `events: 'members'`, the switch that also decides which events the field listens to, so a host registered with `registerFieldControl` (a masked text host, for example) was always seeded from the store and lost what the visitor typed. Now a host that is not form-associated is read through the native inputs, selects and textareas it owns that carry its value: those marked `data-rui-control` (a `RuiInput` already is), plus every input of a host that declares `events: 'members'`. Mark the input of your own host. A form-associated host (`FormAssociatedElement`: Select, Combobox, Listbox, Tag Group, Slider, Knob, Date Input) holds its value in the element, so its inner inputs, such as the search input of a Select or the query input of a Combobox, are never read, even when marked; its only edit signal is the browser restoring it. A custom host that is not defined yet is not read until it upgrades and announces itself. Ownership stops at the nearest host that reports its own value, so an outer host does not read a Checkbox inside a nested settings host, and a native input the form wrote, including one an adapter put in place while writing, is not read as typed text when it moves into another host. `events` still decides only which events the field listens to, and the API does not change.

    `RuiComboboxInput` no longer carries `data-rui-control` and `data-rui-control-type`: a Combobox that has not upgraded yet cannot be told apart from a plain host, so a marked query typed before hydration would read as a selection. The Combobox host is the field control, and the field paints its ARIA state onto, and focuses, the input through `[data-combobox-input]`. A host with an ARIA target of its own, such as Combobox, now gives the field's ARIA and focus to that element, never to another marked control nested in it, such as an input in its popup, and each comma-separated selector it declares is tried on its own, so a Number Field no longer picks a hidden input that precedes its number input. Select your own CSS or tests by `[data-combobox-input]` instead of `[data-rui-control]`. Nothing changes for Checkbox, Switch, Number Field, Radio Group and Checkbox Group, or for Select, Combobox, Listbox, Tag Group, Slider, Date Input, Date Field, Date Range Picker and Knob, which stay seeded unless the browser restored them.

## 0.8.1

### Patch Changes

- [#853](https://github.com/ecopages/radiant/pull/853) [`aa2af74`](https://github.com/ecopages/radiant/commit/aa2af746c367f3ec20dd554f6c1a7ac5d1e199b5) Thanks [@andeeplus](https://github.com/andeeplus)! - `@ecopages/radiant-ui/form` exports `readControlName`, the name a field registers its control under, so a host that resolves a field's path reads it the way `RuiField` does.

    Once `rui-number-field` is defined, a Number Field that holds stepper buttons hides the input's native spin buttons, so it shows one set. You can remove your own CSS that hid them. Leave the stepper buttons out to keep the native ones.

    A form no longer overwrites text a visitor typed into server-rendered markup before the scripts loaded. Before, `register()` seeded every control from the store when it registered, with the form's own store and with a store passed to `connect`, so text typed into a `RuiInput`, a native input, textarea, checkbox, radio or select, or into a Number Field, Checkbox or Switch, was replaced by the store value or `defaultValues`. Now a control whose native state differs from its markup (`value` from `defaultValue`, `checked` from `defaultChecked`, a select's options from `defaultSelected`) publishes its value to the store as a user change: the field is dirty and validates per `mode`, and the value reaches `onSubmit`. A control the visitor did not edit is seeded as before, as is a control that appears after hydration with its server default, and a control the form has already written (reseeded, reset, or moved to another store or field) is never read as edited. Radio Group and Checkbox Group take a choice made before they upgrade into their own `value` first, and so does a Checkbox that joins a group later, and Checkbox and Switch keep a tick made before they upgraded. Select, Combobox, Listbox, Tag Group, Slider, Date Input and Knob, which have no native input to read, follow the same rule through the browser: a value the browser restored or autofilled into the host wins over the store, and a host the browser did not restore is seeded. A value set as a property on a native input or a host with native members before it registers counts as an edit, as script cannot tell it from typing, so set initial values through markup attributes or the store; a host without a native member is seeded unless the browser restored it, whatever a script assigned to its properties. A restore that comes after the form seeded a host, as when the browser restores it while it upgrades, still wins. Nothing changes unless you relied on the store overwriting what a visitor typed before hydration: set that value in the markup, or write it to the store after the fields registered.

    A control renamed after its field connected now moves to the new name at once. Before, a rename waited for the field's next sync (a submit, `focusField`, or the control's next event or blur), so the control kept its old path, value, validity and rules until then. Now `RuiField` watches the `name` attribute of its control, and nothing below it, and the form re-reads the name and moves the registration to the new path as the attribute changes. `name` is reflected to the attribute on Checkbox, Switch, Number Field, Radio Group, Checkbox Group, Date Field and Date Range Picker, which kept it as a property only, so setting `host.name` renames the field too. Once these hosts upgrade, a `[name="..."]` selector or `getElementsByName` also matches the host, not only its native input; select `input[name="..."]` to reach the input. A custom control host registered with `registerFieldControl` must reflect its `name` property to the attribute for an immediate rename; one that does not is still resolved at the next submit, `focusField` or event.

- Updated dependencies [[`aa2af74`](https://github.com/ecopages/radiant/commit/aa2af746c367f3ec20dd554f6c1a7ac5d1e199b5)]:
    - @ecopages/radiant@0.15.1
    - @ecopages/jsx@0.15.1
    - @ecopages/signals@0.15.1

## 0.8.0

### Minor Changes

- [#840](https://github.com/ecopages/radiant/pull/840) [`add63eb`](https://github.com/ecopages/radiant/commit/add63ebec4e0f763335de54e2639b494422619ae) Thanks [@andeeplus](https://github.com/andeeplus)! - Fields repaint once per form update, report blur when focus leaves the control, and retain a control's accessible label when the field has no visible label.

    - `FormContextActions` now exposes only `register`. Replace `actions.subscribePresentation` with a `formContext` subscription such as `@onContextUpdate({ context: formContext })`.
    - Direct `FieldRegistration` and `FormFieldRegistration` readers now return a `NativeValidity` fact from `getValidity`, or `null` for a valid control. Return `{ type: 'customError', message }` in place of `{ valid: false, message }`. `FieldControlAdapter.validity` still accepts its existing shape.
    - A checkbox group names all of its checkboxes in server markup and in the browser. Move `name` to the group. Use standalone checkboxes or separate groups when values need separate names.
    - The built-in store skips disabled controls during validation and omits their paths from submitted values. Use a read-only control if the value should still submit, or add the value in your submit handler. A supplied store continues receiving control values and native validity. `FormStore.getValues()` and `getState().values` also leave out a disabled control's path; read it with `getValue(name)`. A custom host whose disabled state is neither `:disabled` nor its `disabled` property passes a `disabled(host)` reader to `registerFieldControl`.
    - Select, Combobox, standalone Listbox and standalone Tag Group now follow disabled fieldsets and participate in native forms. A named host submits one `FormData` entry per selected value. Read repeated entries with `getAll(name)` and remove duplicate hidden inputs or manual serialization. Use `required` for selection validity. Native reset and browser state restoration restore the selection.
    - `RuiForm` writes its store values into every control after the browser's native reset, so each control ends on the store default, not its markup default. The `rui-control-reset` event and its constant are gone.
    - Select, Combobox, Listbox and Tag Group take `requiredMessage` (attribute `required-message`) for the message of an empty required selection, which keeps its English default. A required standalone Listbox or Tag Group focuses a selectable part when the browser reports it invalid, and a Tag Group updates its form value before it emits `rui-remove`.
    - A submission reads which fields are disabled once, when it starts, and validates and submits exactly those, so a field enabled or disabled while the resolver is pending counts from the next submission, including their native validity, and it settles when a disabled reader throws. Omitting several elements of an array leaves holes, so the other elements keep their index, and `JSON.stringify` writes a hole as `null`.
    - A checkbox group names and checks a checkbox inserted after it connected, and leaves its disabled options out of `onSubmit` values as it does from `FormData`; a value that an enabled checkbox of the group shares with a disabled one stays.
    - A multiple Combobox's input holds only the filter query: a form reset or browser restore clears it, and a selection set from code, including the form's refresh after a reset, leaves it. A single Combobox keeps typed text when its selection is set to an equal value or another property changes. The chips of a Select or Combobox have ids that are unique per control, and removing the focused chip with Backspace or Delete moves focus to the next chip, else the previous one, else the trigger or input. A required Listbox takes the first visible, enabled option as tab stop and validation target, and has none when no option is available. A range Slider authored with `range-min` and `range-max` resets to them after the browser restores it before its first update, and ignores an autofilled string then too.
    - Breaking: the popup listbox of Select and Combobox and the chips of a multiple selection are plain markup without a custom-element host, so only the Select or Combobox is form-associated and listed in `form.elements`. `RuiListbox embedded` renders only its `[role="listbox"]` surface and `RuiTagGroup embedded` a plain `[data-tag-group]` wrapper; the `embedded` attribute and property are gone from `rui-listbox` and `rui-tag-group`. The parent paints the chips and announces a removal with a bubbling `rui-remove` event from the wrapper, so a `rui-remove` listener on the Select or Combobox keeps working. Migrate raw markup: replace `<rui-listbox embedded>…</rui-listbox>` with its inner `<div role="listbox">`, and a `rui-tag-group` inside `[data-select-value]` or `[data-combobox-value]` with `<div data-tag-group>` around the tag list. Stop querying `rui-listbox` or `rui-tag-group` inside a Select or Combobox; query `[role="listbox"]` or `[data-tag-group]`.
    - `RovingController` and `applyRovingTabindex` write `tabindex` on every item, so an item that is not focusable by default, such as a `span` or `li`, takes focus without an authored `tabindex="-1"`.

- [#821](https://github.com/ecopages/radiant/pull/821) [`e761d4d`](https://github.com/ecopages/radiant/commit/e761d4dbbfc5a310a4a4e6d824beb0a22d8fb2be) Thanks [@andeeplus](https://github.com/andeeplus)! - The name and the disabled state live on the control, and `RuiField` reads only the name. Breaking: remove the `name` and `disabled` props from `RuiField`, `name` and `disabled` from `FieldContextValue` and `aria-disabled` from `fieldAria()` and `fieldAriaBindings()`; write `name` (and `disabled`) on the control, inside a field or outside one, or wrap a group of controls in a native `<fieldset disabled>`. The field reads the control's name, registers the control with `RuiForm` under it, and uses it as the key for errors and rules. The form owns the key: a field registers with a `getName` that reads its control's name, and the form resolves the key from it on `change()`, `blur()`, `updateOptions()` and `refresh()`, on every store change, at submission and in `focusField`, so a control renamed by a rerender is re-keyed with nothing announced and one that lost its name is released. A control without a name is not registered, and inside `rui-form` the field warns about it once in development. The field no longer writes names, `disabled` or `aria-disabled` onto controls, in server markup or in the browser, so an unnamed field no longer clears a name; style a disabled field with `rui-field:has(:disabled)`.

    `RuiSelect`, `RuiCombobox`, `RuiListbox` and `RuiTagGroup` take a `name`, which is their key in `RuiForm`. `RuiCheckboxGroup` writes its `name` on every checkbox in it, rendered from `options` or composed. A field ignores the control, the `[data-ref="field"]` wrapper, and the error and warning regions of a `rui-field` nested inside it, so an outer headless field no longer takes a nested field's.

    Breaking: `FormContextActions` changes shape. `register` takes a `FormFieldRegistration`, a `FieldRegistration` with `getName` in place of `name`, and returns a `FormFieldHandle`, `{ name, change(), blur(), updateOptions(options), refresh(), unregister() }`, which replaces `handleFieldChange`, `handleFieldBlur` and `updateFieldOptions` on the actions and the handle's `rename`. `registerFieldControl` loses its `submission` option, because the field no longer names anything; a registered host carries its own `name`.

- [#821](https://github.com/ecopages/radiant/pull/821) [`06b1caf`](https://github.com/ecopages/radiant/commit/06b1cafa37b0310c10da667d09bd518861f6ad19) Thanks [@andeeplus](https://github.com/andeeplus)! - Rebuild Number Field on a native `<input type="number">`. The input owns the value, as a `RuiInput`'s native input does: its `value` attribute is the server value, the default and reset value, and the step base when there is no `min`. It keeps its `name`, `min`, `max` and `step` on the server and in the browser and submits itself, so the browser owns number entry, step and range validation, the step base, the spin buttons, the keyboard and locale display. The host binds its other props to the input and keeps no copy of the value: its `value` property reads the input's number, `undefined` while it holds none, and writing it writes the input, so a number typed before the script loaded, a native reset and a stepper click read back as they are. Stepper buttons call `stepUp()` or `stepDown()` on the input and dispatch `input` and `change`. The host is no longer form-associated, and `input` and `change` now come from the inner `<input>`: `event.target` is the input, not the host, and `input` fires on every keystroke while `change` fires when the visitor commits.

    Breaking: remove the `locale`, `formatOptions`, `commitBehavior`, `wheelDisabled` and `defaultValue` props, the locale text mode and the custom snapping and clamping, and the `formatNumber`, `parseNumber`, `parseFormatOptions`, `getNumberFormatter`, `formatEditableNumber`, `snapToStep`, `isOnStep` and `isWithinRange` helpers and the `NumberFormatOptions` type from `@ecopages/radiant-ui/helpers` (`resolveLocale` stays), and the `RuiNumberFieldCommitBehavior` type from `@ecopages/radiant-ui/number-field`. `value` is no longer an attribute of `<rui-number-field>`: `RuiNumberField` writes its `value` prop on its default input, and a composed or custom input takes its own `value`, where you passed `value` or `defaultValue` on the host before. Set `value` after the element is defined, or write it as the input's `value` attribute: a write before upgrade shadows the property and is lost, as for any member that is not a `@prop`. The default view renders the input alone, so the native spin buttons show; compose `RuiNumberFieldSteppers` for buttons and hide the spin buttons in your own CSS.

- [#821](https://github.com/ecopages/radiant/pull/821) [`858d02e`](https://github.com/ecopages/radiant/commit/858d02e054f9224bed91d2a56612429caaf98085) Thanks [@andeeplus](https://github.com/andeeplus)! - Remove `RuiCombobox.refreshOptions()`. Add late options to the existing listbox: Combobox observes those changes, filters the options, and opens the listbox when a focused query is waiting for matching results. Options in a replaced popup are not observed.

### Patch Changes

- [#821](https://github.com/ecopages/radiant/pull/821) [`4ee6d6d`](https://github.com/ecopages/radiant/commit/4ee6d6da3a9077bef650dfa20b8e797ec5265a42) Thanks [@andeeplus](https://github.com/andeeplus)! - Render the state of a Checkbox Group in server markup for its composed checkboxes, as the client does: a checkbox the group holds is checked, a disabled group renders its checkboxes disabled, and so does a checkbox marked `data-disabled`.

- [#844](https://github.com/ecopages/radiant/pull/844) [`73a8002`](https://github.com/ecopages/radiant/commit/73a800275bf0fb9b4fa3a05b2718908763b4973a) Thanks [@andeeplus](https://github.com/andeeplus)! - Give tree and treegrid rows their level and position, from one tree model.

    - `RuiTreegrid` renders its rows flat in reading order, each with `aria-level`, `aria-setsize` and `aria-posinset`, so a screen reader announces a child row as "level 2, 2 of 3". A collapsed row hides the rows under it. Breaking: custom markup lists child rows after their parent with a higher `aria-level` instead of nesting them in rowgroups; the host derives `data-depth`, `--rui-treegrid-depth`, `aria-setsize` and `aria-posinset` from it. The `rui-treegrid__group` class is gone: style rows by `data-depth`, `--rui-treegrid-depth` or `[aria-level]`, and hide nothing yourself, because the host hides the rows under a collapsed one.
    - `RuiTree` with `nodes` writes `aria-level`, `aria-setsize` and `aria-posinset` on every item.
    - New helpers `createTreeCollection`, `treeFromNested`, `treeCheckedStates` and `toggleTreeChecked`: parent, level, position, children, descendants, ancestors and visible rows of a flat node list, and checked state with the `leaf`, `trunk`, `branch` and `independent` strategies. New DOM utilities `readTreeHierarchy`, `visibleTreeItems` and `syncTreeExpanded` read a tree host's items into that model.

    Extend a multiple selection with Shift and select all, through one selection controller.

    - In `RuiListbox`, `RuiTable` and `RuiTagGroup` with multiple selection, Shift+click and Shift with an arrow select the range from the last item chosen or toggled, skipping disabled items, and Ctrl+A (Cmd+A on macOS) selects every enabled item. Single mode ignores them.
    - New `SelectionController` in `@ecopages/radiant-ui/controllers`, which holds the anchor and maps clicks and keys to the selection, and new helpers `toggleSelection`, `extendSelection` and `selectAllState`. The table's select-all checkbox reads its state from `selectAllState`.

- [#843](https://github.com/ecopages/radiant/pull/843) [`9859e1f`](https://github.com/ecopages/radiant/commit/9859e1f715786d96a376b9c85147315e210a78bf) Thanks [@andeeplus](https://github.com/andeeplus)! - Save and apply the color-scheme preference with a controller. `ColorSchemeController` (on the new `PreferenceController`) in `@ecopages/radiant-ui/controllers` saves `system`, `light` or `dark`, sets `color-scheme` on the target (`light dark` for `system`) plus the `.dark` or `.light` class, follows `prefers-color-scheme`, other tabs and other controllers on the same page, and takes its marker from a class, an attribute such as `data-theme`, or an `apply(resolved, target)` function. `colorSchemeBootScript` in `@ecopages/radiant-ui/helpers` returns the inline script that applies the saved scheme before first paint.

- [#843](https://github.com/ecopages/radiant/pull/843) [`8f172f2`](https://github.com/ecopages/radiant/commit/8f172f208087cd6f1afa5e0a25deccb072321d54) Thanks [@andeeplus](https://github.com/andeeplus)! - Switch theme colors on `color-scheme`. Every color that differs in dark mode is now a `light-dark()` pair, so a theme follows the system with no script, `.dark` and the new `.light` pin the scheme, and a site with another dark-mode marker (such as `[data-theme='dark']` or a Tailwind `@custom-variant`) only needs to set `color-scheme` on an ancestor. Breaking: with no marker the page follows the system, so a page that never set `.dark` turns dark on a dark system. Migrate:

    - A light-only site sets `color-scheme: light` on `:root`, or `class="light"` on `<html>`.
    - A theme switch that only removed `.dark` for light mode adds `.light` (or sets `color-scheme: light`) instead, or uses `ColorSchemeController`.
    - A custom theme that sets dark values in a `.dark` block gets them only while `.dark` is set, not when the page follows a dark system. Write each color as `light-dark(<light>, <dark>)` instead, as the bundled themes do. The audio visualizer resolves a theme color through a hidden probe, because a canvas cannot draw with a `light-dark()` pair.

- [#841](https://github.com/ecopages/radiant/pull/841) [`d216afe`](https://github.com/ecopages/radiant/commit/d216afe6ef5a80568a64a9014ec967e3dd777588) Thanks [@andeeplus](https://github.com/andeeplus)! - Follow the WAI-ARIA keyboard patterns in collections.

    - Typing a character in `RuiListbox`, `RuiSelect`, `RuiMenuButton`, `RuiMenubar` and `RuiTree` moves to the next item whose label starts with it, and characters typed within half a second match a prefix: in a select of countries, typing `sw` makes `Sweden` the active option. One character typed again moves to the next item that starts with it. Matching ignores case and accents, and never runs in a text field or with Alt, Ctrl or Meta held. A closed `RuiSelect` opens on the match; one with a search field leaves the characters to the field.
    - `RovingController` takes `typeahead: { getLabel }`, off by default, and `MenuTreeController` finds menu items by typing. New helpers `createTypeahead`, `isTypeaheadKey`, `DEFAULT_TYPEAHEAD_TIMEOUT_MS` and `textStartsWith`.
    - In a right-to-left layout, Left and Right follow the writing direction. `RovingController` mirrors them for a horizontal collection whose target is right to left, so in `RuiTabs`, `RuiToolbar` and `RuiMenubar` ArrowLeft moves to the next item; `resolveNext` still sees the key as pressed. `RuiTree` and `RuiTreegrid` expand on ArrowLeft and collapse on ArrowRight, `RuiGrid`, `RuiTable`, `RuiCalendar`, `RuiDateInput` and the carousel indicators move the other way, and `RuiWindowSplitter` moves its separator, and reads a drag, from the right edge. A horizontal `RuiSlider` runs from right to left: the thumbs sit from the right edge, a drag reads from it, and ArrowLeft increases the value. New `isRtl(element)` and `logicalArrowKey(key, element)` in the controllers entry.
    - `RuiTagGroup` announces a repeated reorder message again: its live region is cleared and the message written after a short gap, as `RuiToaster` already did. New `AnnouncerController` and `createAnnouncerController` in the controllers entry hold that rule for any component: a polite and an assertive region, inserted visually hidden by `prepare()`, and `announce(message, { assertive })`, which joins messages sent within the gap. The toaster and the tag group use it; the tag group's `[data-tag-announcer]` node is gone: remove it from custom tag group markup, and any styles for it.

- [#822](https://github.com/ecopages/radiant/pull/822) [`69f0af6`](https://github.com/ecopages/radiant/commit/69f0af6d730b6617456d48e79f8d5da172ef4bba) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix `RuiInput` with a `mask`, and add the unmasked value to the mask helpers.

    - A character typed in the middle of a masked value no longer drops the digits after it: typing `9` after `(55` in `(555) 123-4567` gives `(559) 512-3456`, and the caret stays after the `9`. A paste is read the same way, skipping what fits no slot and dropping what overflows the last one.
    - A generated literal stays out of the slots when an insertion shifts the value. Inserting `X` after `A` in `AB-CD` with `**-**` displays `AX-BC`.
    - A range selection deletes the slot characters it covers. Surviving digits stay on their side of fixed text. With `[0]{AB}-00`, deleting `AB-1` from `AB-12` leaves `AB-2`. At a collapsed caret, Backspace over a generated literal deletes the preceding slot character and Delete before a generated literal deletes the next one. The caret follows slots across supplementary Unicode literals such as `🟢`.
    - While an IME composes, the native input keeps its provisional text. `on:input` receives the formatted value once, on `compositionend`, including in Safari, which fires an `input` event after it. The selection a composition started from survives a re-render of the input, so a composed `X` after `A` in `AB-CD` still gives `AX-BC` when a prop such as `placeholder` changes meanwhile.
    - Typing a leading literal alone leaves the field empty. The literal appears once the first slot is filled. Typing part of a fixed prefix shows the part that matched. With `{AB}-00`, `A` displays `A` and typing `1` next gives `AB-1`. With `+{7} 000`, the first `7` gives `+7` and another `7` fills a slot, giving `+7 7`. Backspace can clear the prefix and empty the field.
    - A cut, a drag and a word delete remove the slot characters of the selection like Backspace: cutting `B` from `AB-CD` with `**-**` gives `AC-D`, and a literal-only selection is left alone. A deletion that covers half of a supplementary character, such as one half of `😀`, removes the whole character.
    - Typing inside fixed text keeps the fixed text and reads what was typed as if it came right after it, as IMask does. With `+{34}(000`, typing `0` between `3` and `4` in `+34(7` gives `+34(07`, and an `x` typed there is dropped with the caret moved to the first slot. Backspace with no preceding slot keeps the value and moves the caret to the first editable position.
    - `RuiInput` takes `definitions` for custom slot characters.
    - An authored `placeholder` wins over the one the mask gives, and an authored `inputmode` is kept, with or without a mask; `numeric` is set only when every slot is a digit.
    - A `definitions` RegExp with the `g` or `y` flag no longer rejects fitting characters after a first match.
    - `applyInputMask` reads raw text in pattern order. It skips optional slots that reject the character and drops characters with no available token. With `0[a]0`, `12` stays `12`. With `[0]{AB}-00`, `AB1` gives `AB-1`. With `000[-00]`, typing `-` after `123` opens the optional section and displays `123-`. Backspace over the separator, or deleting a selection that holds it and the digits after it, closes the empty section, whether its separator is one literal or several: deleting `-4` from `123-4` leaves `123`, and so does deleting both dashes of `123--` for `000[--00]`. With `000[--00][++00]`, deleting only the `++` of `123--++` keeps `123--`.
    - New `extractUnmaskedValue(masked, tokens)` and `formatUnmaskedValue(unmasked, tokens)` read and write the value IMask calls unmasked: the slot characters and the `{text}` fixed text, in order. `extractMaskInput` still returns the slot characters only, and its documentation now says so.

    This release needs `@ecopages/radiant`, `@ecopages/jsx` and `@ecopages/signals` 0.15 or later.

- [#842](https://github.com/ecopages/radiant/pull/842) [`758e826`](https://github.com/ecopages/radiant/commit/758e826b676308ba1618f834b2fb54a24af23474) Thanks [@andeeplus](https://github.com/andeeplus)! - Measure a swipe's speed at release, so a flick after a pause counts, repeat number-field steps while a stepper is held, and add momentum helpers, press-and-hold controllers and input hints.

    - `SwipeController` with `minVelocity` reads the pointer's speed over the moves just before the release instead of the average since the press. A press held still for 400 ms and then flicked 30 px in 30 ms now swipes.
    - New `createVelocityTracker({ horizon, staleAfter, maxSpeed })`, `projectDistance(velocity, decay)` and `rubberBand(distance, dimension, constant)` in `@ecopages/radiant-ui/helpers`: the speed of one coordinate over its last samples, the distance a release at that speed coasts, and the damped overscroll past an edge.
    - `RuiNumberField` steppers step on press and keep stepping every 50 ms once held for 500 ms, as a native spin button does, and stop at a bound. A touch steps when it lifts, or once held, so a scroll that starts on a stepper does not step. Each step dispatches `input` and `change` on the input.
    - New `HoldController` and `RepeatController` in `@ecopages/radiant-ui/controllers`. `HoldController` reports a press held for `delay`; moving past `tolerance` first, a scroll, Escape or window blur cancels it, a held or canceled press sends no pointer click, and the handle gets `data-holding`, `data-held` and `--hold-delay`. `RepeatController` steps on press and repeats while held, pauses while the pointer is outside the button, stops when a step returns `false`, and steps on Enter, Space and a click that comes from no pointer press.
    - New `inputHints(kind, { enter })` in `@ecopages/radiant-ui/helpers` returns the `inputmode`, `enterkeyhint`, `autocomplete`, `autocapitalize`, `autocorrect` and `spellcheck` that agree for `email`, `url`, `tel`, `one-time-code`, `numeric`, `decimal`, `search`, `name`, `username`, `postal-code`, `current-password` and `new-password`. It never sets `type` or validation.

    Breaking: `resolveSwipeDirection` takes `velocity` (`{ x, y }` in px per ms, the new `SwipeVelocity` type) instead of `elapsedMs`, and a flick needs that velocity to point the way of the travel. `SwipeController.resolveDirection(dx, dy, velocity)` receives the release velocity instead of the elapsed ms. `RuiNumberField` no longer has public `increment()` and `decrement()` methods: they were the steppers' click handlers. Call `stepUp()` or `stepDown()` on the field's `<input>` instead, and dispatch `input` and `change` on it if your listeners need them, as the steppers do. Where a custom `resolveDirection` compared `elapsedMs`, compare `velocity.x` or `velocity.y` with your speed threshold.

- [#847](https://github.com/ecopages/radiant/pull/847) [`3452ae2`](https://github.com/ecopages/radiant/commit/3452ae2a97362280733e7e84c208e8650f264d5a) Thanks [@andeeplus](https://github.com/andeeplus)! - Align floating surfaces with the anchor's inline start in right-to-left layouts, and keep a portaled surface's direction.

    - On `top` and `bottom`, `-start` and `-end` now align with the anchor's inline start and end, so in a right-to-left layout a `bottom-start` `RuiMenuButton`, `RuiSelect` or `RuiPopover` wider than its trigger lines up with the trigger's right edge and grows to the left. The resolved placement stays physical: `data-placement`, `applyFloatingPosition` and `computeFloatingPosition` report `bottom-end` for it, and the enter transition scales from that edge. This changes where these placements land on right-to-left pages; left-to-right placements are unchanged.
    - `PortalController` gives a portaled node the direction of its old place, as `dir="rtl"` or `dir="ltr"`, when an ancestor has a `dir` attribute, and removes it on `destroy()`. The new optional `getDirectionSource` config takes the direction from another element; `PopoverController` passes the anchor. A popover opened from a `dir="rtl"` section of a left-to-right page, or from an external anchor in one, lays out right to left, and `:dir(rtl)` rules match it.

- [#852](https://github.com/ecopages/radiant/pull/852) [`523e0a5`](https://github.com/ecopages/radiant/commit/523e0a5fbc7a35d2d73529428567a0933a1c7adf) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep the color scheme of a nested region on a portaled surface. `PortalController` sets the `color-scheme` the node resolved in its old place inline when its container resolves another one, and removes it when the node goes back, so a `RuiPopover`, `RuiSelect`, `RuiCombobox` or other portaled surface opened from a `color-scheme: dark` region of a light page (or a light region of a dark page) resolves the region's theme colors, whatever set the region's scheme. It still carries the `dark` class.

- [#852](https://github.com/ecopages/radiant/pull/852) [`f668a3d`](https://github.com/ecopages/radiant/commit/f668a3dea0ccfb6d4854cae44194ea5dbddcb136) Thanks [@andeeplus](https://github.com/andeeplus)! - A portaled surface opened from a `.light` section inside a `.dark` region no longer gets the `dark` class: `PortalController` carries `dark` only when the nearest ancestor marked `dark` or `light` is marked `dark`.

- [#847](https://github.com/ecopages/radiant/pull/847) [`078ac95`](https://github.com/ecopages/radiant/commit/078ac953923d3cc077ea95f686b040606b8e26d1) Thanks [@andeeplus](https://github.com/andeeplus)! - The `RuiSidebar` resize handle's Left and Right move the separator, as a drag and `RuiWindowSplitter` do. Breaking: a `side="right"` pane now widens on ArrowLeft and narrows on ArrowRight in a left-to-right layout, which reverses the keys for those sidebars; in a right-to-left layout the keys mirror, so ArrowLeft widens a `side="left"` pane and narrows a `side="right"` one. Markup needs no change; update instructions or tests that press the keys on a right sidebar.

- [#846](https://github.com/ecopages/radiant/pull/846) [`2d40712`](https://github.com/ecopages/radiant/commit/2d40712bd6c29562b26c18df7673a189f9581d17) Thanks [@andeeplus](https://github.com/andeeplus)! - Render and operate components in right-to-left layouts.

    - Component stylesheets use logical properties and Tailwind's logical utilities, so margins, padding, borders, corners, insets and text alignment mirror under `dir="rtl"` with no extra class: the alert stripe and close button, the dialog close button, submenu indicators, tree indents, table and grid separators, input group and number field dividers, the switch thumb, calendar range ends and the docs navigation. Checkbox, radio and knob marks are centred without a physical offset. Themes that override these with `left` or `right` still win in a left-to-right layout; to mirror them too, write the overrides with the logical property (`margin-inline-start` for `margin-left`, `inset-inline-end` for `right`).
    - Motion along the inline axis follows the direction: the carousel brings the next slide in from the inline end, the mobile sidebar slides in from its own edge, and the tree and treegrid carets point to the inline end. A toaster at `start` or `end` sits on the inline side and swipes out toward that screen edge, and a `center` toaster is centred without a transform.
    - `RuiIconChevronLeft` and `RuiIconChevronRight` mirror in a right-to-left layout through the new `rui-icon--directional` class, so pagination arrows point the way they move, and the sidebar trigger's collapse and expand glyphs mirror too. Other icons keep their orientation.
    - `RuiPlacement` accepts `inline-start` and `inline-end` sides, with `-start` and `-end` alignments, resolved against the anchor's direction; `left` and `right` placements are unchanged. `computeFloatingCoords` and `computeFloatingPosition` take the direction as an optional last argument (`'ltr'` by default), and the resolved placement names the physical side: `FloatingPositionResult.placement` and `applyFloatingPosition` now return the new `RuiPhysicalPlacement` type, exported with `FloatingDirection`. Breaking for TypeScript: code that typed that result as `RuiPlacement` types it as `RuiPhysicalPlacement`.
    - `MenuTreeController` opens a submenu at the inline end of its item (`inline-end-start`), so in a right-to-left `RuiMenuButton` or `RuiMenubar` ArrowLeft opens a submenu to the left and ArrowRight closes it.
    - The `RuiSidebar` resize handle reads a drag from the pane's own edge and mirrors ArrowLeft and ArrowRight in a right-to-left layout, as `RuiWindowSplitter` does.
    - `SortableController` swaps Left and Right when the container an item was lifted from is right to left, so a lifted tag in a reorderable `RuiTagGroup` moves toward the arrow pressed, and its drop marker sits on the side the tag lands.

- [#845](https://github.com/ecopages/radiant/pull/845) [`68876c8`](https://github.com/ecopages/radiant/commit/68876c8691f70ef7cfb99964ecd17c37cede6342) Thanks [@andeeplus](https://github.com/andeeplus)! - Add scrolling controllers to `@ecopages/radiant-ui/controllers`.

    - `StickToBottomController` and `createStickToBottomController` keep a scroller pinned to its newest content while the reader is at the bottom, including items that grow as text streams in. A scroll up stops following, the items appended after it count as `unseen`, and `scrollToBottom({ behavior })` follows again. Content prepended above the first visible item keeps that item in place. State arrives through `onState` as `{ following, atBottom, unseen }`. The docs have a Chat log recipe with a "new messages" button.
    - `VirtualizerController` and `createVirtualizerController` work out which rows of a long list are in view and report them through `onRange` with their offsets and the total size, so a component renders only those. `measure(index, element)` corrects an estimated size, `scrollToIndex(index, { align })` scrolls a row to the start, center or end, and `findable` adds `hidden="until-found"` stand-ins so find in page reaches rows that are not rendered. The range math is in `@ecopages/radiant-ui/helpers` as `virtualOffsets`, `findVirtualRange` and `alignVirtualOffset`. The docs have a Virtual list recipe with 10,000 rows.

- Updated dependencies [[`ba172b6`](https://github.com/ecopages/radiant/commit/ba172b69c6317950c0b490ea4ce0d697a06e4162), [`77e46f3`](https://github.com/ecopages/radiant/commit/77e46f36ab38e67f1adfe7876cef7446bf41bd7d), [`db805ba`](https://github.com/ecopages/radiant/commit/db805babf0214f9d5a5d33c385a1a1719a29290e)]:
    - @ecopages/radiant@0.15.0
    - @ecopages/jsx@0.15.0
    - @ecopages/signals@0.15.0

## 0.7.1

### Patch Changes

- [#815](https://github.com/ecopages/radiant/pull/815) [`bc68696`](https://github.com/ecopages/radiant/commit/bc68696af7803602263ec15895870b5c99b55c68) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep the number a visitor typed into a server-rendered `RuiNumberField` before its script loaded. The host used to rewrite the input from its `value` or `defaultValue` when it connected, so the edit was lost and a form posted the initial value. It now adopts the typed text as the value, parsed in the field's locale and snapped or validated as a blur would; text the field rejects, or an input emptied before the upgrade, leaves the server value, and an input nobody touched keeps it.

- [#815](https://github.com/ecopages/radiant/pull/815) [`6c2e7b7`](https://github.com/ecopages/radiant/commit/6c2e7b73d9951622c7591a3a020f44c6e4ad269f) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix `RuiNumberField` changing its value when the locale groups with a dot, as de-DE does. Focusing the input wrote the raw number (`1234.5`), and the blur that followed read it back in the locale as 12345. Focus now shows the number in the locale without grouping (`1234,5`), which reads back to the same number, and text typed into the server-rendered input before the script loads is read as written when it has the raw shape the server wrote (`1234.57`) and in the locale otherwise. The server markup still writes the raw number, so a form posted without JavaScript submits a number the server can parse.

## 0.7.0

### Minor Changes

- [#811](https://github.com/ecopages/radiant/pull/811) [`45fad77`](https://github.com/ecopages/radiant/commit/45fad7722167e309fd3c4fca4bbca2b7e97fbcd7) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `getHref` to `RuiPagination` and `RuiPaginationNav`. Each available page control then renders as an `<a>` to `getHref(page)`, with `aria-current="page"` on the current page, so a listing that pages by URL works without JavaScript. The browser handles a click on a link and `rui-page-change` is not emitted for it, in custom markup too when the control is an `<a href>`; an unavailable previous or next control stays a disabled button.

### Patch Changes

- [#811](https://github.com/ecopages/radiant/pull/811) [`27755c2`](https://github.com/ecopages/radiant/commit/27755c2ec920da4d77d00b4de485fe7f3c1f6016) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep the text typed into a `RuiCombobox` input before its script loads. The host filters for that text and, when the input has focus and an option matches, opens the listbox. In single mode a selected `value` still replaces it with its label.

- [#811](https://github.com/ecopages/radiant/pull/811) [`883c0de`](https://github.com/ecopages/radiant/commit/883c0deb7584ede4c879e4a14b17735f45653474) Thanks [@andeeplus](https://github.com/andeeplus)! - Open a `RuiCombobox` listbox when options that match the typed text are added to its popup after typing left nothing to show, so a typeahead that renders its suggestions after the `input` event opens it. A list the visitor selected from or dismissed stays closed. Add `refreshOptions()` to open it for the current options on demand.

- [#811](https://github.com/ecopages/radiant/pull/811) [`aa7221e`](https://github.com/ecopages/radiant/commit/aa7221eb271caaf248dcc3c821a1672c1333cadf) Thanks [@andeeplus](https://github.com/andeeplus)! - Render the inner input of `RuiNumberField` with the field's `name`, raw `value`, `min`, `max` and `step` in the server markup, so a form posted without JavaScript submits the number when the field, or a surrounding `RuiField`, has a `name`. The host removes those attributes when it connects, so the number is submitted once. `min`, `max` and `step` have no effect on a text input.

- [#811](https://github.com/ecopages/radiant/pull/811) [`9cf7186`](https://github.com/ecopages/radiant/commit/9cf718630efb33b311e7a28c7294b90ff151fb37) Thanks [@andeeplus](https://github.com/andeeplus)! - Render `checked` on the radio that matches a `RuiRadioGroup` value in the server markup, so a form posted without JavaScript submits the selected value when the group, or a surrounding `RuiField`, has a `name`. `RuiField` now names a radio group's radios and a number field's input in the server markup. The server shim now reads an `input` value from its `value` attribute until it is assigned, and a `radio` or `checkbox` without one reads `on`. Assigning `input.value` on a `radio`, `checkbox`, `hidden`, `submit`, `reset`, `button` or `image` input writes the `value` attribute, as in a browser.
- Updated dependencies [[`39b5191`](https://github.com/ecopages/radiant/commit/39b5191155d345f86dc7d99c89785d12134b12cd), [`9cf7186`](https://github.com/ecopages/radiant/commit/9cf718630efb33b311e7a28c7294b90ff151fb37)]:
    - @ecopages/radiant@0.13.0
    - @ecopages/jsx@0.13.0
    - @ecopages/signals@0.13.0

## 0.6.2

### Patch Changes

- [#801](https://github.com/ecopages/radiant/pull/801) [`ac33075`](https://github.com/ecopages/radiant/commit/ac3307564e51368043973b8f9b6da22ce7a66ee2) Thanks [@andeeplus](https://github.com/andeeplus)! - A select or combobox inside an invalid field now shows the error border, like the input and textarea. `RuiSidebarProvider` with `layout="docs"` also reads its header and body max width from a new `--rui-sidebar-container` variable (default `--container-7xl`), so you can widen the layout without overriding Tailwind's global container token.

## 0.6.1

### Patch Changes

- [#796](https://github.com/ecopages/radiant/pull/796) [`81314a8`](https://github.com/ecopages/radiant/commit/81314a8bac19b1456945c45d475c2f0b0d99e897) Thanks [@andeeplus](https://github.com/andeeplus)! - A Radiant UI control wrapped by a custom field host keeps the host's labelling. A host registered with `registerFieldControl` that paints the field's ARIA onto a nested `rui-select`, `rui-combobox`, `rui-listbox`, `rui-number-field` or `rui-date-field` target no longer loses `aria-labelledby`: `fieldAria` and `fieldAriaBindings` now also set `data-rui-field-managed` on the target they paint, and Radiant UI controls never relabel a field-managed target (a stale `aria-label` beside the painted `aria-labelledby` is dropped). A control whose target no field or field host paints keeps labelling itself.

    Pressing Tab in an open `rui-combobox` or `rui-select` with `selection-mode="multiple"` no longer toggles the active option off: Tab closes the popup and keeps the selection. In a single `rui-select`, Tab now picks the active option even with `should-close-on-select` set to false, as a single `rui-combobox` already did, and the popup closes as focus moves on.

## 0.6.0

### Minor Changes

- [#792](https://github.com/ecopages/radiant/pull/792) [`86a1244`](https://github.com/ecopages/radiant/commit/86a1244b8b296a7fa256df596780335a83e101bc) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-form` runs one submission at a time per store when it owns submission, `FormStore.errors` is read-only, and `validate()` resolves an outcome.

    **Breaking changes**

    - `FormStateStore.validate()` and the built-in `FormStore.validate(paths?)` resolve `{ outcome: 'passed' | 'invalid' | 'overtaken' }` (the exported `FormStateValidateResult`) instead of a boolean. `passed` emits `rui-submit`, `invalid` emits `rui-invalid` with the store's errors, and `overtaken`, a check a newer write superseded, ends the submission without an event so the user submits again. Callers migrate `if (await store.validate())`, which is now always truthy, to `(await store.validate()).outcome === 'passed'`. Implementers return `{ outcome: valid ? 'passed' : 'invalid' }`. A `FormStore.validate(paths)` run that a newer validation of the same path superseded resolves `overtaken`.
    - `FormStore.validateField(name)` is removed. Use `validate([name])`, which resolves `{ outcome }`.
    - `FormStore.errors` is read-only. Assigning it replaced only the form's own errors, so `store.errors = { ...store.errors }` turned errors added with `setErrors` into permanent ones that survived `setErrors(source, {})`. Write errors with `store.setErrors(source, errors)` and remove them with `setErrors(source, {})` or `clearErrors(path?)`.

    **Fixes**

    - Without a `submitHandler` (the built-in store, or an injected store without one), the form runs one submission at a time per store. A submit while one is validating or awaiting `onSubmit` is ignored, so a double click no longer validates twice or emits `rui-submit` twice. With a `submitHandler`, every submit still calls the handler, which owns its own busy state.
    - A submission ends without `rui-submit`, `rui-invalid` or `onSubmit` when the store resolves `overtaken`, when its store was replaced by `connect` or its disposer before validation settled (it no longer submits the replaced store's values), and when the form is no longer connected when validation settles. A form removed and inserted again in the same task keeps its submission.
    - A native `stepMismatch` fact carries `params.step` as a number on number and range inputs, like `min` and `max`, instead of the attribute text. Other input types keep the text.

## 0.5.0

### Minor Changes

- [#779](https://github.com/ecopages/radiant/pull/779) [`b8a3b7f`](https://github.com/ecopages/radiant/commit/b8a3b7f29656001bfc74c75266e13cf8627f4785) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-form` can now drive a form state store it did not create, and a host can move focus without a submit.

    **New**

    - `form.connect(store, { formatError, submitHandler, resetHandler })` injects a `FormStateStore<TIssue>` and is the only way to do so. It returns a disposer that returns the form to its own store in the state it was left: its values, errors, touched fields and submitted flag. `connect` infers `TIssue` from the store, so `formatError(issue, { path })` receives the store's whole entry, with no cast. The `formatError` property applies to the form's own store only.
    - The `FormStateStore` contract:
        - `getValue(path)`, `setValue(path, value)` and `blur(path)` take plain arguments; paths are dotted field names.
        - `reportNative(facts)` receives each control's native validity (`NativeValidity`, `{ type, params?, message? }`, with the failing `ValidityState` flag as `type`) keyed by path, `null` for a valid control or one that left the form. The form pushes it right after a user's `setValue`, and through a microtask after a store write, a reset, a rename, a control connecting or one disconnecting (skipped when a live control holds the path, as when rows move). A store binds a fact to the value it holds and never counts a report as a change.
        - `getSnapshot()` returns `{ values, errors, warnings }`, the same object until state changes, and `subscribe(listener)` returns its unsubscribe.
        - `reset()` restores initial values and clears errors, warnings, field state and every fact.
        - `validate()` resolves whether the store holds any error; warnings never count.
    - An injected store owns validation timing, touched and dirty state, defaults and which errors and warnings show. The form keeps control registration, the value bridge, native validity, ARIA, presentation, submit and `FormData`, and ignores `mode`, `revalidate-mode`, field `defaultValue`, `defaultValues`, `resolver` and field `rules`.
    - `submitHandler({ submitNatively })` takes over submit, and `resetHandler()` takes over the native `reset` event (the form then rewrites the controls from the store). The form emits neither `rui-submit` nor `rui-invalid` for a handled submit, and a rejection is reported with `reportError`.
    - `rui-form.sync()` writes the controls the user changed into the store and reports every control's fact. The form calls it before `submitHandler` and before its own validation; call it before validating the store yourself outside submit.
    - `rui-form.focusField(paths)` focuses the first registered field among `paths` in document order, with either store. Fields are found from their registrations, so a `RuiField` subclass under another tag counts; unknown paths are ignored.
    - `rui-form` copies `action` and `method` onto its inner `<form>` whenever they change, so a native submit follows a later change.
    - `snapshot.warnings` and the `RuiFieldWarning` region: a warning never marks the control invalid and never blocks submit.
    - A `required` property on `rui-field` is presentation only (`aria-required`, `fieldContext.required`); a `required` rule still validates with the built-in store.
    - `announceControlConnect` and `RUI_CONTROL_CONNECT_EVENT` (from `@ecopages/radiant-ui/form`): a control host that appears after its field announces itself with a bubbling `rui-control-connect` event, and the field seeds it from the form.
    - `FieldControlAdapter.events` (`'host' | 'members'`, default `'host'`) says who dispatches the value events: the registered host itself, or, for a wrapper or group such as `rui-checkbox`, its member native inputs. `rui-field` writes only for an event whose target is the host (or a member input).
    - `FieldRegistrationHandle` gains `refresh()`, which writes the form's value into the control again and reports its fact, and `FieldRegistration` is exported by name.

    **Breaking changes**

    - The built-in `FormStore` nests values by dotted path: `profile.name` is `values.profile.name`, and `rows.0.title` is `values.rows[0].title`. `getValues()`, `getSnapshot().values`, `rui-submit` values, `defaultValues`, `defaultValuesData`, rule callbacks and resolvers see the nested tree; HTML `name` attributes and the keys of `errors`, `touched` and `dirty` stay dotted. Migrate: read nested values, or keep flat names without dots.
    - `FormContextActions.register` and `FormStore.register` return a handle, `{ rename(name), unregister(), refresh() }`, instead of an unregister function, and `FieldRegistration.element` (the field element) is required. Migrate: `const handle = actions.register(r); handle.unregister()`, and pass the element when you build a registration.
    - `FormContextValue.store` is widened from `FormStore` to `FormStateStore`. Migrate: narrow with `instanceof FormStore` to reach `FormStore`-only members.
    - An entry in an errors record marks its field invalid even when its `message` is missing or empty, and an error from `FormStore.setErrors` replaces the store's own error at that path (the source set most recently wins, no message is borrowed, and the error clears when the user edits the field). Migrate: give every error a message and expect a source error to take precedence.
    - Native `input`, `textarea` and `select` validity (`required`, `type="email"`, `minlength`, `pattern`, ...) now blocks a built-in submit and shows the browser's `validationMessage`; the error `type` is the failing `ValidityState` flag (before, `native`). A `resolver` cannot disable it, and a rule or resolver message replaces its text. Migrate: remove the constraint attributes you do not want enforced.
    - `rui-field` `rules` and `default-value`, and `rui-form` `default-values`, `resolver` and `format-error`, are property-only: they are never read from or written to an attribute. Migrate: pass them with `prop:` bindings, and use `data-default-values` / `data-default-value` for defaults in markup.
    - Radiant UI form controls dispatch the native `input` and `change` events instead of `rui-change`, and the `Rui*ChangeDetail` types for form controls are removed. Migrate: listen for `input`/`change` and read the value from the control instead of `event.detail`. `rui-checkbox`, `rui-switch`, `rui-radio-group` and `rui-checkbox-group` dispatch nothing themselves; the events of their native inputs bubble through. A host registered with `registerFieldControl` must dispatch `input` (and `change` on commit) on itself after updating `value`. Tabs, tree, treegrid, menus, table, calendar and cycle-toggle keep `rui-change`, meaning a non-form component's selection changed, with the value in `detail`.
    - A custom control host must call `announceControlConnect(this)` when it connects: `rui-field` no longer observes its subtree for late controls, and a native `data-rui-control` input, select or textarea must already be inside its field when the field connects. Migrate: call `announceControlConnect` in `connectedCallback`.
    - `FormStore` API: `setValue` is a change (it marks the field dirty, validates per `mode` and clears a `setErrors` error at that path) and no longer takes `shouldDirty`; its name is a string path; `errors` is an accessor, so a subclass that declares it as a property no longer compiles; `errors`, `touched` and `dirty` are string-keyed records; `getValues()` returns `FieldValues`; the resolver is `Resolver` (not `Resolver<T>`); and `handleSubmit`'s `onInvalid` receives an optional second argument, the error a validator threw. Migrate: drop `shouldDirty`, and index records with strings.

    **Fixes**

    - A `rui-field` registers once and keeps that registration across renames and row swaps, instead of unregistering and registering again, which briefly dropped its value.
    - A submission always settles: `FormStore.isSubmitting` stays true until an awaited `onSubmit` finishes and is always cleared, a validator that throws ends the submission with `rui-invalid` (`detail.error` holds the thrown value), and an `onSubmit` rejection is reported with `reportError` instead of becoming an unhandled rejection.
    - A composite control (a checkbox group, a multi-select) is written once per toggle: the field writes on `input`, the `change` that follows carries the same value and is dropped, and an untouched group writes nothing.
    - A range `rui-slider` ignores autofill, which hands it one string that cannot carry both ends, and restores both ends from a saved back/forward state.

### Patch Changes

- [#774](https://github.com/ecopages/radiant/pull/774) [`630f08d`](https://github.com/ecopages/radiant/commit/630f08da261769d09eebedcc569b6fb2825637cb) Thanks [@andeeplus](https://github.com/andeeplus)! - Canvas audio visualizer presets no longer report `ResizeObserver loop completed with undelivered notifications` on `window` when their container resizes: the canvas refits on the next animation frame.

- [#787](https://github.com/ecopages/radiant/pull/787) [`8fa1fdc`](https://github.com/ecopages/radiant/commit/8fa1fdc79ecc2140fd04b155314e449a656d6ec5) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-slider`, `rui-knob`, `rui-number-field` and `rui-date-input` forward the labels associated with the host (`<label for="host-id">` outside a `rui-field`, or a `<label>` ancestor, through `FormAssociatedElement.labels`) to the `aria-labelledby` of the inner part that holds the role: each slider thumb, the knob control, the number-field text box and the date-input group. A range thumb keeps its own minimum or maximum name beside the label. The hosts add no role or ARIA state of their own. A label added after connect is picked up on the next focus. `rui-knob` also restores its value and dispatches `input` only when a drag is cancelled, as `rui-slider` does.

- [#786](https://github.com/ecopages/radiant/pull/786) [`04f038b`](https://github.com/ecopages/radiant/commit/04f038bd6577ee7baf254980b38cb8557978f932) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-slider` updates `value` before it dispatches `input` or `change`, on every move. Before, a keyboard step or a drag emitted while `value` still held the previous value, so a `rui-field` wrote that stale value to its form. A cancelled drag restores the value and dispatches `input` only.
- Updated dependencies [[`2a33a2c`](https://github.com/ecopages/radiant/commit/2a33a2c20614c8fd247bb7b4b410cf5a834600b3), [`3bd6c7c`](https://github.com/ecopages/radiant/commit/3bd6c7c8453c04fa3ab60ea3b5ca9ffe12f52d69), [`d99d166`](https://github.com/ecopages/radiant/commit/d99d166c2ba4158b7b941656d4b54843f1cfdc64), [`86c93e6`](https://github.com/ecopages/radiant/commit/86c93e6287d1dd103bdd22baf9e3d4dec3e14be5)]:
    - @ecopages/radiant@0.12.0
    - @ecopages/jsx@0.12.0
    - @ecopages/signals@0.12.0

## 0.4.3

### Patch Changes

- [#765](https://github.com/ecopages/radiant/pull/765) [`cfa48c8`](https://github.com/ecopages/radiant/commit/cfa48c86b25798f7903ef4c8d29800cc9186b5ba) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix `MediaController` reporting `loading` after a host removes the element's `src` and calls `load()`. The status is now `idle` as soon as `emptied` fires, instead of staying `loading` until the next media event, and `play()` does nothing while the element is emptied, as it already did for an element that never had a source.

- [#757](https://github.com/ecopages/radiant/pull/757) [`c83ae91`](https://github.com/ecopages/radiant/commit/c83ae91fdcce6561cf60a32e65a97f19e961a519) Thanks [@andeeplus](https://github.com/andeeplus)! - Read catalog parts with `@ref`, `@refAll`, `@query(selector)` and `@queryAll(selector)` instead of the `@query` options object. Public types are unchanged; the one behavior change is that a host no longer reads a nested catalog host's same-named `data-ref` part.

- [#753](https://github.com/ecopages/radiant/pull/753) [`cb88ca7`](https://github.com/ecopages/radiant/commit/cb88ca794a793c9823157c9a00d359a38f6f1c73) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `PortalController.mountedNode`, the node it holds out right now. `PopoverController.getFloatingElement()` now returns the element `getFloating` finds or, while the popup is portaled and the owner cannot find it, the portal's mounted node, including during the exit transition. It no longer remembers the last element it saw, so a popup the owner replaced is never returned stale.

    `select`, `combobox`, `date-field` and `date-range-picker` find their popup while it is portaled and during its exit transition, `rui-popover` reads its surface the same way, and `rui-hover-card` keeps `aria-label` on its content in sync with `content-label` while the content is portaled.

- [`ca16ce5`](https://github.com/ecopages/radiant/commit/ca16ce5faabc45aa6b6cf8214fac80a3aa81b61c) Thanks [@andeeplus](https://github.com/andeeplus)! - `RuiButton` accepts a signal or `this.$` binding for `pressed`, so a toggle button's `aria-pressed` updates without re-rendering the host.

- [#756](https://github.com/ecopages/radiant/pull/756) [`8de8063`](https://github.com/ecopages/radiant/commit/8de806399291a8d4a85e3ce24157530fc703ccd4) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop `rui-toast` writing a stray `ref="toast"` attribute; its `data-ref="toast"` part is unchanged. `ref` is now a reserved JSX callback prop.
- Updated dependencies [[`2d092aa`](https://github.com/ecopages/radiant/commit/2d092aac6f1989b620f06eab190b23e9a4a6c879), [`9080482`](https://github.com/ecopages/radiant/commit/9080482028469c43f82fe63819c0ca338e65d35b), [`64b9315`](https://github.com/ecopages/radiant/commit/64b9315dc4096c30fe850969abc3fbf8b0391678), [`a7f7fb6`](https://github.com/ecopages/radiant/commit/a7f7fb628f59c25a89b122468a5d86027022ef41), [`2d9d28a`](https://github.com/ecopages/radiant/commit/2d9d28a5296c4f86b7ff213f491687bba495c8e1), [`60da1ef`](https://github.com/ecopages/radiant/commit/60da1effde883d93033af1bcee38290cef983cd3), [`59f2b21`](https://github.com/ecopages/radiant/commit/59f2b21fe77e9404652635741559a0f10b3e8dad), [`c13d35b`](https://github.com/ecopages/radiant/commit/c13d35bd0e0d58060b680d59b59101e8052d29c4), [`655ad1a`](https://github.com/ecopages/radiant/commit/655ad1aebda2fe164bc84684b108eb96125e0051), [`8de8063`](https://github.com/ecopages/radiant/commit/8de806399291a8d4a85e3ce24157530fc703ccd4), [`0af1fcc`](https://github.com/ecopages/radiant/commit/0af1fccd55ea9773a05e73b50dea11d1305395da), [`12dccc4`](https://github.com/ecopages/radiant/commit/12dccc43210a4dee3ec1ae20001217f63c2bdcfb), [`01c1ecb`](https://github.com/ecopages/radiant/commit/01c1ecb3c1ea528991bb0158129034e43ef89e9a), [`7666b07`](https://github.com/ecopages/radiant/commit/7666b073437358215cd78ee962e79e5ffb982452), [`6e7265e`](https://github.com/ecopages/radiant/commit/6e7265edd7b260060cef5e948bd6dfd47778ee0b), [`9bce50d`](https://github.com/ecopages/radiant/commit/9bce50d1567b72b3846b147a2323e10843f5ec53), [`b198656`](https://github.com/ecopages/radiant/commit/b1986564e87f860ccf7509074ab0033779d3f8b8), [`53aac76`](https://github.com/ecopages/radiant/commit/53aac76223862a7845c24e2a11394154888318f3), [`c7add52`](https://github.com/ecopages/radiant/commit/c7add526084e4533b4dd34f14bf63ef9119e8eaf)]:
    - @ecopages/radiant@0.11.0
    - @ecopages/signals@0.11.0
    - @ecopages/jsx@0.11.0

## 0.4.2

### Patch Changes

- [#719](https://github.com/ecopages/radiant/pull/719) [`85393df`](https://github.com/ecopages/radiant/commit/85393df25720fb32e8ecf8c5eff7d2f7bcf084a0) Thanks [@andeeplus](https://github.com/andeeplus)! - The `bars` preset can now leave gaps inside the sound. New options shape a band's level: `floorLevel` (the analyser level at or below which a band is off), `range`, `curve` and `adapt` (scale against a decaying running maximum); the defaults keep the level as it was. Two defaults change for segmented canvas bars (`segments`): they no longer apply `floor` while playing, so a band that is off lights no segment, where it used to light at least two of 14, and a peak cap is not drawn on an empty bar. `idle: 'floor'` now rests segmented bars as one dim lowest segment instead of the `floor` height.

    The canvas bars also take a `variant`: `led` (the default when `segments` is set), `solid` (rounded tops), `line` (hairlines, with `lineWidth`) and `mirror` (grows up and down from the middle). They share the level shaping, have no minimum height, and rest as nothing or one dim hairline with `idle: 'floor'`; without `variant` the bars look as before.

- [#715](https://github.com/ecopages/radiant/pull/715) [`36e3bdc`](https://github.com/ecopages/radiant/commit/36e3bdc5b505583079ef5a6499de542c690484bc) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `AudioVisualizerController` and `createAudioVisualizerController` to `@ecopages/radiant-ui/controllers`, with the `bars` (DOM `--level` or canvas) and `wave` presets, the `AudioVisualizerPreset`, `AudioFrame`, `BarsOptions` and `WaveOptions` types, and the preset utilities `logBands`, `bandPeak` and `createCanvasSurface` for writing your own. The controller runs one frame loop while an audio or video element plays and reads the sound through an analyser of its own. The first time an element is visualized its sound is routed through one shared `AudioContext` straight to the speakers, and that cannot be undone, so a visualized element must keep same-origin or CORS-enabled sources (redirects included) for its whole life: a later cross-origin source without `crossorigin` is silent and reported as the `opaque` state, and a context the browser suspends or interrupts silences the media until it runs again. The controller stays idle when the browser has not allowed the audio context to start, reports `opaque` while the media plays a cross-origin source without `crossorigin` (and builds no graph), stays at rest under `prefers-reduced-motion`, and swaps presets at runtime with `setPreset`. `refresh()` re-evaluates the getters and `getEnabled`, and `resume()` starts the context from a click or key handler (not verified on iOS or WebKit). The canvas `bars` preset takes `padding`, `segments`, `segmentGap`, `ends`, `colorEnd`, `peaks: { hold, fall }` and `idle: 'floor'` (LED-style bars with peak caps that keep drawing at rest, so they show under reduced motion), `wave` takes `padding`, `createCanvasSurface` takes an `onResize` callback, and `stepPeak`, `litSegments` and `segmentBounds` are exported for presets you write. `onState` is called on each change of `getState()`, never per frame. `getStream` visualizes a `MediaStream` instead of an element (exactly one of `getMedia` and `getStream`): its source goes to the analyser only, never to the speakers, its tracks are never stopped, it is idle while the stream has no live audio track, and `refresh()` picks up a new or `null` stream.

- [#711](https://github.com/ecopages/radiant/pull/711) [`2602ae3`](https://github.com/ecopages/radiant/commit/2602ae35c5de42673c1842582d988526835afc64) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop an icon inside a `RuiButton` from shrinking when the button is too narrow for its label.

- [#719](https://github.com/ecopages/radiant/pull/719) [`85393df`](https://github.com/ecopages/radiant/commit/85393df25720fb32e8ecf8c5eff7d2f7bcf084a0) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `CaptionsController` and `createCaptionsController` to `@ecopages/radiant-ui/controllers`: captions and subtitles for a media element from cue data, WebVTT text or a URL, one track shown at a time, drawn by the browser (kept above a controls element) or written as text into an overlay element.

- [#727](https://github.com/ecopages/radiant/pull/727) [`1b7401f`](https://github.com/ecopages/radiant/commit/1b7401ff416625a68cbe645bd928eebf960d622d) Thanks [@andeeplus](https://github.com/andeeplus)! - `CaptionsController` accepts a `getMedia` that returns `null` while the media element is not rendered yet. `attach()` does nothing then, the state reports no tracks, and a later `refresh()` or `attach()` picks the element up.

- [#712](https://github.com/ecopages/radiant/pull/712) [`5142f11`](https://github.com/ecopages/radiant/commit/5142f118c96bca1858686bce025d3f38476d6384) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix accessibility defects in the behavioural controllers.

    - Escape: `DismissController` sends it to one layer per key press, the top-most nested open one first, and ignores it while an input method is composing. An Escape whose default a handler already prevented reaches no layer. `onDismiss` may return `false` for an Escape it did not act on, and the key then goes to the next layer; any other return value counts as handled. A closed `rui-select` or `rui-combobox` no longer prevents Escape, so an enclosing dialog or popover still closes; `rui-combobox` prevents it only when it clears its text. A window blur or tab switch is no longer treated as focus leaving.
    - Modifier keys: `RovingController` and `MenuTreeController` leave Alt, Ctrl and Meta keys to the browser.
    - Roving and text fields: `RovingController` leaves keys typed in a text field that is not an item alone (a textarea, a contenteditable element, or an input of type text, search, email, url, tel, password, number or a date type). Checkboxes, radios, buttons, ranges and selects nested in an item stay navigable. `isRovingKeyIgnored` is exported.
    - Focus loop: `FocusTrapController`, and `rui-dialog` with it, loops over visible, enabled, non-inert focusable elements only, skipping `[hidden]`, `[inert]`, `visibility: hidden` and controls disabled by a `<fieldset disabled>` ancestor. `getFocusableElements` relies on `checkVisibility`. `queryFocusableCandidates` and `findFirstFocusableCandidate` now also match `summary`, `[contenteditable]`, `audio` and `video` with `controls`, and `iframe`, and skip `input[type=hidden]` and `contenteditable="false"`; `rui-tooltip` and `rui-hover-card` use them to find their trigger and first focusable, so they can resolve a different element than before.
    - Menus: `MenuTreeController` closes only the focused submenu on Escape, supports `menuitemcheckbox` and `menuitemradio`, including inside a `role="group"`, and lets only a `menuitem` own a submenu.
    - Option ids: `setCollectionActive` gives options unique ids from `uniqueId(idPrefix)` instead of `${idPrefix}-${index}`, so code or tests that look an option up by `prefix-0` need updating.
    - Sortable: `SortableController` cancels a pointer drag on Escape and adds `move` and `moveBy` for a non-drag alternative. `SortableSource` gains `'programmatic'`, so an exhaustive `switch` over it needs a new case.

    The controller docs list what each controller does and what the component must provide.

    Popups inside a dialog.

    - `PopoverController` portals into the nearest `[aria-modal="true"]` ancestor of the anchor when no `getPortalContainer` is given or it returns `null` (an open modal `<dialog>` counts too), so `rui-popover` and `rui-hover-card` opened inside a `rui-dialog` render above it instead of below its z-index.
    - A click on the `rui-dialog` backdrop that closes a popup inside it no longer also closes the dialog.
    - `rui-popover` sets `aria-haspopup="dialog"` on its trigger.
    - `rui-tooltip` closes on Escape through `DismissController`, so inside a dialog the first Escape hides the tooltip and the second closes the dialog.
    - `rui-menu-button` also closes when focus leaves it, so a menu does not stay open in a dialog that closed.

    Consumer-visible effects of a popup that portals into a modal surface instead of `document.body`: it inherits the surface's text color, font and alignment, selectors such as `.my-dialog button` now reach its content, its items join the dialog's Tab order at the end of the surface, and code that looks for the popup under `body` will not find it. Floating positions are corrected for an ancestor that is a containing block for fixed elements (`transform`, `filter`, `contain`), and recomputed when a transition ends on one. `rui-menu-button` sets `tabindex="-1"` on its menu so a press on a separator, padding or disabled item keeps focus inside. `rui-popover` removes the `aria-*` it set on its anchor when it disconnects or the anchor changes, and keeps an `aria-haspopup` the anchor already has.

- [#716](https://github.com/ecopages/radiant/pull/716) [`d5aa006`](https://github.com/ecopages/radiant/commit/d5aa0061c7ac8f4eaa2a37bce825c045b3860f3e) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `CopyController` and `MediaRecorderController` to `@ecopages/radiant-ui/controllers`. `createCopyController` copies text to the clipboard on a click and reports `idle`, `copied` or `error` as `data-copy-state`, with an announcement callback. `createMediaRecorderController` records the microphone or camera with permission states, pause, a time limit, a result URL it revokes and a stream other controllers can read.

- [#728](https://github.com/ecopages/radiant/pull/728) [`3d6503d`](https://github.com/ecopages/radiant/commit/3d6503d0761d68b6503fbb74a88c20188f58c632) Thanks [@andeeplus](https://github.com/andeeplus)! - `RuiDialogClose` with children renders a normal in-flow ghost `RuiButton` instead of the absolutely positioned corner button, so `<RuiDialogClose>Cancel</RuiDialogClose>` sits in a `RuiDialogActions` row. Without children it is still the corner icon button.

- [#743](https://github.com/ecopages/radiant/pull/743) [`52cb1bf`](https://github.com/ecopages/radiant/commit/52cb1bf7a7b8daf56c9ce45300ca28edc0af59bb) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `HotkeyController` and `createHotkeyController` to `@ecopages/radiant-ui/controllers`: a handler per key string such as `mod+k`, `shift+ArrowLeft` or `Space` on a target, skipping text fields, composing and keys another handler already prevented, with an optional capture phase.

- [#714](https://github.com/ecopages/radiant/pull/714) [`9a17b23`](https://github.com/ecopages/radiant/commit/9a17b23349654f62e6979f2f7df01772bd7532ae) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `MediaController` and `createMediaController` to `@ecopages/radiant-ui/controllers`, with the `MediaState`, `MediaStatus`, `MediaControllerConfig` and `MediaLoadOptions` types: the playback core of an `HTMLAudioElement` or `HTMLVideoElement`, so a player with custom controls never listens to a media event. It reports one state snapshot derived from the element (`idle`, `loading`, `ready`, `playing`, `paused`, `ended` or `error`, with position, duration, buffered ranges, seekable window, `currentSrc`, volume, rate, `waiting`, `seeking`, `live` and `blocked`), calls `onProgress` once per animation frame while playing, and offers `load` (with `autoplay` and `startAt`), `retry`, `play`, `pause`, `toggle`, `seek`, a debounced `scrub`, `skip`, `goLive` and the volume, mute, rate and loop setters. `play()` never returns a promise that does not settle on an element with no source, treats an interrupted play as quiet and an autoplay refusal as `blocked`, and does nothing after a rejected `resolveSource` until `load()` or `retry()` (`seekable` is `false` meanwhile). An optional `resolveSource` hook loads through a Blob for servers without range requests, with `releaseSource` to revoke it, and a newer `load()` or a `destroy()` discards a stale resolution. `destroy()`, and `attach()` to another element, pause and release in a microtask and only when no controller is attached to the element any more, so a DOM move keeps playing; the resolved source is released once, by the last controller, and only with `clearSourceOnDestroy`: otherwise the element keeps `src` and the next `load()` releases it.

    Add `formatMediaTime`, `clampSeek` and `bufferedEnd`, with the `FormatMediaTimeOptions` and `TimeRangesLike` types, to `@ecopages/radiant-ui/helpers`.

- [#723](https://github.com/ecopages/radiant/pull/723) [`1943a69`](https://github.com/ecopages/radiant/commit/1943a6971a0fbc195c0bc67a6600782d9a66b43e) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix the number field's value and steppers sitting off the center line, most visibly in a field that is sized smaller than the default control. The group now owns the control height and the input fills it, so a caller that sets the group's height no longer clips an input that insisted on its own taller minimum. The increment and decrement steppers now draw a plus and a minus icon (`RuiIconPlus` and `RuiIconMinus`, also exported from `@ecopages/radiant-ui/icons`) instead of the text characters `+` and `-`, whose vertical position followed the font's metrics. A stepper that is given its own children is unchanged.

- [#738](https://github.com/ecopages/radiant/pull/738) [`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd) Thanks [@andeeplus](https://github.com/andeeplus)! - Published type declarations now use explicit file extensions on relative imports, so TypeScript projects on `moduleResolution` `node16` or `nodenext` resolve the packages' types.

- [#722](https://github.com/ecopages/radiant/pull/722) [`b9c3d9c`](https://github.com/ecopages/radiant/commit/b9c3d9c9c0c3bd4e9e1f32f27d8680afa115fdba) Thanks [@andeeplus](https://github.com/andeeplus)! - Animate the `rui-sidebar` mobile drawer. The pane now keeps a fixed width and slides in from its edge with `transform` (300ms decelerating in, 200ms accelerating out, from `--duration-slow`, `--duration-normal`, `--ease-out` and the new `--ease-in` token) instead of animating its width, and the scrim fades with it. The drawer stays visible until the slide-out ends, with pointer events off and the pane `inert` from the moment it closes, and a toggle mid-transition reverses from the current position. Under `prefers-reduced-motion` the pane and scrim cross-fade instead of sliding, and nothing animates on first paint or when the viewport crosses the breakpoint. The scrim is no longer toggled with the `hidden` attribute (custom `data-ref="scrim"` markup should drop `hidden`; CSS shows it only on mobile), and the mobile pane keeps `box-shadow` in both states (the closed drawer is `visibility: hidden`), so a `sidebar.docs.css`-style override should target the pane without a `data-state` selector. Style the timing through `--rui-sidebar-enter` and `--rui-sidebar-exit`.

- [#743](https://github.com/ecopages/radiant/pull/743) [`52cb1bf`](https://github.com/ecopages/radiant/commit/52cb1bf7a7b8daf56c9ce45300ca28edc0af59bb) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix `rui-slider` so a key pressed with Alt, Ctrl or Meta, such as Alt+ArrowLeft for browser Back, no longer moves the thumb and is no longer prevented.

- [#711](https://github.com/ecopages/radiant/pull/711) [`2602ae3`](https://github.com/ecopages/radiant/commit/2602ae35c5de42673c1842582d988526835afc64) Thanks [@andeeplus](https://github.com/andeeplus)! - Make `RuiToolbar` scroll horizontally, with its scrollbar hidden, instead of overflowing its container when its controls do not fit. Its children keep their width rather than shrinking.
- Updated dependencies [[`a5aca39`](https://github.com/ecopages/radiant/commit/a5aca39abf138870d9642d7b1996d5c2fca643d1), [`075da44`](https://github.com/ecopages/radiant/commit/075da444e9d2d903b2100f99cc294c27cc0e5d1b), [`d787d54`](https://github.com/ecopages/radiant/commit/d787d54d9dd244280f6b2123cf57a1d2c54bacbd), [`4bfd993`](https://github.com/ecopages/radiant/commit/4bfd993d735b3f29aeb4fe37840ba01a174954b0), [`cb85c93`](https://github.com/ecopages/radiant/commit/cb85c93eac1732f30f82c4b5cb83d56e187bb8a0), [`ed3c7f0`](https://github.com/ecopages/radiant/commit/ed3c7f0f2718ae26cf32403333a0bf129587ed32), [`c8239ff`](https://github.com/ecopages/radiant/commit/c8239ff1b73b5fa740b8cdf6479c3af6259a71ab), [`175124f`](https://github.com/ecopages/radiant/commit/175124f3c59a0cb12caa0f35d9d4ae5b9588aa79), [`1052bcc`](https://github.com/ecopages/radiant/commit/1052bcc9312db7490ee264f5ca303a4c6912044a), [`45d2dbb`](https://github.com/ecopages/radiant/commit/45d2dbbad4e2c4c7028afd74d4edfac7e03df8a4)]:
    - @ecopages/jsx@0.10.0
    - @ecopages/radiant@0.10.0
    - @ecopages/signals@0.10.0

## 0.4.1

### Patch Changes

- [#706](https://github.com/ecopages/radiant/pull/706) [`f84a117`](https://github.com/ecopages/radiant/commit/f84a117a63433195b8cadf84931763bdc54caf8d) Thanks [@andeeplus](https://github.com/andeeplus)! - Follow-ups to the reusable controllers.

    `SwipeController` takes `minVelocity` and `dominance`, so a short fast flick counts and a diagonal drag does not, and `PointerDragController` reports `elapsedMs`. `FocusTrapController` takes `getEnabled` and `getReturnFocus` and has `focusFirst()` and `focusLast()`. `SortableController` has an opt-in `preview` that lifts the item out of its container to follow the pointer, with a placeholder that marks where it will land. `ScrollLockController` takes a `getTarget`, so an app shell with an inner scroll container can lock it.

    Select, combobox, date-field and date-range-picker gain a `portal` option, off by default, and every portal-capable popup (those four, `rui-popover` and `rui-hover-card`) gains `portalContainer`, a selector, element or function resolved when the popup opens.

    A portaled popup inside a popover no longer closes it: a node moved by `PortalController` counts as inside the surface it came from.

- [#699](https://github.com/ecopages/radiant/pull/699) [`2067d66`](https://github.com/ecopages/radiant/commit/2067d66fbbd499fd01df451754908ba9b63f8551) Thanks [@andeeplus](https://github.com/andeeplus)! - `parseNumber` now returns `null` for text that is not a number, such as `abc` or `12abc`, instead of dropping the stray characters and returning `0` or `12`. It ignores only the group separator, currency, percent sign, unit and spaces the formatter itself writes, and reads the locale's own minus sign, so formatted values still parse back. `rui-number-field` keeps its committed value when the typed text is not a number.

- [#697](https://github.com/ecopages/radiant/pull/697) [`a7be74d`](https://github.com/ecopages/radiant/commit/a7be74d61238c256db4b740ddb75141d5ab1704a) Thanks [@andeeplus](https://github.com/andeeplus)! - Add the `@ecopages/radiant-ui/controllers` and `@ecopages/radiant-ui/helpers` entries, the reusable logic Radiant UI components are built from.

    Controllers attach to a host and tear down with it, each with a `createX(host, config)` factory: event listeners, mutation and resize observation, dismissal, popover, portal, focus trap, scroll lock, roving tabindex, swipe, pointer drag, sortable (with drag between containers), and menu tree controllers. Main controllers expose `protected` hooks at their decision points. `SwipeController` is built on `PointerDragController` and reports a release outside the element.

    Helpers are the pure logic behind them: date, selection and segment logic, masks, number formatting, parsing and numeric ranges, text filtering, `cycleValue`, `uniqueId` and `isCssSafeId`, ordering and floating-position decisions.

    `rui-tag-group` gains an opt-in `reorderable` attribute and a `rui-reorder` event; Space lifts a tag instead of selecting it. The carousel flips its swipe direction in right-to-left layouts, `rui-dialog` releases its scroll lock and returns focus when it disconnects while open, and pointer drags ignore a non-primary button.

## 0.4.0

### Minor Changes

- [#675](https://github.com/ecopages/radiant/pull/675) [`4d1137b`](https://github.com/ecopages/radiant/commit/4d1137bbffca86cc36c4f547acda200b0e164941) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-form` now validates against a form-associated control's own validity. A host that calls `ElementInternals.setValidity` blocks submission and shows its message in the field's error region; a rule or resolver message wins. `FormAssociatedElement` exposes `validity` and `validationMessage`, and `registerFieldControl` accepts an optional `validity` reader. A subclass that already declares its own `validity` or `validationMessage` member must rename it or match the new getter types.

### Patch Changes

- Updated dependencies [[`4d1137b`](https://github.com/ecopages/radiant/commit/4d1137bbffca86cc36c4f547acda200b0e164941)]:
    - @ecopages/radiant@0.9.0
    - @ecopages/jsx@0.9.0
    - @ecopages/signals@0.9.0

## 0.3.6

### Patch Changes

- [#666](https://github.com/ecopages/radiant/pull/666) [`81c44f7`](https://github.com/ecopages/radiant/commit/81c44f70bd8ed8b8c195fe8f4ad782e966dd1205) Thanks [@andeeplus](https://github.com/andeeplus)! - `RuiNumberField` shows an empty field as empty instead of `0`, with no `aria-valuenow` and an empty form value, and commits a typed `0` by setting `value` and emitting `rui-change`. Stepping from empty still starts at `0` or `defaultValue`.

## 0.3.5

### Patch Changes

- [#664](https://github.com/ecopages/radiant/pull/664) [`201fd64`](https://github.com/ecopages/radiant/commit/201fd649b8ca672e44830dfb1e289f4effa1e88d) Thanks [@andeeplus](https://github.com/andeeplus)! - A custom control host now paints its own field ARIA, and `RuiFieldError` can show an error that does not belong to a control.

    - `RuiField` no longer writes `id`, `data-rui-field-managed` or `aria-*` onto a host registered with `registerFieldControl` that declares `data-rui-aria-target(s)`. It publishes `labelId`, `describedBy` and `disabled` on `fieldContext` (new fields on `FieldContextValue`), and the host binds them declaratively from `@ecopages/radiant-ui/field`: `{...fieldAria(this.field)}` on the target in a `render()` tree, or `@bindTo(fieldAriaBindings('input'))` on the `@contextSelector` field for authored DOM. A target that renders after the field connected is now labelled, and a host that never rendered its target stays free of ARIA. Catalog hosts and native inputs are unchanged. A third-party host that relied on the field's writes must bind the context; the bound attributes include the target `id` that the label's `htmlFor` points at.
    - Migration for a third-party host that paints its own ARIA: the field no longer sets native `disabled` on its target, so bind it yourself (for example `<input disabled={this.field?.disabled} {...fieldAria(this.field)} />`). Painted hosts support a single ARIA target, because `fieldAria` and `fieldAriaBindings` yield one `id`; a host with several targets (`data-rui-aria-targets`) must assign its own ids.
    - `RuiFieldError` takes an `error` prop (with `children` as the fallback). It renders that content, is visible while non-empty, works outside `RuiField` and on the server, and carries `data-rui-field-error-controlled` so the enclosing field neither overwrites nor hides it.

    `@ecopages/radiant-ui` requires `@ecopages/jsx`, `@ecopages/radiant` and `@ecopages/signals` 0.8.3 or later: the `fieldAria()` spread adds and drops attributes, and only that release keeps the element when bound attributes change ([#659](https://github.com/ecopages/radiant/issues/659), [#660](https://github.com/ecopages/radiant/issues/660)). The peer ranges are raised to `>=0.8.3`.

- Updated dependencies [[`8633356`](https://github.com/ecopages/radiant/commit/863335695b59e88742fa941f565a311f6bb0c48f), [`16efb9e`](https://github.com/ecopages/radiant/commit/16efb9eb8242d870a13ca9fa1f48439e12de3eaf), [`b62a0e2`](https://github.com/ecopages/radiant/commit/b62a0e21e37e2be179fc71b911ba134445df75b3), [`1a6902d`](https://github.com/ecopages/radiant/commit/1a6902dc7d4012747c05b6e30c0c53b219d9163b)]:
    - @ecopages/radiant@0.8.3
    - @ecopages/jsx@0.8.3
    - @ecopages/signals@0.8.3

## 0.3.4

### Patch Changes

- [#647](https://github.com/ecopages/radiant/pull/647) [`5f154a0`](https://github.com/ecopages/radiant/commit/5f154a07abb3570e8f31f519b9c6f5c4b52c3155) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop repeating `@utility` output once per component in the built `styles.css`. `styles.css` shrinks from 241,873 B to 202,740 B (about 16%) and each `.rui-button--*` rule carries one `background-image: none` instead of 61.

    In forced-colors mode the sheen is now removed as `sheen.css` intends; the old output let the `background-image` declaration override the `none` override.

## 0.3.3

### Patch Changes

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Buttons now move down by `--press-shift` (1px) while pressed, the small nudge shadcn uses, using a new `--ease-out-strong` curve, and the button transition drops from 300ms to `--duration-fast` and animates only color, shadow and transform. The icon toggle and clear buttons press the same way. Button hover styling applies only on devices that support hover, and `prefers-reduced-motion` disables the movement. The Windows 95, Mac OS Classic and macOS themes set `--press-shift: 0px` so their controls do not move.

- [#637](https://github.com/ecopages/radiant/pull/637) [`367d225`](https://github.com/ecopages/radiant/commit/367d225ef217a645ab262edbe8f56703f5c032c2) Thanks [@andeeplus](https://github.com/andeeplus)! - The date field, date range picker and number field take their font size from `--text-control-input` and inherit the line height instead of applying `text-sm`, so their text sits on the same 21px line as the text input and the date input, and follows the larger mobile input size.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Radiant Default is close to the Zed theme's density, one step larger on the controls: 28, 32, and 36px controls (was 32, 40, and 48px), 14px control text, 10px by 4px control padding, and the 4px-base spacing scale, so control rows are compact inside evenly spaced layouts while hit areas stay well above the 24px WCAG 2.2 minimum. `--rui-density` still scales the sizes and the spacing together. The Vercel theme is also one size step smaller: 28, 32, and 40px controls with 13px control text and trimmed menu, tab, and tooltip padding; its colors, borders, and radii are unchanged.

    The `@ecopages/radiant-ui/tokens/spacing/comfortable` pack keeps the earlier 32/40/48px controls, and every other complete theme in `@ecopages/radiant-themes` imports it, so their sizes do not change. Import it after `themes/default` to restore the earlier Radiant Default density. The `compact` and `wide` packs are unchanged.

- [#637](https://github.com/ecopages/radiant/pull/637) [`e8bb10e`](https://github.com/ecopages/radiant/commit/e8bb10ec1dd3b4d9e63fde96128d34f71287df13) Thanks [@andeeplus](https://github.com/andeeplus)! - Filled and destructive buttons use a border in their own fill color, including their hover, active and pressed states, instead of a transparent one. At fractional zoom or display scaling the transparent border let the fill end a pixel or two short and soft next to an outline button, which looked like a height difference; the border now snaps to whole device pixels like the outline button's.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Composite controls (combobox, select, number field, date input, date field, date range picker, autocomplete and input group) now share `--size-control-md` with the text input. Their inner fields no longer add vertical padding on top of the minimum height, and the combobox, select and date field toggle buttons follow `--size-control-sm` instead of a fixed 2rem, so a theme with compact controls no longer renders them taller than a text input.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Popups, dialogs and value changes now animate with short, origin-aware motion. Floating popups (select, combobox, menus, popover, date pickers) fade and scale in from the side facing their anchor and leave faster than they arrive; tooltips fade; hover cards and the dialog surface scale in, and the dialog backdrop fades. The toast stack uses `--duration-slow` and `--ease-out-strong` instead of 400ms. The meter fill, slider range fill and thumb, and knob arc ease between values (sliders and knobs skip the transition while dragging through a new `data-dragging` attribute), checkbox and radio marks scale in, and disclosure, tree and treegrid chevrons share the strong ease-out. New `--popup-*`, `--tooltip-duration`, `--hover-card-enter-duration`, `--dialog-*`, `--backdrop-duration` and `--check-duration` tokens tune or disable it, `prefers-reduced-motion` removes the movement, and `PopoverController` keeps a portaled surface mounted until its exit finishes. The Windows 95 and Mac OS Classic themes set these durations to `0ms` so popups appear instantly.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - Radiant Default's defaults change: `--rui-radius-scale` is 0.7, `--rui-border-alpha` is 11%, and the neutral seed now reads a new `--rui-neutral-tint` multiplier (default 1.3) that scales the grey chroma, so the greys carry a visible hint of the neutral hue. The docs tuner offers border opacity from 0 to 100%.

    Check boxes and radios take their size from `--rui-choice-size` (default `1rem`, so every other theme is unchanged); Radiant Default sets it from `--size-control-sm`, so they follow `--rui-density`. Their keyboard focus ring offset is 1px instead of 2px.

    In dark mode the pressed and active fills of filled controls (`--primary-dark`, `--secondary-dark`, `--error-dark`, `--success-dark`, `--info-dark`, `--warning-dark`) are now one step darker than the resting color but still light, so the near-black `on-*` text keeps its contrast. They used the dark shades of the light mode, which put dark text on a dark fill when a filled button was pressed or selected.

- [#637](https://github.com/ecopages/radiant/pull/637) [`26f6150`](https://github.com/ecopages/radiant/commit/26f61508f3ebba9b643fc93ab457f2e384452667) Thanks [@andeeplus](https://github.com/andeeplus)! - The remove button of a `RuiTagGroup` tag draws a smaller, quieter cross inside its 16px hit area, and a tag that has one trades some end padding for it, so the cross no longer crowds the label.

- [#637](https://github.com/ecopages/radiant/pull/637) [`859ac1c`](https://github.com/ecopages/radiant/commit/859ac1c8d4e2dad96d6389670a0bc6edc5a40889) Thanks [@andeeplus](https://github.com/andeeplus)! - The toast close button now sits inside the toast, at the end of the row (at the start for toasters positioned at the start of the screen), as a 24px ghost button with a 14px icon instead of a 20px badge on the corner whose icon filled the circle. The knob arc ends follow `--rui-knob-linecap` (`round`, `butt` or `square`, default `round`); the sharp radius pack and the Zed, VS Code, High Contrast, Windows 95 and Mac OS Classic themes set `butt`, and a `--rui-radius-scale` of exactly 0 squares the ends too.

    Tags in `RuiTagGroup` and their remove buttons follow the radius scale (`--radius-control` and `--radius-sm`) instead of staying fully rounded, so a square or lightly rounded theme gets square tags.

- [#637](https://github.com/ecopages/radiant/pull/637) [`311dea5`](https://github.com/ecopages/radiant/commit/311dea533f361dd4a9057f51081774dac27135f7) Thanks [@andeeplus](https://github.com/andeeplus)! - Toast variants draw real icons instead of letters and a cross: info and warning keep their meaning with a circled `i` and a triangle exclamation, and an error toast uses a circled exclamation, so a failure no longer shows two crosses next to the close button. `@ecopages/radiant-ui/icons` exports `RuiIconAlertCircle`, `RuiIconAlertTriangle` and `RuiIconInfo`.
- Updated dependencies [[`2abd106`](https://github.com/ecopages/radiant/commit/2abd106079f005b388d49337da87118e5f51dabe)]:
    - @ecopages/radiant@0.8.1
    - @ecopages/jsx@0.8.1
    - @ecopages/signals@0.8.1

## 0.3.2

### Patch Changes

- [#624](https://github.com/ecopages/radiant/pull/624) [`9dd78b7`](https://github.com/ecopages/radiant/commit/9dd78b7c85550a8b5c6f984dfe58d58249f826a8) Thanks [@andeeplus](https://github.com/andeeplus)! - Field controls placed as a host's slotted content are found again with Radiant 0.8.0: the field lookup reads `slottedElements` instead of the removed `getSlotElements`.
- Updated dependencies:
    - @ecopages/jsx@0.8.0
    - @ecopages/radiant@0.8.0
    - @ecopages/signals@0.8.0

## 0.3.1

### Patch Changes

- [#587](https://github.com/ecopages/radiant/pull/587) [`0877ec5`](https://github.com/ecopages/radiant/commit/0877ec5a738d7bc9addbb59da2880c10f134be2b) Thanks [@github-actions](https://github.com/apps/github-actions)! - Correct the hover card documentation: the warmup and cooldown are shared between hover cards only, and `rui-tooltip` keeps its own `delay`.

- [#587](https://github.com/ecopages/radiant/pull/587) [`26dbfe5`](https://github.com/ecopages/radiant/commit/26dbfe523af7230f95998e99869d8680fd820726) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-calendar` and `rui-date-range-picker` now preview the range while hovering a day after the start is chosen, and clear the preview when the pointer leaves the grid.

- [#587](https://github.com/ecopages/radiant/pull/587) [`dfc9317`](https://github.com/ecopages/radiant/commit/dfc93175c2b794e5a7867cbf34d47dc7bf8cbd15) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-carousel` autoplay now pauses on mouse hover, and changing `transition` after load swaps the `rui-carousel--*` animation class.

- [#587](https://github.com/ecopages/radiant/pull/587) [`399bb68`](https://github.com/ecopages/radiant/commit/399bb68facb18896f7d4b2c104e280cc8c443a2a) Thanks [@github-actions](https://github.com/apps/github-actions)! - Combobox: the input `aria-controls` now names the live listbox id, and Escape on a closed combobox clears a committed value even when the input text was erased.

- [#587](https://github.com/ecopages/radiant/pull/587) [`48a9e27`](https://github.com/ecopages/radiant/commit/48a9e271ebf26745d88e5acd3e5b3c3b49297a3a) Thanks [@github-actions](https://github.com/apps/github-actions)! - Date field and date range picker: Escape and completing a selection return focus to the calendar button instead of dropping it to the page body. Outside clicks still leave focus where they land.

- [#587](https://github.com/ecopages/radiant/pull/587) [`b42042d`](https://github.com/ecopages/radiant/commit/b42042dfe959759cd9ad27d2399d326d1c78297c) Thanks [@github-actions](https://github.com/apps/github-actions)! - Dialog: the host `alert` prop now drives `role` (`alertdialog` or `dialog`) and limits the tab loop to the actions, live. `RuiDialogClose` keeps its visible text as its accessible name and applies the `Close` label only to the icon-only button.

- [#587](https://github.com/ecopages/radiant/pull/587) [`93a35d0`](https://github.com/ecopages/radiant/commit/93a35d0944f35ffd132fd2b337af8021a8842085) Thanks [@github-actions](https://github.com/apps/github-actions)! - Toast: the `error` variant now renders with `role="alert"`, `aria-live="assertive"` and `aria-atomic="true"`, as the docs state. Other variants keep `role="status"`.

- [#587](https://github.com/ecopages/radiant/pull/587) [`0c555a6`](https://github.com/ecopages/radiant/commit/0c555a6120961b88380b275ca76a8f18c9eddd71) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-form` reset keeps the form `defaultValues` for fields that declare no default of their own, and `rui-combobox` and `rui-autocomplete` show every option again after a native form reset clears the typed text.

- [#587](https://github.com/ecopages/radiant/pull/587) [`bf2eb5f`](https://github.com/ecopages/radiant/commit/bf2eb5f718d082fbc5c21d10ddc1b22cfdb5796f) Thanks [@github-actions](https://github.com/apps/github-actions)! - The form store applies one rule for field defaults: `null` and `undefined` both mean "no default" when registering, updating options and resetting.

- [#587](https://github.com/ecopages/radiant/pull/587) [`fe20f16`](https://github.com/ecopages/radiant/commit/fe20f166f19fb8374993ff70a3b388c7fded021e) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-tooltip`, `rui-hover-card` and `rui-carousel` bind their host pointer listeners through `@onEvent({ host: true })`. Behaviour is unchanged.

- [#587](https://github.com/ecopages/radiant/pull/587) [`f59e06a`](https://github.com/ecopages/radiant/commit/f59e06a891eaa8e8daef8fca8ac6ad6494889e07) Thanks [@github-actions](https://github.com/apps/github-actions)! - Hover card: moving the pointer from the trigger onto the card now keeps it open instead of closing it after `closeDelay`, and Escape dismisses the card for good instead of reopening it when focus returns to the trigger.

- [#587](https://github.com/ecopages/radiant/pull/587) [`506ace3`](https://github.com/ecopages/radiant/commit/506ace361a42f6df767f6d30c9f9d287df8db84b) Thanks [@github-actions](https://github.com/apps/github-actions)! - A nested `.dark` section on a light page now restyles kit components: the semantic color utilities read the role tokens (`--primary`, `--surface`, ...) directly where they are used, and the `--color-*` aliases are declared on `:root` and `.dark`, so they exist on a light page and follow a nested dark scope. Themes and apps should override the roles (`--primary`), not the `--color-*` aliases.

- [#587](https://github.com/ecopages/radiant/pull/587) [`c51327f`](https://github.com/ecopages/radiant/commit/c51327fa3d18f03a51527ed90c6c9671845ee487) Thanks [@github-actions](https://github.com/apps/github-actions)! - Declare the fixed host roles of `rui-sidebar` (`complementary`) and `rui-toast` (`listitem`) with `hostAttributes`. A `<rui-sidebar>` authored without its view now has its landmark role in server output, and a `role` authored on either host is kept instead of overwritten.

- [#587](https://github.com/ecopages/radiant/pull/587) [`6c2c8c2`](https://github.com/ecopages/radiant/commit/6c2c8c23d59fe0b83e56fad75aab03b76a2777a7) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-date-range-picker` now emits `start` and `end` in `rui-change` sorted the same way as `value`, so a handler never stores an inverted range.

- [#587](https://github.com/ecopages/radiant/pull/587) [`e653858`](https://github.com/ecopages/radiant/commit/e6538588a1c5672394e0d2ce40683ae9553f5bc0) Thanks [@github-actions](https://github.com/apps/github-actions)! - Fix `registerFieldControl` not reaching `rui-field`, and `rui-checkbox-group` ignoring its checkboxes when the checkbox entry is imported first. Entries now share code through `dist/chunks/`; chunk file names are content hashes and must not be imported; use only the documented entries.

- [#587](https://github.com/ecopages/radiant/pull/587) [`73ff9f6`](https://github.com/ecopages/radiant/commit/73ff9f666001d8307c80ea7dbaa8691292b1b45f) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-sidebar` puts its `label` only on the `complementary` landmark (the host); the roleless pane no longer carries an ignored `aria-label`. The `RuiSidebar` view stamps `role="complementary"` so server-rendered markup has a named landmark before hydration.

- [#587](https://github.com/ecopages/radiant/pull/587) [`f7d50d2`](https://github.com/ecopages/radiant/commit/f7d50d299619c7609c6aae12e1571f9ec2621af9) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-slider` range thumbs now stop at `minDistance` on Home and End instead of jumping across the other thumb, and the held thumb rounds away from the other one so a step that does not divide `minDistance` never leaves them closer than the gap. Pointer drag also stops at the gap now instead of swapping the thumbs.

- [#587](https://github.com/ecopages/radiant/pull/587) [`a56ca9a`](https://github.com/ecopages/radiant/commit/a56ca9a06b8cfb84d68de276022a3356704eadce) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-window-splitter` falls back to 50 when `value` is not a number instead of writing `NaN` to `aria-valuenow` and the pane size.

- [#587](https://github.com/ecopages/radiant/pull/587) [`770593e`](https://github.com/ecopages/radiant/commit/770593ed18759acc5248b8e41cc3ee19e3954cd1) Thanks [@github-actions](https://github.com/apps/github-actions)! - Table: in `selection-mode="single"`, Space on the selected row now deselects it and emits `rui-change` with an empty value, as it does in `multiple` mode. Clicking a cell still only selects.

- [#587](https://github.com/ecopages/radiant/pull/587) [`0002ba5`](https://github.com/ecopages/radiant/commit/0002ba5e08e5e4c6735097d942892c9fba9d0d60) Thanks [@github-actions](https://github.com/apps/github-actions)! - An `aria-disabled` tag in `rui-tag-group` cannot be removed: its remove control is disabled (also in the server-rendered `RuiTag`), and Delete and Backspace neither remove it nor prevent default.

- [#587](https://github.com/ecopages/radiant/pull/587) [`79f2a05`](https://github.com/ecopages/radiant/commit/79f2a057696a0ac6637cb3899f6235edf0eafd66) Thanks [@github-actions](https://github.com/apps/github-actions)! - Tag group: a `disabled` group no longer removes tags. The remove control, Delete and Backspace are now no-ops and emit neither `rui-remove` nor `rui-change`, as the docs state.

- [#587](https://github.com/ecopages/radiant/pull/587) [`4a9ee57`](https://github.com/ecopages/radiant/commit/4a9ee571580bbfccdff5b88d695e8efa74377030) Thanks [@github-actions](https://github.com/apps/github-actions)! - `rui-toaster` clears its live region and sets the new text after a short gap, so repeated toasts, toasts updated in place (such as `toast.promise()` resolving) and toasts shown together are announced; a toast that turns into an error in place is announced from an assertive region. A toast accepts `announcement` (plain announcement text) and `closeLabel` (close button name, default `Close toast`); `rui-toast` takes `close-label`.

- [#587](https://github.com/ecopages/radiant/pull/587) [`6e256fc`](https://github.com/ecopages/radiant/commit/6e256fcb188bf665b84a04c1daf1c1a95634f110) Thanks [@github-actions](https://github.com/apps/github-actions)! - Window splitter: a written `value` outside 20-80 is now clamped, so the property, the reflected `value` attribute and `aria-valuenow` all hold the clamped value instead of exceeding `aria-valuemax`.
- Updated dependencies [[`786847b`](https://github.com/ecopages/radiant/commit/786847bf357488d556ae55246d065d3e6bbebc71), [`cabe09e`](https://github.com/ecopages/radiant/commit/cabe09ed8aa153864d40b2f04ac21dfafbfb9428), [`1f83249`](https://github.com/ecopages/radiant/commit/1f832490e487ef0f775a939d3f084b33902c9c39), [`c51327f`](https://github.com/ecopages/radiant/commit/c51327fa3d18f03a51527ed90c6c9671845ee487), [`bdd45b5`](https://github.com/ecopages/radiant/commit/bdd45b53ef136b0af26e30cd41357960f61dd32e), [`29500e8`](https://github.com/ecopages/radiant/commit/29500e818f8295e3496a408f326df48fb4f7067a), [`7455450`](https://github.com/ecopages/radiant/commit/7455450bcd1207303991cd74e8ad69c67873032d), [`df5747b`](https://github.com/ecopages/radiant/commit/df5747ba1ed3d69ac7a0aa59cd9085647ad97b65), [`77d430e`](https://github.com/ecopages/radiant/commit/77d430e864a4570b2b9c0af242fbc0de449e4094), [`985768c`](https://github.com/ecopages/radiant/commit/985768c652634565ffc5f2611e9b2b923085457f), [`61c48dc`](https://github.com/ecopages/radiant/commit/61c48dc4641d2a65414f931995ab33460963f242), [`27d5705`](https://github.com/ecopages/radiant/commit/27d57053c4a0124b867025bc6894bc1ee63c42f4), [`c05f033`](https://github.com/ecopages/radiant/commit/c05f0330e0ac37d6a48efb06875d68f6f55d1c85), [`28baef3`](https://github.com/ecopages/radiant/commit/28baef3940b6a6a5d4993d3909f787c2d3ef07f0)]:
    - @ecopages/jsx@0.7.0
    - @ecopages/radiant@0.7.0
    - @ecopages/signals@0.7.0

## 0.3.0

### Minor Changes

- [#469](https://github.com/ecopages/radiant/pull/469) [`af659ff`](https://github.com/ecopages/radiant/commit/af659ff374c7185f6500abb71af22b2ef118dee0) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** `RuiMeter`, `RuiCalendar`, `RuiToaster`, `RuiToc` and `RuiTabs` are now their custom-element classes instead of callable JSX wrappers; `RuiMeterElement`, `RuiCalendarElement`, `RuiToasterElement`, `RuiTocElement` and `RuiTabsElement` remain aliases of the same classes. JSX usage such as `<RuiMeter value={40} />` is unchanged; code that called an export as a function, such as `RuiMeter({ value: 40 })`, must render JSX instead. `RuiToast` and the tab helpers (`RuiTabList`, `RuiTab`, `RuiTabPanels`, `RuiTabPanel`) remain JSX views.

- [#474](https://github.com/ecopages/radiant/pull/474) [`1d35d3e`](https://github.com/ecopages/radiant/commit/1d35d3ed090dfbcc2819d03cf6beeae10e9d89ed) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking:** Default camelCase `@prop` attributes to kebab-case (`minWidth` becomes `min-width`) across observed attributes, client updates and SSR. To migrate authored HTML, rename camelCase attributes to kebab-case; JSX property names remain camelCase. Underscores map to hyphens too (`max_width` becomes `max-width`), and `@attr` now collapses runs of underscores the same way (`a__b` becomes `a-b`, was `a--b`). Reflected and server-rendered host attributes use the new names, so update CSS selectors and `getAttribute`/`setAttribute` calls (`[exclusivetoggles]` becomes `[exclusive-toggles]`). An explicit `attribute` option, or `source` on `@attr`, keeps its configured name; choose a lowercase `attribute` value when consumers write it in HTML.

    Radiant UI hosts follow the same rule: authored HTML such as `<rui-sidebar minWidth="200">` becomes `<rui-sidebar min-width="200">`.

### Patch Changes

- [#484](https://github.com/ecopages/radiant/pull/484) [`5e83088`](https://github.com/ecopages/radiant/commit/5e83088ddb39d40a4c4401be77155ae1626e8a20) Thanks [@andeeplus](https://github.com/andeeplus)! - Type each catalog tag from its class: `<rui-alert>` and `<RuiAlertElement>` accept the class's public props (`JSX_PROPS` plus its `HTMLElementTagNameMap` entry), and views render their hosts through those classes, which also registers them.

- [#445](https://github.com/ecopages/radiant/pull/445) [`8f08f63`](https://github.com/ecopages/radiant/commit/8f08f63de84be88224d435d4d5752033c60213d1) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep the open navigation menu trigger filled under the pointer in every theme; a theme's ghost-button hover used to replace the fill while the text kept its on-container color, so Windows 95 showed white text on gray. The macOS theme also fills boxed tab panels with the white content surface instead of a gray tint, and keeps pressed ghost buttons filled on hover.

    The Windows 95 theme draws a calendar inside a date popover without its own raised frame, so the popover is one bevel and the calendar title bar sits 3px from it.

    macOS calendar days are circles, and a selected range is one continuous band with a disc on each end instead of a row of separate ovals.

- Updated dependencies [[`4058bf9`](https://github.com/ecopages/radiant/commit/4058bf9c4a2cf98db9a50938c5ee0fdca7915ffd), [`1d35d3e`](https://github.com/ecopages/radiant/commit/1d35d3ed090dfbcc2819d03cf6beeae10e9d89ed), [`ab9404f`](https://github.com/ecopages/radiant/commit/ab9404ff953a66222c6aa7a472ebf6b9adde7228), [`977785f`](https://github.com/ecopages/radiant/commit/977785fc73b327648642d4eb3a317c6e19b7ffbb), [`817a98d`](https://github.com/ecopages/radiant/commit/817a98dd64b93d9fe08c2604b68d76949e61c669), [`a2789eb`](https://github.com/ecopages/radiant/commit/a2789ebb21f5c077fbb393a0fddae89d22d38477), [`719b466`](https://github.com/ecopages/radiant/commit/719b466308b749d2864b8e184dff1583e8c476dc), [`64010bf`](https://github.com/ecopages/radiant/commit/64010bf58e782ad78439f378d1e6aef9c234e87d), [`9234d6b`](https://github.com/ecopages/radiant/commit/9234d6bef0b29f4081a7b174aff240c3db703864), [`b5d2dad`](https://github.com/ecopages/radiant/commit/b5d2dade53815a474c11cddf7e32d3ea8fb87338), [`df1b225`](https://github.com/ecopages/radiant/commit/df1b2250e54f7245edcebc81e6207d96d226599d), [`f48dc1a`](https://github.com/ecopages/radiant/commit/f48dc1adbd1e43f6bfa3e0aa1ba2f28e3f3f3a4b), [`a7409b7`](https://github.com/ecopages/radiant/commit/a7409b7b8573d28c656230b5870dee7c6aed0dd3), [`828dd15`](https://github.com/ecopages/radiant/commit/828dd15882a04e81b98e152a4d5dbd78716f5393), [`76b8c27`](https://github.com/ecopages/radiant/commit/76b8c27e8e73db1b69ed1ba056c10b41232d43b1)]:
    - @ecopages/radiant@0.6.0
    - @ecopages/jsx@0.6.0
    - @ecopages/signals@0.6.0

## 0.2.5

### Patch Changes

- [#400](https://github.com/ecopages/radiant/pull/400) [`138e059`](https://github.com/ecopages/radiant/commit/138e0593b3e33026834663deb9661240deff9e44) Thanks [@andeeplus](https://github.com/andeeplus)! - Reject children on views whose element renders its own content. `RuiDateInput`, `RuiCalendar`, `RuiToaster`, `RuiToast`, `RuiToc` and `RuiMeter` accepted children and then dropped them, because the element's first render replaced them. Their props now type `children` as `never`, as do the helpers that forward to them: `RuiDateFieldInput`, `RuiDateFieldCalendar`, `RuiDateRangePickerStartInput`, `RuiDateRangePickerEndInput` and `RuiDateRangePickerCalendar`.

    This is a type-only breaking change: no export is removed or renamed, and nothing changes at runtime. Code that passed children to one of these components now fails to type-check. Those children never rendered, so remove them, or render the content next to the component, for example a hint below `RuiDateInput`.

- [#424](https://github.com/ecopages/radiant/pull/424) [`a806505`](https://github.com/ecopages/radiant/commit/a806505a57bd6f0b36b9eafbb16a61c985f487d0) Thanks [@andeeplus](https://github.com/andeeplus)! - **Breaking (types only): the `rui-meter`, `rui-toc`, `rui-toast`, `rui-toaster`, `rui-date-input` and `rui-calendar` tags reject children.** These tags are rendered by their views and never read children, so a body child is now a type error. To migrate, remove the children, or pass the content through the view's props.

    Also changed: a hydrated element's properties are written once instead of twice, the separator view rejects children like the other views, and the docs and the published typings describe named regions as properties.

- [#398](https://github.com/ecopages/radiant/pull/398) [`a28be28`](https://github.com/ecopages/radiant/commit/a28be2820c65923727be2a93eae6fcb75a06dce7) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix `RuiTooltip` rendering its trigger and tooltip surface twice in the browser. `<rui-tooltip>` no longer overrides `render()`; the view stamps the only shell, so there is one `[data-ref="trigger"]` and one `[role="tooltip"]` that the trigger's `aria-describedby` points at. A bare `<rui-tooltip content="...">` without the `RuiTooltip` view no longer renders a trigger and surface by itself: author them with the `data-ref="trigger"` and `data-ref="tooltip"` light-DOM contract and set `content`, which replaces the surface text.
- Updated dependencies [[`49fb7bc`](https://github.com/ecopages/radiant/commit/49fb7bc6047677635cb54bca72d1407bc4736024), [`cf99195`](https://github.com/ecopages/radiant/commit/cf99195398fcea80d4fe305f5478635d56fb15a7), [`6c0c391`](https://github.com/ecopages/radiant/commit/6c0c391f9304fda1156f3241c4d3fdbff68d6c50), [`a212331`](https://github.com/ecopages/radiant/commit/a2123318f90aa39d759de50047ba816bb3653532), [`eb9bbde`](https://github.com/ecopages/radiant/commit/eb9bbde483950e544fdc490c4cf0a660a9cd5a28), [`9ee89f9`](https://github.com/ecopages/radiant/commit/9ee89f964fdffc0f7ae3e9a727a02cff3a306115), [`4f73e51`](https://github.com/ecopages/radiant/commit/4f73e51003ad801448614461528930e2e2b5036d), [`7a8d32b`](https://github.com/ecopages/radiant/commit/7a8d32b97e9fb883be3b05c13814d2a45b81d91f), [`78b36b6`](https://github.com/ecopages/radiant/commit/78b36b6ec11f2213136db1d911546139fa0860b3), [`f1bbbf6`](https://github.com/ecopages/radiant/commit/f1bbbf6b8edd833e2b934779857338c5013c83d1), [`a806505`](https://github.com/ecopages/radiant/commit/a806505a57bd6f0b36b9eafbb16a61c985f487d0)]:
    - @ecopages/radiant@0.5.1
    - @ecopages/jsx@0.5.1
    - @ecopages/signals@0.5.1

## 0.2.4

### Patch Changes

- [#412](https://github.com/ecopages/radiant/pull/412) [`b2bce55`](https://github.com/ecopages/radiant/commit/b2bce5517d10fc846b8a05885f7d5bf9f0ea6a1b) Thanks [@andeeplus](https://github.com/andeeplus)! - Rewrite published `radiant-ui` declaration imports to package-relative paths so consumer TypeScript resolves component prop types.

## 0.2.3

### Patch Changes

- [#388](https://github.com/ecopages/radiant/pull/388) [`6a097db`](https://github.com/ecopages/radiant/commit/6a097db52875b557ca267146f91ea7f43324b883) Thanks [@andeeplus](https://github.com/andeeplus)! - Accept native control attributes on `RuiInput`, `RuiTextarea`, `RuiButton`, and the other native input and button helpers, so props such as `required`, `autocomplete`, `name`, and `value` type-check the same way they do on the intrinsic elements.

- [#387](https://github.com/ecopages/radiant/pull/387) [`1a08f6d`](https://github.com/ecopages/radiant/commit/1a08f6d040c27dbdaed14343facc6511fab40611) Thanks [@andeeplus](https://github.com/andeeplus)! - Emit `RuiLabel`'s `htmlFor` prop as the HTML `for` attribute so the label is associated with its control.

## 0.2.2

### Patch Changes

- [#353](https://github.com/ecopages/radiant/pull/353) [`c7b9520`](https://github.com/ecopages/radiant/commit/c7b9520b8c3e81383432f31eac3f5b08e6a66cd5) Thanks [@andeeplus](https://github.com/andeeplus)! - **@ecopages/radiant**

    `@query` and `@event` check the declared field against the value they install, under standard decorators, and the type argument of `@query` and `createQuery` is now the element type. The context decorators, `@querySlot` and `createQuerySlot` are covered in their own entries.

    **Breaking:** a single-element `@query` field must include `null`, because the query returns `null` when nothing matches. With `all: true` the field is an array. A field that leaves `null` out, or an array field without `all: true`, compiled before and no longer does:

    ```ts
    // before: compiled, and `this.input.focus()` threw when the ref was missing
    @query({ ref: 'input' }) input!: HTMLInputElement;
    @query({ ref: 'item' }) items!: HTMLLIElement[];
    // after
    @query({ ref: 'input' }) input!: HTMLInputElement | null;
    @query({ ref: 'item', all: true }) items!: HTMLLIElement[];
    ```

    `all` has to be a literal `true` or `false`, or left out, because it picks the field type. `createQuery`'s `.value` is `T[]` with `all: true` and `T | null` otherwise. With a `boolean` variable for `all` it is `Element[] | Element | null`, and `createQuery` then takes no type argument. The type argument used to be the whole result:

    ```ts
    // before
    @query<HTMLElement[]>({ selector: '.item', all: true }) items!: HTMLElement[];
    createQuery<HTMLElement[]>(this, { selector: '.item', all: true });
    // after
    @query<HTMLElement>({ selector: '.item', all: true }) items!: HTMLElement[];
    createQuery<HTMLElement>(this, { selector: '.item', all: true });
    ```

    **Breaking:** `@event` installs an `EventEmitter`, so its field has to be one, and cannot be optional:

    ```ts
    // before: compiled
    @event({ name: 'change' }) change!: string;
    @event({ name: 'select' }) select?: EventEmitter<string>;
    // after
    @event({ name: 'change' }) change!: EventEmitter<string>;
    @event({ name: 'select' }) select!: EventEmitter<string>;
    ```

    Legacy decorators never see the field type and compile as before.

    **@ecopages/radiant-ui**

    Components declare their `@query` fields with `| null` and guard the places that used them. Behaviour with complete markup is unchanged.

- [#381](https://github.com/ecopages/radiant/pull/381) [`a33c600`](https://github.com/ecopages/radiant/commit/a33c60099eb614df9880d1b0a105f13f85143609) Thanks [@andeeplus](https://github.com/andeeplus)! - Make the optional themes match the systems they reference.

    - Windows 95 gains a flat menu bar with navy menu highlights, a trackbar slider, raised arrow buttons on drop-downs and combo boxes, sunken list boxes and tree views with plus/minus boxes, pale yellow tooltips, and a dark mode whose bevels read as relief. The calendar title text is no longer navy on navy.
    - Mac OS Classic styles table and tree headers, menus, tooltips, tags, sliders and progress bars as Platinum, and unselected tabs in dark mode meet 4.5:1.
    - macOS follows Sonoma AppKit: SF Pro at 13px, hairline-outlined push buttons, accent-filled default buttons, pop-up buttons, segmented tabs above their panel, and translucent menus and popovers.
    - GitHub uses Primer's roles: blue for links, focus and selected states, green limited to the primary button, the meter and success states, and Primer's grey and danger buttons.
    - Vercel uses current Geist colors and menus, VS Code follows Light Modern and Dark Modern (26px controls at 13px, secondary buttons, editor-style tabs), Cloudflare no longer uses orange for selected items and has Kumo's 26, 36 and 40px controls, Material uses the Material 3 baseline scheme, and High Contrast keeps radios round and muted text above 7:1.
    - Popovers, toasts and table headers are styled on the elements that draw them in the themes that style them: `.rui-popover`, `.rui-toast` and `.rui-table__column`.
    - The sidebar stylesheet is layered in `@layer components`, so themes can style the active item.

- Updated dependencies [[`9627747`](https://github.com/ecopages/radiant/commit/9627747aa6d583dcb256d1e46190cfe58802f02e), [`6ccd110`](https://github.com/ecopages/radiant/commit/6ccd110e62a2b562a5d1e5e2e9f62ea29eb6c340), [`c5a80bc`](https://github.com/ecopages/radiant/commit/c5a80bc279ec0a99c067eef356b88662da2be929), [`965f3ff`](https://github.com/ecopages/radiant/commit/965f3ff94e73e437f09082bd6bcaa69457e30127), [`2d5caa5`](https://github.com/ecopages/radiant/commit/2d5caa52eded75d05b4b34e66f20b86137a8ec97), [`c7b9520`](https://github.com/ecopages/radiant/commit/c7b9520b8c3e81383432f31eac3f5b08e6a66cd5), [`54fe77a`](https://github.com/ecopages/radiant/commit/54fe77a6e688b65cd0481ff273387b5782fedcc6), [`9ffeb18`](https://github.com/ecopages/radiant/commit/9ffeb18017b38af04dbed5c56f689bf9ae5b4e04), [`ce702f5`](https://github.com/ecopages/radiant/commit/ce702f503fc6b231f1a7910b62a5b0e37d7fd258), [`e2fbfed`](https://github.com/ecopages/radiant/commit/e2fbfedd7b3e9847228ed699061e7c27da8b92d3)]:
    - @ecopages/radiant@0.5.0
    - @ecopages/jsx@0.5.0
    - @ecopages/signals@0.5.0

## 0.2.1

### Patch Changes

- [#322](https://github.com/ecopages/radiant/pull/322) [`09b2088`](https://github.com/ecopages/radiant/commit/09b208841fca88373ae77c3c9e7db4e4436af225) Thanks [@andeeplus](https://github.com/andeeplus)! - Refine the theme catalog released in 0.2.0.

    - Composite fields draw one frame in every theme, including the classic-theme field treatments, and the standalone `rui-date-input` surface follows the same rule.
    - Treegrids read as trees in every theme: no divider under each row, only the header rule. VS Code, GitHub, macOS, Mac OS Classic and Windows 95 add per-level indentation and their native disclosure affordances.
    - Cloudflare's primary orange is `#cc3a00` in light and dark mode (5:1 against white) instead of switching to the brighter orange in dark mode.
    - Polish theme catalog controls across the optional themes.

- Updated dependencies [[`c9cc095`](https://github.com/ecopages/radiant/commit/c9cc095366e09d0251684a290d049f68f4c75369), [`33f9c54`](https://github.com/ecopages/radiant/commit/33f9c549f4bb23c5c6dcd8efc98d4f070a8ce88d), [`3f137ca`](https://github.com/ecopages/radiant/commit/3f137caf6c7418c4b105c45a23422c5a44f70fcb), [`dc5b87f`](https://github.com/ecopages/radiant/commit/dc5b87f6f5d4b2275cff0eb2dd9b4904f0321107), [`375b200`](https://github.com/ecopages/radiant/commit/375b20007b1a93778e1f907838e6365881420260), [`e5b9ff6`](https://github.com/ecopages/radiant/commit/e5b9ff62ac3ed1eba201d08e8054a12142d045c2), [`0121714`](https://github.com/ecopages/radiant/commit/0121714d5e3358e65256c5231cd614bd8ab81c60), [`dad8379`](https://github.com/ecopages/radiant/commit/dad8379fae51087328da8946e6a0c53bdb55f724), [`4bf5a10`](https://github.com/ecopages/radiant/commit/4bf5a10a96e2c72ffb21714b5442516eb86baf7d), [`6ff24ce`](https://github.com/ecopages/radiant/commit/6ff24cee309429cf2332d8be6e95c9a73ea194d1), [`2f53f5b`](https://github.com/ecopages/radiant/commit/2f53f5b1c67ae9ae52092b75fb30bb84acdb0234)]:
    - @ecopages/jsx@0.4.0
    - @ecopages/radiant@0.4.0
    - @ecopages/signals@0.4.0

## 0.2.0

### Minor Changes

- [#306](https://github.com/ecopages/radiant/pull/306) [`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821) Thanks [@andeeplus](https://github.com/andeeplus)! - Radiant UI now ships one OKLCH-derived Radiant Default theme with stronger control boundaries and shared accessibility support. `@ecopages/radiant-themes` adds High Contrast, Windows 95, Mac OS Classic, macOS, and Material Design alongside GitHub, VS Code, and Vercel. Each optional theme includes its own font stacks, a compact variant, and component-specific styling where needed.

    If your app used an earlier Radiant palette or preset export, switch to the single default theme and tune `--rui-primary`, `--rui-secondary`, and `--rui-neutral`, or install `@ecopages/radiant-themes/<theme>` for a complete visual system. For compact spacing, import `@ecopages/radiant-ui/tokens/spacing/compact` after Radiant Default, or use a complete theme's `/compact` export, such as `@ecopages/radiant-themes/github/compact`. See the [theme migration guide](https://radiant.ecopages.app/docs/getting-started/theming).

- [#306](https://github.com/ecopages/radiant/pull/306) [`a3a8234`](https://github.com/ecopages/radiant/commit/a3a8234c107b5955ce3cd983ba4edcc3fae18821) Thanks [@andeeplus](https://github.com/andeeplus)! - Make decorative borders recede. Radiant Default's semantic border alpha drops from 40% to 20%, and GitHub, VS Code, Material Design, and macOS use their subtle divider colors for `--border` instead of the strong control-border color. Control borders stay solid for accessible contrast.

### Migration from 0.1.x

0.2.0 removes these exports that 0.1.0 published. They were not listed in the notes above.

| Removed export                                                                                                         | Replacement                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `@ecopages/radiant-ui/themes/glacier`, `@ecopages/radiant-ui/themes/aurora`                                            | `@ecopages/radiant-ui/themes/default`, then tune the seed variables `--rui-primary`, `--rui-secondary` and `--rui-neutral` |
| `@ecopages/radiant-ui/themes/default-compact-soft`                                                                     | `@ecopages/radiant-ui/themes/default` followed by `@ecopages/radiant-ui/tokens/spacing/compact`                            |
| `@ecopages/radiant-ui/tokens/colors/aurora`, `tokens/colors/glacier`, `tokens/colors/basalt`, `tokens/colors/palettes` | `@ecopages/radiant-ui/tokens/colors/rui-default`, or a complete theme from `@ecopages/radiant-themes`                      |

`@ecopages/radiant-ui/themes/default` kept its path but is now the Radiant Default theme; in 0.1.0 it aliased Glacier, so its colors change. The Aurora, Glacier and Basalt palettes have no direct replacement; set the seed variables to approximate them. For a compact optional theme, import its compact entry, such as `@ecopages/radiant-themes/github/compact`.

## 0.1.0

First stable of the Radiant UI catalog: view-owned light-DOM shells, form-associated controls, and CSS knobs on the host.

### Breaking Changes

- Composite `Rui*` views own chrome and authored children in the light DOM. Custom-element `<slot>` markup from earlier pre-1.0 cuts is not the public API; migrate to the documented view helpers or equivalent light-DOM structure.
- `FormAssociation` is removed. Form-associated hosts extend `FormAssociatedElement` from `@ecopages/radiant/form-associated-element`.
- Rui JSX views type the declared root host (`JsxCustomElementAttributes` or `JsxElementProps`). Direct kebab-case ARIA/data attributes take precedence over structured values. Deprecated select/combobox option aliases and mask helper aliases are gone.
- `RuiTextarea` no longer accepts `size`; height comes from `rows` and the shared control tokens.
- `@floating-ui/dom` is gone. Tooltips and menu buttons use the in-package floating helper.

### Minor Changes

- Add composable presentational building blocks: `RuiHeadline`, `RuiHeading`, `RuiAvatar`, `RuiButtonGroup`, `RuiChip`, and `RuiChipList`. `RuiFeed` is a presentational compound component (the `rui-feed` custom element is gone).

- Add calendar, date, number, popover, select, autocomplete, and tag-group components. `RuiNumberField` is the number-entry control (`minValue` / `maxValue`).

- Drop `@floating-ui/dom` and position tooltips and menu buttons with `computeFloatingCoords` / `attachFloating` (fixed placement, primary-axis flip, cross-axis clamp).

- Complete every named hue scale to steps 50–975. `--color-black` and `--color-white` live in `tokens/system.css` so every theme gets them without loading Aurora.

- Uncontrolled `rui-sidebar` applies `mobileDefaultOpen` when the viewport crosses into mobile, not only on first connect.

- Compile published CSS with Tailwind v4 PostCSS so dist ships browser-ready styles (no `@apply` / `@reference`), while theme and token values stay CSS custom properties for runtime swaps.

- [#179](https://github.com/ecopages/radiant/pull/179) [`4f51ceb`](https://github.com/ecopages/radiant/commit/4f51cebbda41329d4629a6babe32cbed8e10e106) Thanks [@andeeplus](https://github.com/andeeplus)! - Add a `square` modifier to `RuiButton` for icon-only actions, composable with control sizes such as `sm` and `lg`.

- [#230](https://github.com/ecopages/radiant/pull/230) [`c0128ad`](https://github.com/ecopages/radiant/commit/c0128ad36b5a06dbe93d16ea15a6d8197a6ea34e) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `slidesPerView` and `slidesPerGroup` so a carousel can show a window of slides.

    **@ecopages/radiant-ui**

    - `slides-per-view` (`>= 1`, fractional peek allowed) is how many slides fill the viewport. `index` is the first visible slide.
    - `slides-per-group` is how far prev/next/autoplay/swipe move. A window of more than one slide paints separate cards; a single pane keeps chrome on the viewport.
    - Card gap, radius, border, fill, and padding are `--rui-carousel-*` custom properties with theme-token defaults. Override them on `rui-carousel`.
    - Multi-slide indicators select valid windows, including the last window. Pausing autoplay restores live-region announcements.

- [#199](https://github.com/ecopages/radiant/pull/199) [`b054bd0`](https://github.com/ecopages/radiant/commit/b054bd029bc1f4312efa73933a15d3b969e31e74) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiCheckboxGroup` for coordinating multiple `RuiCheckbox` options as a single multi-value form field.

    **@ecopages/radiant-ui**

    - New `<rui-checkbox-group>` host with `RuiCheckboxGroupControl`, `options` convenience API, and `orientation` layout.
    - Comma-separated `value` protocol matches multi-select controls; integrates with `RuiField` / `RuiForm`.

- [#259](https://github.com/ecopages/radiant/pull/259) [`7cfa0e5`](https://github.com/ecopages/radiant/commit/7cfa0e5187e7b5abe910677c3c9dd32be175ef95) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `rui-date-input` / `@ecopages/radiant-ui/date-input` with per-unit locale segments, a hidden ISO form value, and spinbutton accessibility. Default markup stamps `data-rui-control` and `data-rui-control-type="date"` so standalone `RuiField` discovery works without extra attributes.

- [#259](https://github.com/ecopages/radiant/pull/259) [`8cb1f83`](https://github.com/ecopages/radiant/commit/8cb1f832e3085c0402f3766e30058e06b6f0df31) Thanks [@andeeplus](https://github.com/andeeplus)! - Date fields and range pickers now use React Aria-style locale segments instead of a single formatted text box, so tapping a unit replaces just that part and mobile keyboards stay numeric.

    **@ecopages/radiant-ui**

    - `RuiDateField` and `RuiDateRangePicker` embed `rui-date-input`; removed `dateStyle`, `masked`, and string `placeholder` props from those hosts.
    - Nested range inputs keep in-progress dates until both sides are valid; the host `value` is the committed `start/end` range only.
    - Light-DOM contract: `[data-date-field-input]` and `[data-range-start]` / `[data-range-end]` are nested `rui-date-input` hosts, not `<input type="text">`.

- [#287](https://github.com/ecopages/radiant/pull/287) [`0190865`](https://github.com/ecopages/radiant/commit/0190865052ef78782f38d245bb0f489a28d23c06) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-date-input`, `rui-number-field`, `rui-slider`, and `rui-knob` extend `FormAssociatedElement`. `FormAssociation` is removed; third-party hosts should extend the platform base. `RuiField` copies `disabled` onto a form-associated child and never names that host's inner input.

- [#163](https://github.com/ecopages/radiant/pull/163) [`0d4e4f5`](https://github.com/ecopages/radiant/commit/0d4e4f53621dbf6830fbdf23305383ad386576c4) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiForm` `onSubmit`, `action`, and `method` support, plus form-context error state. `onSubmit` receives validated values; without it, forms with an action or method submit natively after validation.

- [#207](https://github.com/ecopages/radiant/pull/207) [`4ef2a9f`](https://github.com/ecopages/radiant/commit/4ef2a9f3459bc1e83e6c5b8bf14d024f68bc65ff) Thanks [@andeeplus](https://github.com/andeeplus)! - Unify listbox-backed selection across select, combobox, and standalone listbox with shared host controllers and consistent field labeling.

    - Add `ListboxHostController` and `listbox-option` helpers for embedded listbox sync, comma-separated values, and tag-group chips.
    - Export `@ecopages/radiant-ui/icons` with `RuiIconCheck` and `RuiIconX`; use them in listbox, select, combobox, tag-group, dialog, and toast.
    - Wire `RuiField` labels to composed controls through `aria-labelledby`, including listbox surfaces in form fields.

- [#195](https://github.com/ecopages/radiant/pull/195) [`a51c205`](https://github.com/ecopages/radiant/commit/a51c2058ac4fc2eda58439e79f51fbc8bf6ca9cb) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiSeparator` for non-interactive horizontal and vertical dividers. Menu button and menubar now support nested submenus and `{ type: 'separator' }` entries in item trees; toolbar can divide control groups without adding a focus stop.

- [#271](https://github.com/ecopages/radiant/pull/271) [`0b05f53`](https://github.com/ecopages/radiant/commit/0b05f53c45747f6792e6a21218ca34bfcc7fc454) Thanks [@andeeplus](https://github.com/andeeplus)! - Render meter fill consistently across browsers and expose CSS properties for its track color, fill color, radius, height, and width.

- [#240](https://github.com/ecopages/radiant/pull/240) [`b8abbac`](https://github.com/ecopages/radiant/commit/b8abbac9c162317233eb8b172a559fc80faf7b21) Thanks [@andeeplus](https://github.com/andeeplus)! - Open navigation-menu flyouts as popovers under each trigger, keep the trigger bar unboxed by default, and add `openOnHover` with `hoverDelay` / `closeDelay`.

- [#179](https://github.com/ecopages/radiant/pull/179) [`0abab03`](https://github.com/ecopages/radiant/commit/0abab036d3e97af72266508d2cf026ae8b236611) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiSpinner`, `RuiBadge`, and `RuiInputGroup` for loading indicators, status labels, and input addons.

    **@ecopages/radiant-ui**

    - `RuiSpinner` — inline loading indicator with `sm` / `md` / `lg` sizes.
    - `RuiBadge` — compact status label with `filled`, `outline`, `destructive`, `ghost`, and `muted` variants.
    - `RuiInputGroup` — bordered row for `RuiInput` with leading/trailing addons (`RuiInputGroupAddon`, `RuiInputGroupText`).

- [#226](https://github.com/ecopages/radiant/pull/226) [`dd21362`](https://github.com/ecopages/radiant/commit/dd213624055eb26712df1715a10735d5c88cbbfe) Thanks [@andeeplus](https://github.com/andeeplus)! - Paint 1:1 field-to-DOM copies on catalog hosts with `@bindTo` instead of `@onUpdated` glue.

    **@ecopages/radiant-ui**

    - Straight attribute, boolean, property, and text sync (hidden, aria-expanded, aria-label, input `checked` / `disabled`, and similar) now uses `@bindTo`.
    - `@onUpdated` remains for procedures: focus, describedby joins, pointer math, and any branched write.

- [#179](https://github.com/ecopages/radiant/pull/179) [`5d6adfa`](https://github.com/ecopages/radiant/commit/5d6adfa8dff3eaf414c91ba84ca90b02f8cb6fde) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiHoverCard` for rich hover previews with composable trigger and content.

- [#173](https://github.com/ecopages/radiant/pull/173) [`c5f5805`](https://github.com/ecopages/radiant/commit/c5f5805a2151de186d2ff6506660eae8e6bde027) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `RuiKnob`, a rotary numeric control with a 300° value arc, keyboard stepping, and optional value readout.

- [#173](https://github.com/ecopages/radiant/pull/173) [`c5f5805`](https://github.com/ecopages/radiant/commit/c5f5805a2151de186d2ff6506660eae8e6bde027) Thanks [@andeeplus](https://github.com/andeeplus)! - Move composite JSX APIs to view-owned light-DOM shells so parent reconciliation no longer fights custom-element slot projection.

    **@ecopages/radiant-ui**

    - Composite `Rui*` views now own chrome and author children in the light DOM; coordinating custom elements query `data-ref` / `data-*` targets and toggle volatile attrs imperatively instead of re-rendering through CE `<slot>`.

        This is a breaking pre-1.0 change for consumers who authored the previous slot-based markup directly: migrate to the documented `Rui*` view helpers or equivalent light-DOM structure.

    - Migrated composites include table, dialog, form, field, select, listbox, checkbox, combobox, autocomplete, menu-button, tooltip, hover-card, switch, breadcrumb, popover, toolbar, grid, tree, treegrid, tag-group, menubar, disclosure (and group), window-splitter, number-field, navigation-menu, carousel, and sidebar (with trigger).
    - Popup visibility and placeholder state use `toggleAttribute` so parent re-renders do not fight `moveRangeBefore`.
    - Table sync narrows imperative `tabIndex` updates to structure changes and keyboard focus, avoiding churn during `aria-busy` refreshes.

- [#179](https://github.com/ecopages/radiant/pull/179) [`496bf19`](https://github.com/ecopages/radiant/commit/496bf194d90ed760120b9183f3b99b67291319c5) Thanks [@andeeplus](https://github.com/andeeplus)! - Add composable Table and Pagination primitives with keyboard navigation, row selection, sorting, accessible page navigation, and responsive table layouts.

- [#278](https://github.com/ecopages/radiant/pull/278) [`371b93c`](https://github.com/ecopages/radiant/commit/371b93cbf39b4a71d0e034d8023e425c03941fcf) Thanks [@andeeplus](https://github.com/andeeplus)! - Named `rui-date-input`, `rui-number-field`, `rui-slider`, and `rui-knob` are form-associated: `name` on the host submits through native `FormData` like `<input>`. Form reset restores the value the control was given. `RuiField` copies `name` onto that host and remains the `RuiForm` connector. Hidden form inputs on those hosts are gone.

    Registered custom controls can declare whether the host, a native input, or neither submits. Fieldset disability no longer changes an authored `disabled` attribute, and clearing a field name removes it from native submission. Empty named dates submit an empty string.

- [#230](https://github.com/ecopages/radiant/pull/230) [`14c3710`](https://github.com/ecopages/radiant/commit/14c3710b6a1328407146e29efc3e36f8e5f04300) Thanks [@andeeplus](https://github.com/andeeplus)! - Expose host-level `--rui-*` CSS knobs with catalog defaults so instances can be restyled in CSS without a JS theme object.

    **@ecopages/radiant-ui**

    - Public knobs are declared on the host (or the portaled surface). Do not set them on an inner grain — that blocks inheritance.
    - Switch, dialog, tooltip, tabs, knob, and avatar declare defaults on the host or root class. Popover and hover-card declare them on the portaled panel class.
    - Toaster stack variables are prefixed (`--rui-toaster-width`, `--rui-toast-y`, …). `gap` and `offset` attributes still win over CSS.

- [#270](https://github.com/ecopages/radiant/pull/270) [`9c0763e`](https://github.com/ecopages/radiant/commit/9c0763ec3789e47d07f3e358f1223798552538c3) Thanks [@andeeplus](https://github.com/andeeplus)! - Add `trigger-kind` (`focus` | `manual`) on `<rui-select>` to opt into opening the listbox when the trigger receives focus, aligned with combobox `triggerKind`.

- [#179](https://github.com/ecopages/radiant/pull/179) [`feab2d2`](https://github.com/ecopages/radiant/commit/feab2d23e06f1ebe7de87b05fe29d59407d83e9f) Thanks [@andeeplus](https://github.com/andeeplus)! - Range sliders now submit `[min, max]` through forms (`name` plus `name-max`), share the numeric keyboard model with knobs, and keep vertical fill positioning in CSS.

### Patch Changes

- [#179](https://github.com/ecopages/radiant/pull/179) [`4f51ceb`](https://github.com/ecopages/radiant/commit/4f51cebbda41329d4629a6babe32cbed8e10e106) Thanks [@andeeplus](https://github.com/andeeplus)! - Give `RuiButton` slightly more inline padding than field chrome so short labels sit more comfortably at each control size.

- [#215](https://github.com/ecopages/radiant/pull/215) [`25a547b`](https://github.com/ecopages/radiant/commit/25a547b75e19f07a54d5dd6d41c82c92e8ae7774) Thanks [@andeeplus](https://github.com/andeeplus)! - Scale button and input control heights with the spacing pack so compact and wide density change both axes, not only inline padding.

- [#278](https://github.com/ecopages/radiant/pull/278) [`83565f8`](https://github.com/ecopages/radiant/commit/83565f8968c2447db4eb1604f2404796b2fe0cda) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep a partly typed `rui-date-input` date when props other than `value` or `locale` change. Before this fix, setting `label`, `min`, `max`, `disabled`, `read-only`, or `name` mid-entry threw away the typed digits. Add the `--on-focus-ring` color token (Tailwind `on-focus-ring`), paired with `--focus-ring` and defaulting to `--on-primary`, for text on a focus-ring fill.

- [#271](https://github.com/ecopages/radiant/pull/271) [`2062c0a`](https://github.com/ecopages/radiant/commit/2062c0a995f8b1bdc7741a7862421ac73fdcc4a1) Thanks [@andeeplus](https://github.com/andeeplus)! - Improve focused date input segment contrast across browser text rendering.

- [#287](https://github.com/ecopages/radiant/pull/287) [`5aed321`](https://github.com/ecopages/radiant/commit/5aed3210c1b3211ef44f2e46c3b4be14a2802192) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-date-input` commits the draft once per keystroke, focus move, or blur. Blurring no longer runs the leave and blur passes back to back, and completing a unit no longer rebuilds the segments twice. Focus reaches the next unit by the time `updateComplete` resolves, and a segment rebuild no longer pulls focus back after it has left the control.

- [#277](https://github.com/ecopages/radiant/pull/277) [`9108c56`](https://github.com/ecopages/radiant/commit/9108c568af8739bb2f672214f3a73c2341fa436a) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep date-input segment typing in a local draft until the unit completes, and stop delayed selection from stealing focus between segments.

- [#251](https://github.com/ecopages/radiant/pull/251) [`a3abae1`](https://github.com/ecopages/radiant/commit/a3abae15ab6144a9e4fc8e2d3d65b5fe938a92d4) Thanks [@andeeplus](https://github.com/andeeplus)! - Support customizable indicator position on disclosure triggers and default to chevron-down icon.

    **@ecopages/radiant-ui**

    - Add `icon` and `iconPosition` (`'start' | 'end'`) props to `RuiDisclosure` when using `trigger`.
    - Update `RuiDisclosureIcon` default chevron variant to render `RuiIconChevronDown`.
    - Export `RuiDisclosureIconProps`, `RuiDisclosurePanelProps`, `RuiDisclosureTriggerProps`, and `RuiDisclosureViewProps` from `@ecopages/radiant-ui/disclosure`.

- [#294](https://github.com/ecopages/radiant/pull/294) [`6213258`](https://github.com/ecopages/radiant/commit/621325874450fc8892b78f91ec381c94d19e0c01) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep date input and knob reset values when their form field name is assigned after the control connects.

- [#259](https://github.com/ecopages/radiant/pull/259) [`167b43c`](https://github.com/ecopages/radiant/commit/167b43cfe131cbaaa0d6a88af90cf7ee6c4fe212) Thanks [@andeeplus](https://github.com/andeeplus)! - Field ARIA wiring reads `data-rui-aria-target` / `data-rui-aria-targets` from the control host instead of a hardcoded date-field selector map. Floating surfaces keep a viewport-padded cross-axis and restore `matchAnchorWidth` styles when that option is turned off.

- [#254](https://github.com/ecopages/radiant/pull/254) [`4c2d47f`](https://github.com/ecopages/radiant/commit/4c2d47faf1a86e5a472020d31cd9a924b91a567e) Thanks [@andeeplus](https://github.com/andeeplus)! - Publish the live `FormStore` on `formContext.store` so scoped consumers can read and mutate values without reaching into the host.

    Hydration payloads still contain presentation only (`ready`, `revision`, `fields`, `errors`).

- [#212](https://github.com/ecopages/radiant/pull/212) [`ebc9a85`](https://github.com/ecopages/radiant/commit/ebc9a857c91c67a385b38f81154e3e7005c31918) Thanks [@andeeplus](https://github.com/andeeplus)! - Open hover-card on focus only when focus enters from outside the trigger/surface tree, and seed `hidden` on the preview surface before the host syncs.

- [#278](https://github.com/ecopages/radiant/pull/278) [`7562d9e`](https://github.com/ecopages/radiant/commit/7562d9e7957fbd08311a5fbc2382aeb973c9d243) Thanks [@andeeplus](https://github.com/andeeplus)! - `<rui-combobox trigger-kind="focus">` no longer ignores the next focus after it refocuses its own input. Select and combobox now share one focus-open rule: only focus arriving from outside the host opens the listbox.

- [#204](https://github.com/ecopages/radiant/pull/204) [`97b8b3b`](https://github.com/ecopages/radiant/commit/97b8b3bbcd750b59d25cd0f058381795cfb0dea4) Thanks [@andeeplus](https://github.com/andeeplus)! - Give menubar and menu-button items a visible hover fill via `--rui-menu-item-hover` (defaults to `--surface-container-low`).

- [#278](https://github.com/ecopages/radiant/pull/278) [`b0e40ef`](https://github.com/ecopages/radiant/commit/b0e40ef41333997cdb940ef84b5c643b2fde310d) Thanks [@andeeplus](https://github.com/andeeplus)! - Clamp the meter percent readout to `0%`–`100%` so out-of-range values match the native `<meter>` and the visual fill.

- [#234](https://github.com/ecopages/radiant/pull/234) [`fdaa242`](https://github.com/ecopages/radiant/commit/fdaa24217cebdef0d20b9600d717cae99838e9ed) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep comma-separated HTML `value` attributes on multi-select hosts, and expose the live JS property and `rui-change` detail as arrays.

    HTML `value="ca,tx"` is unchanged. JSX may still pass a string. If you read `element.value` or `event.detail.value` as a string, update:

    - `select.value === 'cat'` → `select.value[0] === 'cat'` or `select.value.includes('cat')`
    - `event.detail.value.split(',')` → `event.detail.value` is already `string[]`
    - Slider `value` is `number[]` (`[50]` or `[25, 75]`). Drop `values` / `rangeMin` / `rangeMax` view props; pass `value={[25, 75]}`.
    - Form `defaultValues` / `onSubmit` for those fields: prefer arrays (`{ language: ['ts'] }`, `{ volume: [50] }`). Strings and numbers still write because the host coerces them.

- [#244](https://github.com/ecopages/radiant/pull/244) [`5ddcf3e`](https://github.com/ecopages/radiant/commit/5ddcf3e4be3ea075c145d0ed2fdf73ca8faad0e1) Thanks [@andeeplus](https://github.com/andeeplus)! - Fix number-field commit on blur and give tag chips an accessible name.

    **@ecopages/radiant-ui**

    - `rui-number-field`: typed input now commits on blur. The focus/blur listeners were registered through delegation, which cannot observe non-bubbling events, so the committed `value` stayed empty after typing; they now use `focusin` / `focusout`.
    - `rui-date-range-picker`: same fix for the start/end input focus and blur handlers.
    - `rui-tag-group`: managed and authored tag chips now set `aria-label` from the item label. `listitem` has an author-only accessible name, so chips were unnamed for assistive tech and unreachable via `getByRole('listitem', { name })`.

- [#278](https://github.com/ecopages/radiant/pull/278) [`cbaf8b1`](https://github.com/ecopages/radiant/commit/cbaf8b159d63612ba72f75a431f485740f85f182) Thanks [@andeeplus](https://github.com/andeeplus)! - Apply the full narrow pagination chrome (icon-only previous / next, hidden page numbers) both below `40rem` and with `.rui-pagination--compact`, and add `previousText`, `previousLabel`, `nextText`, `nextLabel`, `pageLabel`, and `statusLabel` view props to localize the default copy.

- [#271](https://github.com/ecopages/radiant/pull/271) [`32bf820`](https://github.com/ecopages/radiant/commit/32bf8204640645170c50225d17fbcc1999f0d0f9) Thanks [@andeeplus](https://github.com/andeeplus)! - Announce the compact pagination position as “Page n of m” when the current page changes.

- [#217](https://github.com/ecopages/radiant/pull/217) [`a960b90`](https://github.com/ecopages/radiant/commit/a960b90220221bf34b792cdd57abb0941f0ee9de) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep an authored `value` through custom-element first-connect, and apply field defaults to composed select and combobox.

    **@ecopages/radiant**

    - A property assigned before upgrade, or an attribute set before first connect, is no longer replaced by an empty reflected `defaultValue`.

    **@ecopages/radiant-ui**

    - `RuiField` writes defaults to the composed select or combobox host. An embedded listbox is the parent's option surface, not a separate field control.

- [#259](https://github.com/ecopages/radiant/pull/259) [`8cb1f83`](https://github.com/ecopages/radiant/commit/8cb1f832e3085c0402f3766e30058e06b6f0df31) Thanks [@andeeplus](https://github.com/andeeplus)! - Preserve nested custom-element registration in component bundles and initialize calendar grids during SSR so date controls include their generated markup before client JavaScript runs.

- [#244](https://github.com/ecopages/radiant/pull/244) [`f6ba022`](https://github.com/ecopages/radiant/commit/f6ba022b3adbcc66c9abc25c37a34e51f4a562b9) Thanks [@andeeplus](https://github.com/andeeplus)! - Bind more catalog fields to light DOM declaratively.

    **@ecopages/radiant-ui**

    - More fields bind to light DOM declaratively via `@bindTo` (slider, knob, sidebar, sidebar-trigger, toast, toaster, date-field, date-range-picker, combobox, select, carousel). Note: `rui-toast` `dismissible` and `variant` changes now also re-sync their `data-*` attributes at update time, which previously required a remount.

- [#212](https://github.com/ecopages/radiant/pull/212) [`0b8452c`](https://github.com/ecopages/radiant/commit/0b8452c5f77aee2e7f8f8fe96d3b6112403e888e) Thanks [@andeeplus](https://github.com/andeeplus)! - Behavior hosts query `[data-ref]` instead of BEM class names.

    **@ecopages/radiant-ui**

    - Headless custom markup must stamp the published `data-ref` targets (carousel track, tooltip and hover-card trigger, form, field column, sidebar menu buttons, toaster list and toast surface). Class names remain presentation-only.

- [#173](https://github.com/ecopages/radiant/pull/173) [`c5f5805`](https://github.com/ecopages/radiant/commit/c5f5805a2151de186d2ff6506660eae8e6bde027) Thanks [@andeeplus](https://github.com/andeeplus)! - When a menu button popup includes `[data-autocomplete-input]`, opening the menu focuses that field so items can be filtered immediately.

- [#179](https://github.com/ecopages/radiant/pull/179) [`0bd6e21`](https://github.com/ecopages/radiant/commit/0bd6e21b7c28b8954ccae05f5348fb8a14b3a650) Thanks [@andeeplus](https://github.com/andeeplus)! - Make Pagination compact below 40rem: icon-only previous/next and a non-interactive `{page} / {count}` status. Numbered page controls stay on wider viewports.

- [#230](https://github.com/ecopages/radiant/pull/230) [`a1083c1`](https://github.com/ecopages/radiant/commit/a1083c1ae7ce3d7c79b7697ac08c68eb717e4e17) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep components working on HTTP origins without `crypto.randomUUID()`, and normalize off-step slider and knob values without decimal reflection loops.

- [#173](https://github.com/ecopages/radiant/pull/173) [`c5f5805`](https://github.com/ecopages/radiant/commit/c5f5805a2151de186d2ff6506660eae8e6bde027) Thanks [@andeeplus](https://github.com/andeeplus)! - Pointer drags on `RuiSlider` move focus to the active thumb so keyboard follow-up and assistive tech stay on the value being adjusted.

- [#179](https://github.com/ecopages/radiant/pull/179) [`4f51ceb`](https://github.com/ecopages/radiant/commit/4f51cebbda41329d4629a6babe32cbed8e10e106) Thanks [@andeeplus](https://github.com/andeeplus)! - Make the `xl` headline preset larger than `lg`.

- [#222](https://github.com/ecopages/radiant/pull/222) [`4a38cd3`](https://github.com/ecopages/radiant/commit/4a38cd323fcded9348ff92569f6c43a10a971613) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop multi-select chip remove buttons from nesting inside a native trigger button, which aborted HTML parsing on the select docs page.

- [#294](https://github.com/ecopages/radiant/pull/294) [`6213258`](https://github.com/ecopages/radiant/commit/621325874450fc8892b78f91ec381c94d19e0c01) Thanks [@andeeplus](https://github.com/andeeplus)! - Keep sidebar triggers scoped to the sidebar named by `controls`, and clear stale `aria-controls` when `controls` is cleared.

- [#278](https://github.com/ecopages/radiant/pull/278) [`38a55a2`](https://github.com/ecopages/radiant/commit/38a55a2535ed63d9f3826827b62c5624082f8aa9) Thanks [@andeeplus](https://github.com/andeeplus)! - Hide the inactive sidebar trigger again before hydration, and read trigger placement only from the `placement` attribute (the `rui-sidebar-trigger-placement--*` class and `data-placement` are no longer read, and the class is no longer emitted).

- [#271](https://github.com/ecopages/radiant/pull/271) [`d7ef14a`](https://github.com/ecopages/radiant/commit/d7ef14a89d89c31742dc8347442e25d5b08a21d5) Thanks [@andeeplus](https://github.com/andeeplus)! - `rui-sidebar-trigger` follows the sidebar's mobile mode once it attaches, including a breakpoint below 768px. Before hydration, trigger visibility uses the 768px viewport and only the sidebar that owns the trigger.

- [#221](https://github.com/ecopages/radiant/pull/221) [`29cb6df`](https://github.com/ecopages/radiant/commit/29cb6dfd9bd5610cad2a8c6ad4873ed4dabd54da) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop slider and knob from rewriting reflected `value` when clamp only differs by IEEE rounding, which stacked overflow on the docs page.

- [#193](https://github.com/ecopages/radiant/pull/193) [`f4124c7`](https://github.com/ecopages/radiant/commit/f4124c7932315474adf1428f9ccc85362bb2c3e3) Thanks [@andeeplus](https://github.com/andeeplus)! - Slider and knob format readouts with `valuePrecision` (defaulting to the decimal places in `step`) without rounding the stored value.

- [#221](https://github.com/ecopages/radiant/pull/221) [`29cb6df`](https://github.com/ecopages/radiant/commit/29cb6dfd9bd5610cad2a8c6ad4873ed4dabd54da) Thanks [@andeeplus](https://github.com/andeeplus)! - Slider and knob unfilled tracks use `--rui-track-fill` (a mix of `--on-background`) so they stay visible on matching surfaces. `RuiSlider` and `RuiKnob` seed readout text and range geometry during SSR.

- [#259](https://github.com/ecopages/radiant/pull/259) [`1b7aaa5`](https://github.com/ecopages/radiant/commit/1b7aaa5035bb15b35a53a16edd84442b2a98dfba) Thanks [@andeeplus](https://github.com/andeeplus)! - Server-render `rui-sidebar-trigger` from the view that creates it so docs layouts include the toggle button, ARIA, and glyph before client JavaScript runs. The trigger host owns button presentation during SSR preparation and uses a stable accessible name (`triggerLabel`, defaulting to `Toggle sidebar`) across all placements.

- [#240](https://github.com/ecopages/radiant/pull/240) [`ffb342e`](https://github.com/ecopages/radiant/commit/ffb342e887b442631abcd608d07433cf5abf5051) Thanks [@andeeplus](https://github.com/andeeplus)! - Stop table row selection from double-toggling when a row checkbox is clicked, so checking a row selects it and clicking again unselects it.

- [#226](https://github.com/ecopages/radiant/pull/226) [`dd21362`](https://github.com/ecopages/radiant/commit/dd213624055eb26712df1715a10735d5c88cbbfe) Thanks [@andeeplus](https://github.com/andeeplus)! - Generated descendant ids (`aria-controls`, labelledby, option ids) are minted per instance and no longer reuse an authored host `id`.

- Updated dependencies:
    - `@ecopages/radiant@0.3.0`
    - `@ecopages/jsx@0.3.0`
    - `@ecopages/signals@0.3.0`
