# Component authoring

Architecture for `src/components/ui`. Agent rules: [`AGENTS.md`](../../../AGENTS.md). Tokens and CSS: [`DESIGN.md`](../../../DESIGN.md). Tiers and file layout: [`Introduction.mdx`](./Introduction.mdx).

Platform vocabulary (Radiant, JSX, SSR) lives in root [`CONTEXT.md`](../../../../../CONTEXT.md). Use the catalog terms below for this package; do not load CONTEXT.md for catalog-only edits.

## Catalog terms

**Authored Children** — consumer-provided child nodes at the host boundary. They stay in parent JSX.

**View-owned Shell** — JSX helpers (or named view props) place chrome and Authored Children. The custom element coordinates behavior and queries the existing tree. It does not own a `render()` slot tree for that chrome.

**Derived Tree** — inner DOM generated from custom-element state, not from parent JSX ranges (toaster list, TOC links, calendar day grid). This is the case that still uses host `render()`.

**Composition Helper** — a JSX export or named view prop that places a named region of a View-owned Shell (`RuiDialogTitle`, `RuiNumberFieldInput`, `primary`, `trigger`). Not an HTML slot.

**Binding** — `this.$` / `this.bindings` / `this.bind(...)`. Patches JSX ranges created by the host's own `render()` or `hydrate()` pass. Does not reach parent-authored light DOM.

**bindTo** — `@bindTo`. Copies a reactive field onto the host or a `data-ref` / selector descendant without a `render()` tree. Use this for shell paint (`hidden`, `aria-expanded`, text). Not an event API and not a slot.

## Composition

Non-atomic components separate behavior from markup: the custom element owns state, accessibility, and coordination; JSX helpers expose the structural parts.

Keep a convenient prop-based default composition on the primary view, but accept children for the equivalent explicit composition. Do not force consumers to subclass a custom element just to arrange its UI.

For keyboard movement within an already-rendered composite surface, update focus and roving attributes imperatively. Re-render only when visible structure or semantic state changes. Nested `role="menu"` trees (menu-button, menubar) share `MenuTreeController`: the ARIA relationship is an immediate menuitem/menu sibling pair in light DOM, and the controller owns submenu timers, keyboard, and unportaled `PopoverController` instances. Menus are never portaled: the nested `role="menu"` relationship lives in light DOM. Listbox-backed popovers (select, combobox) share the internal `ListboxPopoverController` (`shared/`) for active-descendant navigation and `ListboxHost` for the embedded listbox, the `string[]` value property (comma-separated on the attribute), option `aria-selected`, and optional tag-group chips. Calendar-backed date pickers share the internal `CalendarPopoverController` (`shared/`) for opening and closing the popover (with focus restored to the toggle on Escape or day selection), positioning, the mobile layout listener, focus-out dismissal, and day focus.

`RuiField` discovers one control: the outermost `[data-rui-control]` or known host tag. Nested hosts are not field controls. The popup listbox and the chips of `rui-select` and `rui-combobox` are plain markup, never hosts (`RuiListbox embedded`, `RuiEmbeddedTagGroup`, which the `select` and `combobox` entries export), so none is form-associated. For `RuiField` wiring, stamp `data-rui-control` (or use a known host tag), stamp `data-rui-aria-target` or `data-rui-aria-targets` when the ARIA node is not the control host itself, and dispatch `input` (and `change` on commit) on the host after updating `value`.

Form-associated hosts submit using their own `name`. Date Input, Slider and Knob submit their values directly. Select, Combobox, standalone Listbox and standalone Tag Group submit one entry per selected value after upgrade. Those four hosts also use the native lifecycle for fieldset disability, required selection, reset and state restoration. A Date Field or Date Range Picker submits through its nested Date Inputs. Number Field submits through its native number input, which owns the value. Radio and checkbox groups name, select and disable their members in server markup and in the browser.

`RuiField` discovers its contained control during server preparation to wire labels and descriptions. The form reads the control's name from the registration. The field paints once per form context publish. It reports one focus when focus comes into its control from outside it and one blur when focus leaves it, through a `FocusWithinController`, so moving between the control's own elements, or into the portaled popup of a select, combobox or date picker the field owns (and back), is one visit. The blur of the field focus left is reported before the focus of the next, and the form reports it only while the store's `getFocusedPath()` still names the key it resolved for the field: a reset or a row removal ended that visit. A field that leaves the document mid-visit reports the blur too. Focus the form moves itself (`focusField`, through `moveFocus` in `lib/form/program-focus.ts`) is reported with the source `program`; a field that holds focus when it registers opens its visit then. The control supplies its accessible-name fallback when there is no visible field label.

A catalog control that `RuiField` reads registers its own value adapter: call `registerCatalogControl` above the element class in its `*.script.tsx` and add its tag to the list in `lib/form/control-protocol.ts` ([form logic](../../lib/form/README.md)). Register third-party hosts with `registerFieldControl` before their field connects. The adapter provides value access and can supply validity or disability readers. It normalizes validity into a `NativeValidity` fact or `null`, which both drivers use. Until the control's element is defined no reader is asked and nothing is reported for it, except for a catalog control read through its native inputs. The built-in store skips disabled registrations during validation and omits their values from submission. The injected driver forwards values and validity to the supplied store. A form-associated host extends `FormAssociatedElement` from `@ecopages/radiant/form-associated-element`, overrides `formState()` when its submission value is `null` while unnamed so a later name keeps its reset value, and calls `setValidity` before dispatching `input` and `change` so change-time validation sees the new state.

Without a `submitHandler`, `RuiForm` ends a submission in `rui-submit` or `rui-invalid` unless it was abandoned: the store resolved `overtaken` from `validate()` (`{ outcome: 'passed' | 'invalid' | 'overtaken' }`), the store was replaced, or the form is not connected when validation settles, and an abandoned submission emits nothing and does not call `onSubmit`. A form moved within the document in one task keeps its submission. A throwing validator emits `rui-invalid` with `detail.error`, `FormStore.isSubmitting` stays true until an awaited `onSubmit` settles and is always cleared, and an `onSubmit` rejection goes to `reportError`. The injected driver applies the same outcomes. The form runs one submission at a time per store on this path: a submit while one is pending is ignored. A `submitHandler` is called for every submit and owns its own busy state.

Object-valued props on form elements (`rules`, `defaultValue`, `defaultValues`, `resolver`, `formatError`) are property-only (`attribute: false`). The field writes the form on `input` and `change` from the control, and the form drops a write whose value equals the store's, so one toggle that fires both is one write. A control host dispatches the events on itself after updating `value`, and a wrapper or group (`rui-checkbox`, `rui-switch`, `rui-radio-group`, `rui-checkbox-group`, `rui-number-field`) dispatches nothing: its member native inputs' events bubble through it, and it syncs its state in a capture listener on itself, except `rui-number-field`, which keeps no copy of the value and reads its input. It also clamps a committed typed number to `min-value`..`max-value` in a capture listener on the host for the input's `change`, so the input's own listeners and the host's and its descendants' read the clamped number (a capture listener on an ancestor runs first), and its steppers send `input` per step and `change` once when the press ends. `stepper-layout="sides"` (default `end`) puts the decrement before the input and the increment after it, by CSS `order` over the same markup. A consumer acts only when `event.target` is the control host, or a member native input of a wrapper or group: light DOM cannot hide an inner part's event (a date segment, a combobox query input, a nested tag group) from a capture listener, so this rule, not propagation, is authoritative. A host whose inner parts stand for its value (date segments, a nested date input or tag group) stops their `input` and `change` at the host with one bubble listener, so a part that is re-rendered later is covered; query inputs (the combobox text box, the select search) are not stopped.

A `RuiField` registers with its form once, and the form owns the key: the registration's `getName` reads the control's name, and the form resolves the key from it on `change()`, `blur()`, `updateOptions()` and `refresh()`, on every store change, at submission and in `focusField`. A changed name moves the registration with its state in one notification, so two keyed rows can swap names without losing either, and a name the control lost releases the registration. The field watches only its control's `name` attribute (a `MutationObserver` with `attributeFilter: ['name']`, no `subtree`, no `childList`) and calls the handle's `refresh()` as the attribute changes, which re-reads `getName()` and moves the registration, so a rename takes effect at once and not at the next event; a host whose `name` is a property must reflect it to the attribute, as every Radiant host does. The field writes no key and changes no registration while it paints. With an injected store a rename never writes a value: the control is rebound and seeded from the store at the new path. A registration seeds its control from the store unless the visitor edited it first: `getEdited` reports a control the form never wrote and whose native state differs from its markup, or a form-associated host the browser restored, and the form then publishes the control's value as a user change instead.

`RuiForm` can drive a store it did not create: `form.connect(store, { formatError, submitHandler, resetHandler })` takes a `FormStateStore` (`src/lib/form/form-state-store.ts`, which `FormStore` satisfies) and returns a disposer that restores the form's own store. The form then bridges controls only: it keeps registration, the control value bridge, native validity reading, ARIA, presentation, submit and hydration, and the store owns values, validation timing, touched and dirty, defaults and which errors and warnings show.

- The contract is `getValue`, `setValue(path, value)`, `focus(path, { source })`, `blur(path)`, `getFocusedPath()`, `reportNative(facts)`, `getSnapshot`, `subscribe`, `reset` and `validate()`. The form pushes each control's native fact with `reportNative` whenever its value or presence changes, from either side (see `form-state-store.ts` for when).
- `rui-form.sync()` writes the controls the user changed and reports every control's fact; submit calls it first, before `submitHandler({ submitNatively })` or the form's own `validate()`.
- `rui-form.focusField(paths)` focuses the first registered field among `paths` in document order, found from the field registrations (`FieldRegistration.element`), so a `RuiField` subclass under another tag counts. It is not named `focus`, so the element keeps `HTMLElement.focus`.
- A field registers with `actions.register(registration)`, a `FormFieldRegistration` with `getName`, which returns a `FormFieldHandle`: `{ name, change(), focus(source), blur(), updateOptions(options), refresh(), unregister() }`. `name` is the key the form holds, `''` once released. `refresh()` writes the form's value into the control again and reports its fact, for a control that appeared after the registration. The driver-level `FieldRegistrationHandle` keeps `rename(name)`, which only the form calls.
- Only controls marked `data-rui-control` and Radiant's own controls are bridged. `action` and `method` on `rui-form` are copied onto the inner `<form>` when they change, so `submitNatively()` follows a later change.
- `mode`, `revalidate-mode`, field `defaultValue`, `defaultValues`, `resolver` and field `rules` are ignored with an injected store, and the `formatError` property applies to the form's own store only. `form.script.tsx` adapts the store through `InjectedFormDriver` and the form's own `FormStore` through `OwnFormDriver` (`src/lib/form`).

Behaviour, the bridge table and the handler contexts are documented in `apps/radiant-ui/src/content/components/forms/form.mdx`.

A registered host that declares `data-rui-aria-target(s)` binds the field's ARIA state itself: `RuiField` publishes `labelId`, `describedBy`, `invalid` and `required` on `fieldContext` and writes no `id`, `data-rui-field-managed` or `aria-*` for it. The host holds the context in a `@contextSelector` + `@state` field. A `render()` host spreads `fieldAria(field)` on its target (`fieldAria(field, role)` and `fieldAriaBindings(selector, role)` omit `aria-invalid` and `aria-required` for a `group` or `list` role, which never carries them, as with `RuiField`; mark the controls such a target holds from `field.invalid` and `field.required` instead, as `rui-date-input` does on its segments); a host with authored DOM decorates that field with `@bindTo(fieldAriaBindings(selector))` (including the `id` the label's `htmlFor` targets and the `data-rui-field-managed` marker that keeps a wrapped catalog control from relabelling the target (see Field); copied on connect and on field change, so a target inserted later needs `render()`). A host that sets its target declaration only when it connects is switched over on the field's next sync, which removes the `id` (when the field assigned it), `data-rui-field-managed` and `aria-*` the field wrote on the host earlier; no declaration helper is needed in the view. Catalog hosts and native inputs keep the field's direct writes.

`RuiFieldWarning` (`[data-rui-field-warning]`, `role="status"`) shows a warning an injected form store reports; the field fills and hides it, and it never touches `aria-invalid`, `aria-describedby` or submit.

`RuiFieldError` has a controlled mode for an error that belongs to a group rather than a control: with `error` it renders that content (falling back to `children`), is visible while non-empty, works outside `RuiField` and on the server, and stamps `data-rui-field-error-controlled`. `findFieldErrorElements` skips controlled regions, so the field never overwrites or hides them; it only gives a controlled region an `id` when missing and lists it in the control's `aria-describedby` (an empty hidden region adds nothing to the description).

## Controllers

A **controller** is a reusable class in [`src/controllers`](../../controllers) that a component composes instead of reimplementing the behavior. It is not core's `RadiantController` (`@ecopages/radiant`), which is a reactive host with its own lifecycle; a catalog controller is a plain class and needs no custom element.

Every controller and pure helper is catalogued, with its import path (`@ecopages/radiant-ui/controllers` and `@ecopages/radiant-ui/helpers`), in [`src/controllers/README.md`](../../controllers/README.md); read it before writing bespoke logic. This section is the contract and how catalog components use each controller.

The contract is `Controller` in `src/controllers/controller.ts`:

- The constructor is inert: no DOM and no `window`, so building one on the server is safe.
- `attach()` starts work; `destroy()` ends all of it. Both are idempotent, and a destroyed controller can be attached again. Attaching again while attached re-resolves the target getters (`getTarget`, `getTargets`, `getContainer`, `getNode`) and moves the listeners or observer there when the element changed; nothing changes when it did not.
- It takes elements or getters in and does no component-specific work. The component adds its own `data-rui-*` attributes and events: a form control dispatches the native `input` and `change`, and a non-form component dispatches `rui-change` for a changed selection.

For a host, each controller offers a one-line `createX(host, config)` factory built on `bindController`. It constructs the controller and registers `attach()` as a connected callback and `destroy()` as a cleanup callback, so the component writes no `disconnectedCallback` code for it. `host` is anything with `registerConnectedCallback` and `registerCleanupCallback`, such as a `RadiantElement`. Without a host, construct the class with getters and call `attach()` and `destroy()` directly.

```ts
class RuiPopover extends RadiantElement {
	private readonly controller = createPopoverController(this, {
		getAnchor: () => this.getAnchorElement(),
		getFloating: () => this.surfaceTarget,
		getOpen: () => this.open,
		getPlacement: () => this.placement,
	});
}
```

Compose or extend: components compose controllers, controllers can be extended, and a component never extends one.

- **Compose** to add a behavior to a component. A `rui-tag-group` holds a `RovingController` and a `SortableController` side by side; each owns its own concern and the component wires them together.
- **Extend** to change how a controller itself decides something. A subclass overrides one documented `protected` hook and inherits `attach()`, `destroy()` and the lifecycle contract. Only decision points are protected; fields and helpers stay private, so internals can change.
- A subclass is constructed directly and registered with `bindController(host, instance)`. `createX` always returns the base class. The component holds the instance, it does not become one.

```ts
class SnapSortable extends SortableController {
	protected override resolveTargetIndex(
		rects: readonly SortableRect[],
		from: number | null,
		point: { x: number; y: number },
	) {
		return snapToRow(super.resolveTargetIndex(rects, from, point));
	}
}
bindController(this, new SnapSortable({ getContainer, getItems }));
```

The hooks, each documented with when it runs and what it returns: `PopoverController.position` (where the open surface sits), `DismissController.isInside` (what counts as inside), `RovingController.resolveNext` (where a key moves focus), `PointerDragController.acceptsPress` (which presses start a drag), `SwipeController.resolveDirection` (what counts as a swipe) and `SortableController.resolveTargetIndex` (the index a drag resolves to). Where a config callback already covers the decision (`canStart`, `exclude`, `getPlacement`), use the callback; hooks are for subclasses, callbacks for owners. The internal `ListboxPopoverController` has no hook: Tab, activation and Escape are already decided by `ListboxKeydownConfig` (`tabSelectsActive`, `enterWhenClosed`, `enterWithoutActive`, `canUseSpace`) and its `onOpen`, `onClose`, `onSelectActive` callbacks, so a combobox that wants a different Tab sets those. `MenuTreeController` has no hook: every key resolves to `onActivate`, `onCloseRoot(returnFocus)` or a focus move, and `handleKeydown` returns whether it handled the key, so the owner overrides a key by handling it first. The other controllers decide nothing a subclass would change.

Before writing bespoke logic, check `src/controllers` (public) and `components/ui/shared` (internal: they encode select and combobox key policy and the calendar's day markup, so they have no public API yet) for a controller that already does it and compose that:

- `PopoverController` (popover, hover-card, menu-button, menubar, navigation-menu; select and combobox through the listbox controller): portal mount, floating position, teardown, and, when given `onDismiss`, dismissal through a `DismissController` over the anchor and floating surface. `dismissOn` narrows it to some of `pointer`, `focus` and `escape`.
- `DismissController` (popover, hover-card, menu-button, select and combobox through `PopoverController`; dialog, menubar, navigation-menu and the calendar popover controller directly): calls `onDismiss(reason, event)` on a pointer press outside the surface and its related elements, focus leaving them, or Escape anywhere in the document, while `getOpen()` is true. It needs no popover, so a dialog or drawer can use it. `contains(node)` and `isOutside(target)` answer the same question for components that run their own focus or pointer handling (hover-card focus handling). `escapeScope: 'tree'` limits Escape to key events that start inside the surface or its related elements, and `settleFocus` judges a focus-out after focus settles (calendar popups). Select, combobox and the menu tree keep Escape in their own key handlers: it applies only to keys pressed on the control or a menu item, and each also restores focus or clears text. A node inside a portaled root counts as inside when the place the root came from is inside the surface (`isWithin` in `portal-controller.ts`), so a portaled select or calendar popup inside a popover does not close it.
- `MutationController`: a `MutationObserver` on the node `getTarget()` returns. Attaching again with another target moves it. Used by tabs, cycle-toggle, table, field and sidebar-trigger.
- `ResizeController`: a `ResizeObserver` on the elements `getTargets()` returns. Used by the toaster (one per toast) and floating positioning.
- `EventListenerController`: one or more event types on the target `getTarget()` returns (`document`, `window` or an element), with `once`, `passive` and `capture` options. The listener is typed from the target and event type (`document` and `'pointermove'` give a `PointerEvent`), and `once` detaches the controller after the first event so `attach()` registers it again. For listeners added and removed at runtime, such as a drag; use core's `@onEvent({ document: true })` when the listener lives as long as the element. Used by the toaster, sidebar (its media query and navigation events), toc, select, combobox, date-field and date-range-picker (their popup listeners), popover external anchor, autocomplete, hover-card and floating positioning.
- `MenuTreeController` (menu-button, menubar): nested submenu coordination. `attach()` starts no listener, and a submenu opens only while attached, so an event routed after `destroy()` opens nothing; `destroy()` closes open branches and releases their popovers and timers. A submenu opens at the inline end of its item (`inline-end-start`) and Left and Right follow the menu's direction (`logicalArrowKey`).
- `ListboxPopoverController` (select, combobox; internal, in `components/ui/shared`, not exported): active-descendant navigation and popover positioning. Positioning does nothing until attached. `portal` (default `false`, from the components' `portal` attribute) moves the popup out of the host while open and `getPortalContainer` picks where; a portaled popup is outside the host, so the component reads it from `getFloatingElement()` (the live element in place, the portal's mounted node while portaled, through the exit transition), listens on it directly rather than by host delegation, and `ListboxHost` searches the popup first for its `[role="listbox"]`, which has no host of its own.
- `ChipList` (select, combobox; internal, in `components/ui/shared`, not exported): paints the chips of a multiple selection into the `[data-tag-group]` wrapper the view stamps, with roving tabindex, and dispatches a bubbling `rui-remove` from the wrapper when a chip is removed by its button, Backspace or Delete. The parent owns the value and paints again; focus that sat on a chip stays on the chip for its value, else moves to the next chip, the previous one, or the parent's trigger or input, and chip ids are unique per parent. It replaces a `rui-tag-group` host inside the parent, which would be a form-associated control of its own. It paints nothing on the server. Both parents hold it as a `DeferredChipList` (`shared/deferred-chip-list`), which imports it dynamically the first time there is a `[data-tag-group]`, so a single select or combobox loads none of it and a multiple one paints its chips after the module arrives. Their views draw the chips with `tag-group/tag-markup.tsx`, which imports no element.
- `CalendarPopoverController` (date-field, date-range-picker; internal, in `components/ui/shared`, not exported): open state, positioning, focus-out dismissal and the mobile layout listener, started on `attach()`. Takes `portal` and `getPortalContainer` like the listbox controller; the date pickers read the popup from `getFloatingElement()`, listen on it and set the calendar's `value`, `min`, `max`, `locale` and `disabled` themselves, because a portaled calendar is outside the host that `@bindTo` queries.
- `SwipeController` (carousel): reports `left`, `right`, `up` or `down` once, on the pointer-up that ends a swipe, through a `PointerDragController` with capture off on the element `getTarget()` returns, so a release outside the element still ends the gesture. `axis` (`x` by default, `y` or `both`) and `threshold` (48px by default) decide what counts; `minVelocity` (px per ms, off by default) also accepts a shorter flick of at least `MIN_FLICK_TRAVEL_PX` (16px), and `dominance` (1 by default) is how many times larger the travel along the axis must be than across it. The speed is the release velocity on each axis, from a `createVelocityTracker` fed the press, every move and the release, so it reads how fast the pointer moved just before the release and a pause before a flick does not slow it; it reaches the pure decision as `velocity`; `exclude(target)` ignores a gesture that starts on, for example, a button, and `getHandle()` limits gestures to a child (see `PointerDragController`). The direction decision is the pure `resolveSwipeDirection` in `swipe-direction.ts`. The carousel maps `left` to next and flips for a right-to-left host. A surface that follows the pointer does not use it (the swipe-to-dismiss recipe pairs a `PointerDragController` with the pure decision).
- `RepeatController` (number-field steppers), on `HoldController`: steps on press and keeps stepping every `repeat` ms once held past `delay`, pauses while the pointer is outside the button, stops on a step that returns `false`, and steps on Enter, Space and a click that comes from no pointer press. A touch steps on lift or once held, so a scroll that starts on the button does not step. `HoldController` cancels on movement past `tolerance` before the hold, a scroll, Escape or window blur, and stops the click that follows a held or canceled press. `onEnd` runs when a press ends, a key is released (or the button loses focus, or the other key or a pointer press starts, before that) or an assistive click has stepped: the number field sends its one `change` there, and sends `input` on each step. The number field gives each action one controller with the host as `getTarget` and, as `getHandle`, the button of that action the event reached, so every button of an action steps.
- `PointerDragController` (slider, knob, window-splitter, sidebar resize handle, toast swipe-to-dismiss): owns a pointer drag on the element `getTarget()` returns. A primary-button press that lands inside `getHandle()` (when given) and that `canStart` accepts captures the pointer, unless `capture: false`, and, until it ends, listens on `document` for move, up and cancel of that pointer only. `onStart`, `onMove` and `onEnd` receive the position (`x`, `y`), the press position (`startX`, `startY`), the delta (`dx`, `dy`), `elapsedMs` since the press (the difference of the events' `timeStamp`s, for a speed), the `PointerEvent` and `elementUnderPointer()`, which does a hit test at the pointer (a captured pointer targets the dragged element, so `event.target` cannot answer it). `onEnd` reports `reason` `release`, `cancel` or `destroy` (torn down mid-drag, with capture released). It knows no values, steps or axes: the component keeps its own math, `data-dragging` and its events. When the pressable part is a `data-ref` child that a re-render can replace or that can arrive after connect (slider track, knob control, splitter separator, sidebar handle, carousel viewport), the component passes the host as `getTarget` and the child as `getHandle`: the listener sits on an element that always exists and the child is resolved at press time, so no re-attach is needed.
- `RovingController` (tabs, toolbar, tag-group, disclosure-group, listbox, menubar, navigation-menu bar, tree, treegrid, grid, table): roving tabindex for the items `getItems()` returns. It owns the active item and gives `0` to it and `-1` to the rest, moves focus on the arrows of `orientation` (`horizontal`, `vertical`, or `none` for no keys) and on Home/End, with `wrap`, and follows focus, so a click moves the tab stop too. `sync(preferred?)` applies tabindex (call it from `onConnected` and when the items or the selection change), `focus(item)` and `setActive(item)` move it from component code, `navigate(current, key)` routes a key the component owns, `onMove(item, event)` lets the component select or open on move, and `getEnabled` turns it off. Moving does not select. `typeahead: { getLabel }` adds type-to-find (listbox, tree and menubar turn it on), and a horizontal collection mirrors Left and Right in a right-to-left layout; Enter/Space and expand/collapse stay in the component. The 2D collections (treegrid, grid, table) pass every cell as one flat list with `orientation: 'none'` and keep their row/column arithmetic. The navigation menu's panel content keeps the pure `navigateRovingTabindex` from `controllers/roving-tabindex`, which the controller also composes.
- `SelectionController` (listbox, table, tag-group): single and multiple selection over the items `getItems()` returns. It holds the anchor of a range and maps input to the selection helpers: `click(item, event)` chooses in single mode and toggles in multiple mode, Shift+click and `move(item, event)` with Shift and a navigation key extend from the anchor, `activate`, `toggle` and `choose` serve Enter and Space, and Ctrl/Cmd+A on an item selects all. The component keeps `value`, stores what `onChange(values, { reason })` reports and writes the selected state (`aria-selected`, or on tags `data-selected`); the table's select-all checkbox reads `selectAllState`.
- `SortableController` (tag-group with `reorderable`): reorders the items of a container, or moves them between containers, by pointer drag (on `PointerDragController`, capture off so clicks reach items) or keyboard (Space/Enter lifts, arrows and Home/End move, Space/Enter drops, Escape cancels). It never applies a move: on drop it calls `onChange({ item, from, to, source, fromContainer, toContainer })` (`false` refuses) and the owner applies the order (`reorder`), then refocuses the item. While sorting it only sets `data-sortable-active` (source container), `data-sortable-over` (another container of the group it is over), `data-sortable-state="lifted"` and `--sortable-dx`/`--sortable-dy` (lifted item) and `data-sortable-drop="before|after"` (the item it would land beside). `liftKeys` narrows the keys that lift (tag-group uses Space so Enter still selects). `announce` receives live-region text built by `messages` (English defaults in `sortable-messages.ts`). The pure target-index and key arithmetic is `resolveSortIndex`, `resolveSortKeyIndex` and `reorder` in `sortable-order.ts`. Keys are ignored while a pointer press is pending. Pass the same `SortableGroup` as `group` to several controllers to move items between containers: the container under the pointer is found from container rects (the last one stays the target in the gaps), `PageDown` and `PageUp` move a lifted item to the next and previous container, `accepts` refuses items, and an empty container is a drop zone. The controller the item was lifted from reports the move and the owner inserts into `toContainer`. With `preview: true` (default off) the lifted item leaves its container for `getPreviewLayer()` (default `document.body`, through `PortalController`) and follows the pointer with `position: fixed`, and a `data-sortable-placeholder` element (`createPlaceholder`) holds its slot and moves to the target index across the group; the item is back in place and the placeholder gone before `onChange` runs, `getItems` is read without both, `--sortable-dx`/`--sortable-dy` are not set and `resolveTargetIndex` gets `from` as `null`. Autoscroll is the owner's; Left and Right are swapped in a right-to-left container (`logicalArrowKey`). Demo: `src/controllers/sortable-controller.stories.tsx`; consumer: `rui-tag-group` (container is the host, items are its visible tags, the host moves the node and refocuses it through `RovingController`, which is disabled while a tag is lifted).
- `AnnouncerController` (toaster, tag-group with `reorderable`): a polite and an assertive live region, inserted visually hidden into `getContainer()` by `prepare()` (call it from `onConnected`, since the first render replaces the host's children). `announce(message, { assertive })` clears the region and writes after a short gap, so a repeated message announces again, and joins messages sent within the gap. The toaster keeps error toasts, which are `role="alert"`, out of its regions; the tag group passes `announce` to its sortable.
- `PortalController` (popover, hover-card, select, combobox, date-field and date-range-picker through `PopoverController`; each takes a `portal-container` selector attribute or a `portalContainer` element or function, resolved when the surface opens, via `shared/portal-container`): moves the node `getNode()` returns into `getContainer()` (`document.body` by default; through `PopoverController` the nearest `[aria-modal="true"]` or modal `<dialog>` ancestor of the anchor when one holds it) on `attach()` and puts it back among its old siblings on `destroy()`. It also carries the origin's theme onto the node and takes it off again: the `dark` class and `data-theme` attribute of the nearest ancestor that has them, every `--rui-*` custom property an ancestor sets inline (nearest wins), the `color-scheme` the node resolved in its old place, set inline when the container resolves another one (so a popover opened from a `color-scheme: dark` region of a light page keeps the dark token values, whatever marked the region), and, when an ancestor has a `dir` attribute, the direction of its old place or of `getDirectionSource()` (`PopoverController` passes the anchor, so a popover with an external anchor follows it). Other values set by a stylesheet rule scoped to an ancestor do not travel, so put a portaled surface's `--rui-*` defaults and overrides on its surface class. A node without a parent is not mounted. No hook: it decides nothing a config getter does not. Components reach portals through `PopoverController` or this controller.
- `FocusTrapController` (dialog): keeps Tab and Shift+Tab inside the surface `getSurface()` returns while attached. `attach()` remembers the focused element and, in a microtask, focuses the first of `getFocusable()` (default: the focusable descendants) or the surface; `destroy()` returns focus to `getReturnFocus()` when it names a connected element, else to the remembered one. `focusFirst()` and `focusLast()` move focus inside from code over the same candidates. `getEnabled()` returning false leaves Tab to the browser without detaching; Escape stays with `DismissController`. Tab pressed with focus outside the surface is ignored, so two open modals do not fight. `getStrict()` also pulls focus that sits inside the surface but outside the loop (the alert dialog's actions-only loop) back into it. The wrap decision is the pure `resolveTrapMove` in `focus-trap-order.ts`. It does not make the background `inert`: that is a separate state machine over the surface's ancestors, so a modal that needs it sets `inert` itself. The dialog constructs the class and attaches it while `open`, so `destroy()` runs on close and on disconnect. No hook.
- `FocusWithinController` (field): calls `onEnter(event)` once when focus comes into the element `getRoot()` returns from outside it and `onLeave(event)` once when focus goes outside it, however many elements inside take focus in between. Inside counts a node a `PortalController` took out of the root, through `isWithin(root, node)` in `portal-controller.ts`, which `DismissController` asks too, so the portaled popup of a select, combobox or date picker is part of its field with no wiring of its own. One `focusin` and `focusout` pair on `document` serves every attached controller; a `focusin` is judged for all of them before any callback runs, and every leave runs before every enter, whatever the attach order, and a `focusin` whose target is no longer the focused element is stale and dropped. A press that starts inside the root holds back the leave of focus that goes to nothing until the click has finished (or the next press, key press, focus or window blur), so pressing a field's label, which moves focus to nothing before refocusing the control, stays one visit. A `focusout` with no `relatedTarget` while `document.activeElement` is still the blurred element (`isWindowFocusLoss`, shared with `DismissController`) is the window losing focus, not a leave. `attach()` takes focus the root already holds as inside without `onEnter`; `isFocused` reads it. No hook.
- `ScrollLockController` (dialog): locks scroll while attached by setting `overflow: hidden` on its target and padding by the scrollbar width, then restores the previous inline values. The target is the root element unless `getTarget` names a scroll container, which an app shell with an inner scroller needs. Locks are counted per target, so a target scrolls again only when the last holder destroys, in any order. No hook.

When a component only needs the behavior for its connected lifetime and has no use for the controller afterwards, call the factory in the constructor (`createMutationController(this, {...})`) instead of keeping a field. A component that starts and stops a controller itself (sidebar-trigger) constructs the class directly and calls `attach()` and `destroy()`. `MenuTreeController` and the internal `ListboxPopoverController` and `CalendarPopoverController` have factories too, and their owners hold the result in a field initializer and write no teardown. `collection-navigation` (active-descendant bookkeeping used by the listbox controller) lives in `src/controllers`, with the pure `collection-index` (`wrapCollectionIndex`) and `floating-geometry` (`computeFloatingCoords`, `computeFloatingPosition`, given the viewport by the caller), and `ListboxHost` stays in `components/ui/shared`: it holds no resources and reads listbox host types from the catalog.

## Multi-value `value`

Token-select hosts (`rui-select`, `rui-combobox`, `rui-listbox`, `rui-checkbox-group`, `rui-tag-group`, `rui-table`) share one protocol:

- **HTML attribute:** comma-separated tokens (`value="ca,tx"`). Empty selection **omits** the attribute.
- **JS property:** always `string[]` (`[]` when empty).
- **JSX / `Rui*` views:** `string | readonly string[] | undefined`. A string is parsed as CSV; the host still stores an array.
- **Events:** `input` and `change` on the host, with no detail; read `host.value`.

`rui-slider` is the numeric variant: attribute `50` or `25,75`, property `number[]`, JSX `number | readonly number[]`, events the same `input` and `change`, with `value` already live. Two numbers are range mode.

Every value drag (knob, slider, window-splitter, sidebar resize) fires `rui-drag-start` and `rui-drag-end`, bubbling and composed: `RuiDragStartDetail<V>` and `RuiDragEndDetail<V>` and their emitters live in `@/lib/drag-events`, and the component fires them from its `PointerDragController` `onStart` and `onEnd`. `input` and `change` stay native events with no detail.

Default `@prop({ type: Array })` serializes attributes as JSON. These hosts pass `transform` (`multiValuePropOptions` / `numberArrayTransform` in `src/lib/multi-value.ts`) so the attribute stays CSV. Pass `defaultValue: []` (or `[50]` on slider) on each decorator call so classes do not share one array.

`@prop` host attributes default to the kebab-case form of a camelCase property (`mobileBreakpoint` is `mobile-breakpoint`). `Rui*` JSX props remain camelCase; use the kebab-case name in authored HTML. An explicit `attribute` option selects the host attribute name as configured; use a lowercase value for an attribute authored in HTML because HTML normalizes names to lowercase.

## Light-DOM ownership

Parent JSX owns **Authored Children**. Do not let a custom element `render()` place that content through `this.slotted`: catalog composites keep chrome and children in the view, as a View-owned Shell.

- **View-owned Shell:** JSX helpers (or named view props) place chrome and children. The CE has no `render()` slot tree. Query with `data-ref` / `data-*` / roles. **Never query BEM class names.** Toggle volatile attrs with `toggleAttribute`.
- **Composition Helper:** named regions in the right DOM position (`RuiDialogTitle`, `RuiNumberFieldInput`, `primary` / `secondary` props) — not `slot="…"` attributes; Radiant has no named slots.
- **Default chrome when children are omitted:** the view supplies defaults (for example `RuiNumberField` renders its input in a group when `children` is empty).
- **Stylesheet ownership:** component stylesheets are atomic: never inline child or shared CSS. `style-dependencies.json` is generated from rendered default composition and lists the complete ordered stylesheet union for selective consumers. Applications should normally import `styles.css` once; it imports each atomic and primitive stylesheet exactly once. Public `--rui-*` knobs: defaults on the host (or portaled surface root), never on an inner BEM grain — [`DESIGN.md`](../../../DESIGN.md).
- **Derived Tree:** keep `render()` when inner DOM is generated from CE state and is not parent JSX ranges (toaster list, TOC heading list, calendar day grid).
- **Derived Tree that mounts a dialog (`rui-command-palette`):** `render()` returns the trigger and, while open, a `RuiDialog` with the search input; the dialog is removed on close, so every open starts clean. The status, error and options are bindings derived from one `@state` snapshot (`this.$.panel.map(...)`, hoisted into fields), so a response or an arrow key patches only its own region and the input is never re-created. Per-attribute bindings (`aria-expanded`, `aria-activedescendant`, `hidden`) take booleans and strings that `map` returns. Parts inside the dialog belong to the nested `rui-dialog` host, so `@ref` skips them: the host queries the input with `@query('[data-ref="input"]')`. The view file (`command-palette.tsx`) holds the markup so `style-dependencies.json` sees the button, dialog and input it renders.
- **SSR preparation:** when a Derived Tree depends on state normally initialized in `onConnected()`, register an SSR preparation callback too. Calendar prepares its month panels from the supplied value and locale before server serialization; radio group reflects `checked` the same way; client connection still initializes interactive state. Checkbox group publishes its value and disabled state on a context in the `'beforeAuthoredChildren'` phase, before its composed checkboxes serialize, and each checkbox reads it with `resolveSsrContextValue` in `'beforeOnUpdated'`.
- Do not use `this.slotted` as the public JSX API. Drop `slot=` on helpers and `@slot` TSDoc once view helpers own the layout.

Core Radiant still has **Slot** (`this.slotted`) as the architectural projection boundary for a render-owning host, and any host may place or forward it. Catalog composites choose not to: they do not expose it as the JSX API.

## Generated descendant ids

ARIA relationships (`aria-controls`, `aria-labelledby`, option ids) need a document-unique `id` on a descendant. That string is not a public query target — authors still query `data-ref` / `data-*` / roles. Host `id` stays on the host; do not copy or stem from it.

Use `@/lib/unique-id`:

The helper uses random UUIDs in secure contexts and random bytes on HTTP origins.

- Mint once per instance: `private readonly uid = uniqueId('rui-select')`. Suffix slots (`${this.uid}-list`).
- One descendant: `private readonly panelId = uniqueId('rui-disclosure')`.
- Do not pass `this`. Do not use `Math.random` or a page-global constant (`'rui-carousel'`).

## Numeric controls

With `trigger-kind="focus"`, `rui-select` and `rui-combobox` open the listbox only when focus arrives from outside the host (`relatedTarget` is not a descendant). Focus the host moves back itself after select, clear, toggle, or tag remove never reopens it. Select trigger and toggle clicks prevent pointer focus and open through the click handler.

A single-mode combobox shows its selected label in the input and stamps `data-rui-selection-text` on it until the visitor edits the text; `rui-autocomplete` and the combobox's own filter read such an input as an empty query (`shared/filter-query`).

Combobox observes options added to its listbox and applies the current filter. A matching option opens the listbox when a focused query was waiting for results.

`rui-meter` keeps a native `<meter>` for range semantics and renders its visual track and fill from the derived percent. This avoids browser-specific meter pseudo-elements.
`rui-sidebar-trigger` mirrors its controlled sidebar's state, mobile mode, and collapse mode onto the trigger host through one `MutationObserver`, attached in `onConnected()`. An explicit `controls` id must resolve to a `rui-sidebar`; only a trigger without `controls` uses its closest sidebar. Placement and glyph CSS read only those host attributes and the reflected `placement` attribute, so an attached trigger follows the sidebar's `mobileBreakpoint`, not the viewport. Until a trigger attaches (no `data-sidebar-mobile`), CSS guesses mobile from a 768px viewport and reads the SSR attributes of the sidebar whose pane holds the trigger, else of the only sidebar of its nearest provider (child combinators keep nested providers independent); other triggers stay visible until they attach. Detached, the trigger reports the SSR placement guess (`inset` collapsed, otherwise expanded).

The `RuiSidebarProvider` docs layout site header uses `--surface` with a `--border` divider so it matches site chrome that uses the surface role; the pane and inset use `--background`.
`rui-date-input` keeps typed digits in the visible segment draft until the unit completes, focus moves, or the control blurs. `value` and the form value stay on the last committed ISO date during that draft; only a `value` or `locale` change replaces it. A delayed selection collapse must not pull focus back from a later segment. See [`date-input/README.md`](./date-input/README.md).
Focused `rui-date-input` segments use `--focus-ring` with `--on-focus-ring` text to keep the selected segment legible.
Standalone `rui-date-input` applies its own bordered surface; Date Field and Date Range Picker keep the shared surface on their composed control row.
In a `rui-field`, `rui-date-input` reads `invalid` from `fieldContext` and renders `aria-invalid="true"` on its segments; the field writes none on its `group` root, which does not support it.
Slider and knob normalize off-step values. Only floating-point noise is ignored when reflecting a normalized value; display precision does not determine the committed value. Knob waits until range props in the same turn have landed before snapping, so a fractional value is not rounded against the default step.

## Two host shapes (bindings vs imperative paint)

`this.$` / `this.bindings` only patch JSX ranges the host's own `render()` or `hydrate()` pass created. They do not reach parent-authored light DOM inside the custom element. Pick one shape per component:

- **View-owned Shell** (most composites): no `render()` override, no `RadiantElement<Bindings>` generic. The view places chrome; the CE queries `data-ref` / `data-*` / roles. Copy 1:1 field values with `@bindTo`. Keep `@onUpdated` for procedures (focus, joined ARIA, branching). Do not query class names. Do not move this chrome into CE `render()` to "use bindings": the catalog keeps composites as View-owned Shells.
- **Derived Tree** (meter, toaster, calendar, TOC): override `render()` for derived structure. Use plain reads (`this.variant`, `this.entries`) for branches, lists, and `class`; use `this.$` for stable leaf text and whole attribute values that should patch without a full host rerender. Do not add `@onUpdated` + `requestUpdate()` for fields already bound with `this.$` — tracked `render()` handles structural reads; bindings handle leaves.
- Never CE `render()` + `this.slotted` for parent-owned chrome.

Omit the `Bindings` generic unless the script actually uses `this.$`, `this.bindings`, or `this.bind(...)`.

## Query fields

A `@ref` or `@query` field is `T | null`: it returns `null` until the view stamps the node, and under standard decorators a field typed without `| null` does not compile. A `@refAll` or `@queryAll` field is `T[]`. Declare the field with the element type, bind it to a local and return early when it is missing; do not assert non-null at the use site. The package compiles with `strictPropertyInitialization` off (`tsconfig.app.json`), so the field needs no `!`. Every read looks the node up again, with no cache.

`@ref('name')` reads a `data-ref` part the host owns: the nearest Element Host or attached Controller Host owns a part, so a nested host's same-named part is skipped. `@query(selector)` and `@queryAll(selector)` are unscoped and reach into nested hosts, which is what a host wants for a role or `data-*` target it composes from a child.

```ts
@ref('panel') panelTarget: HTMLElement | null;
@queryAll('input[type="radio"]') radioTargets: HTMLInputElement[];

private setOpen(next: boolean): void {
	const panel = this.panelTarget;
	if (!panel) return;
	panel.hidden = !next;
}
```

## Connect-time sync

Do not write `connectedCallback` + `queueMicrotask(sync)` boilerplate. Override `protected onConnected()` from `RadiantElement` instead: the core invokes it after attribute catch-up, initial property sync, and (when applicable) the initial hydrate/update — on every connection, not once per instance. Rebuild in `onConnected()` whatever `disconnectedCallback` tears down (controllers, observers, listeners); guard once-only bootstrapping explicitly.

Do not confuse this with `registerConnectedCallback()` on the reactive host: those callbacks run synchronously at the start of `connectedCallback`, before attribute catch-up. Post-sync work belongs on `onConnected()`.

Keep synchronous setup that no controller covers (event listeners, observers) in `connectedCallback`, and keep behavioral deferrals (focus moves, dismiss suppression) as explicit microtasks at their trigger sites.

When a view peels a prop to seed pre-hydration output (inner control state, accessible names, shell classes), take a non-obvious default from a constant exported by the script file (`CHECKBOX_DEFAULT_VALUE`, `CAROUSEL_DEFAULTS`, `HOVER_CARD_DEFAULT_CONTENT_LABEL`) — never re-declare the literal. Do not mirror trivial defaults (`false`, `''`, `0`): an omitted attribute already hydrates to those.

## View host props

Views should declare the public DOM surface they render. Custom-element views use `JsxCustomElementAttributes<ElementClass, ComponentProps>`; native helpers use `NativeInputProps` / `NativeTextareaProps` / `NativeButtonProps` (`@/lib/native-element-props`, aliases of `JSX.IntrinsicElements`) plus view-only fields, so unprefixed attributes such as `required` type-check the same way they do on the native element. `RuiButton`'s link branch still uses `JsxElementProps<HTMLAnchorElement>`.

`RuiTextarea` writes `value` as native textarea content for the initial HTML. Changing the authored value updates the control, and rendering the same value preserves user edits.

`RuiInput` uses the mask helpers for slot edits and caret mapping, including supplementary Unicode literals. It tracks the positions of literals and slot characters so a deletion across fixed text preserves the surviving digits after it. The view passes committed IME text to `on:input` on `compositionend` and skips Safari's trailing `input` when the DOM still holds the published value.

Each catalog custom-element class declares public JSX props with `declare readonly [JSX_PROPS]?: RuiFooProps`. JSX reads that contract for the class export (for example, `<RuiAlertElement>`) and its matching tag (for example, `<rui-alert>`). A pass-through export such as `RuiMeter` can be that class directly; `RuiMeterElement` remains an explicit alias. A real view such as `RuiToast` retains its own view props. Keep the declaration and tag-map entry beside the class. Existing `JsxCustomIntrinsicElements` augmentations remain available for compatibility.

Views import a custom-element class as a runtime value and render that class (`<RuiAlertElement>`), aliasing it when the view export has the same name. The value import evaluates the decorator registration while giving JSX the class's declared prop contract.

For the Derived Tree hosts meter, calendar, date input, TOC, toast, and toaster, use `WithoutChildren<RuiFooProps>` because the host replaces its children on its first render. Pass-through exports use the class's JSX props; keep a view wrapper only when it adds defaults, transforms, invariants, or class composition. `RuiToast` remains a helper because it transforms `toastId`.

Default pattern — peel view-only fields, spread the rest, lock invariants after the spread:

```tsx
import { RuiFoo as RuiFooElement } from './foo.script';

({ children, ...props }: JsxCustomElementAttributes<RuiFooElement, RuiFooProps>) => (
	<RuiFooElement {...props}>{children}</RuiFooElement>
);
```

A **Derived Tree** view takes no children: the host's first `render()` replaces them. When a wrapper is needed, type its props `WithoutChildren<JsxCustomElementAttributes<RuiFooElement, RuiFooProps>>` (from `src/lib/without-children.ts`, imported by relative path) and spread the full props object onto a self-closing class host (`<RuiMeterElement {...props} />`); a Composition Helper that forwards to such a view uses the same type. `WithoutChildren` adds `children?: never` rather than omitting the key: with no other attributes on the tag, the `data-*` index signature keeps TypeScript from flagging JSX body children, so `Omit` still accepts `<RuiMeter><p /></RuiMeter>`. `src/contract/host-contract.types.tsx` pins this for every Derived Tree host and any retained view.

Peel props only when the view must transform or filter them:

- View-only data (`options`, `articles`, …) that must not reach the host
- `prop:` / `attr:` bindings or renamed props (`triggerLabel` → `prop:buttonLabel`). Peel every CE prop that needs an explicit `prop:` / `attr:` prefix; spread the rest.
- `class` composition with `cx()` on the same node — spread first, then `class={cx('rui-foo', className)}`. Import `cx` from `@ecopages/radiant-ui/cx` in apps; use `@/lib/cx` inside this package.
- Host vs inner-node split when the view owns the composed surface (e.g. `RuiAlert` puts `role="alert"` and BEM classes on an inner div; the CE handles dismiss)

`aria={{ ... }}` and direct canonical `aria-*` attributes can both be used; a direct attribute wins. The same precedence applies to `data={{ ... }}` and `data-*`. Direct `null` is a supplied value and wins over structured values and defaults. After the spread, only write a host attribute when the value is defined, or when the attribute is a locked invariant (`type="button"`, `role="tablist"`). A fixed attribute on the CE host itself, such as `rui-sidebar`'s `role="complementary"`, is declared with `@customElement(tag, { hostAttributes })` instead of written in `connectedCallback` or stamped by the view: it then reaches server output for a host authored without its view, and an authored value is kept.

## Popup visibility ownership

Popups inside parent-owned JSX trees must not bind `hidden` in the view when open state is toggled imperatively by the custom element. Parent re-renders would re-apply `hidden` and fight `moveRangeBefore`.

- **Reflected `open` on the host** (dialog, menu-button): the view seeds SSR visibility with `hidden={open ? undefined : true}`, and the controller also synchronizes the rendered surface with `toggleAttribute`. Imperative APIs and delegated triggers must not leave an initially hidden surface concealed.
- **Internal open state** (select, combobox, popover surfaces): the view omits `hidden`; the script sets initial closed state with `toggleAttribute('hidden', !open)` in `connectedCallback` / `setOpen`.
- **Shared helper:** `PopoverController` (`src/controllers`) uses `toggleAttribute` for all portaled surfaces.

Presentation attributes owned by the view (`aria-label`, bordered chrome) should not be duplicated in script `syncPresentation()` helpers.

For a default accessible name, keep direct `aria-label` in the forwarded props and pass the peeled structured object through the public JSX helper:

```tsx
import { withDefaultAriaLabel } from '@ecopages/radiant-ui/aria';

function RuiFoo({ aria, ...props }: RuiFooProps) {
	return <button {...props} aria={withDefaultAriaLabel(aria, 'Open')} type="button" />;
}
```

Do not resolve the direct and structured channels in the component. JSX normalization makes direct `aria-label` canonical. The helper fills only a missing structured `aria.label` and preserves fields such as `aria.labelledby`. Keep managed ARIA state explicit; do not pass it through a generic defaults merger.

Collection item `id` is a semantic key: type it as `Omit<JsxElementProps<ExactElement>, 'id'> & { id: string }` and map it to `data-*` / generated linkage — never as a literal DOM `id`.

## Public API docs

Mirror [CEM](https://custom-elements-manifest.open-wc.org/analyzer/getting-started/) tags so hover text and docs stay aligned:

- **Script (CE):** `@element`, `@attr` / `@attribute`, `@fires` / `@event`, `@cssprop`, `@see` (APG). Use `@slot` only when HTML projection remains the public API.
- **View (JSX):** `@cssclass` on the export that authors the BEM class (Composition Helpers and the view surface). Prefer this over listing composition classes on the CE.
- Do not add `@csspart`. This catalog is light DOM; there are no shadow parts.
- `@cssclass` is a catalog extension, not a standard CEM tag like `@csspart` / `@cssprop`.

A View-owned Shell is a **behavior host**: it queries Authored Children through `data-ref` / `data-*` / roles — never BEM class names. That query contract is public. The CE class TSDoc must describe the full child tree (required targets, per-item attrs, optional controls, attributes the host writes vs the author owns). Composition Helpers stamp the same targets; they are not a substitute for documenting them. Do not use `@slot` for this tree. Selector dialect: [`.agents/skills/radiant-ui-docs/references/query-targets.md`](../../../../../.agents/skills/radiant-ui-docs/references/query-targets.md).

Templates and a filled Tag Group example: [`.agents/skills/radiant-ui-docs/`](../../../../../.agents/skills/radiant-ui-docs/SKILL.md). Implementation playbook: [`.agents/skills/radiant-ui-authoring/`](../../../../../.agents/skills/radiant-ui-authoring/SKILL.md).

Consumer docs live in `apps/radiant-ui` (`src/content/components/`). Surface the same contract (attributes, light-DOM targets, Composition Helpers, events, CSS classes) and mark APG links with `data-wai-aria`. Tag Group is the composition-contract POC; Alert remains the page-structure POC.
