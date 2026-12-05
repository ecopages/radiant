---
'@ecopages/radiant-ui': patch
---

Report one focus and one blur per field visit to the form store. This is breaking for a custom `FormStateStore`, which gains two members: `focus(path, { source })` and `getFocusedPath()`. Radiant's own `FormStore` implements both.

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
