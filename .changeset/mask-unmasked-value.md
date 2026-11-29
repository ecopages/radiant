---
'@ecopages/radiant-ui': patch
---

Fix `RuiInput` with a `mask`, and add the unmasked value to the mask helpers.

- A character typed in the middle of a masked value no longer drops the digits after it: typing `9` after `(55` in `(555) 123-4567` gives `(559) 512-3456`, and the caret stays after the `9`. A paste is read the same way, skipping what fits no slot and dropping what overflows the last one.
- A generated literal stays out of the slots when an insertion shifts the value. Inserting `X` after `A` in `AB-CD` with `**-**` displays `AX-BC`.
- A range selection deletes only the slot characters it covers. At a collapsed caret, Backspace over a literal deletes the preceding slot character and Delete before a literal deletes the next one. The caret follows slots across supplementary Unicode literals such as `🟢`.
- While an IME composes, the native input keeps its provisional text. `on:input` receives the formatted value once, on `compositionend`, including in Safari, which fires an `input` event after it. The selection a composition started from survives a re-render of the input, so a composed `X` after `A` in `AB-CD` still gives `AX-BC` when a prop such as `placeholder` changes meanwhile.
- Typing a leading literal alone leaves the field empty. The literal appears once the first slot is filled. Typing the fixed prefix of a mask into an empty `RuiInput` shows it and keeps reading: with `+{7} 000`, typing `7` gives `+7` and then `1` gives `+7 1`; with `{AB}-00`, typing `A` gives `AB`. A `7` typed after the prefix is a digit, `+7 7`. Backspace does not put the prefix back, so it can empty the field.
- A cut, a drag and a word delete remove the slot characters of the selection like Backspace: cutting `B` from `AB-CD` with `**-**` gives `AC-D`, and a literal-only selection is left alone. A deletion that covers half of a supplementary character, such as one half of `😀`, removes the whole character.
- Backspace or Delete removes slot characters only. Inside a fixed prefix, such as the `4` of `+34(1` for the mask `+{34}(00`, it leaves the value as it is and puts the caret at the first editable position, where it used to turn the prefix digit into a slot digit and move the caret to the start.
- `RuiInput` takes `definitions` for custom slot characters.
- An authored `placeholder` wins over the one the mask gives, and an authored `inputmode` is kept, with or without a mask; `numeric` is set only when every slot is a digit.
- A `definitions` RegExp with the `g` or `y` flag no longer rejects fitting characters after a first match.
- `applyInputMask` reads raw text the way IMask does: a character goes to the first token that takes it, an optional slot that does not fit is passed, and a character no token takes is dropped. With `0[a]0`, `12` stays `12` and an `a` typed after it is dropped; with `[0]{AB}-00`, `AB1` gives `AB-1`; with `{17}-00`, `1-9` gives `17-9`; with `[{7}]00`, `7` gives `7`. In `applyInputMask` and `formatWithMask`, a literal inside an optional section, such as the `-` of `000[-00]`, shows only once the section is entered.
- New `extractUnmaskedValue(masked, tokens)` and `formatUnmaskedValue(unmasked, tokens)` read and write the value IMask calls unmasked: the slot characters and the `{text}` fixed text, in order. `extractMaskInput` still returns the slot characters only, and its documentation now says so.

This release needs `@ecopages/radiant`, `@ecopages/jsx` and `@ecopages/signals` 0.14 or later: the peer ranges rose from `>=0.13.0` after 0.7.1 was published.
