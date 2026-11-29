---
'@ecopages/radiant-ui': patch
---

Fix `RuiInput` with a `mask`, and add the unmasked value to the mask helpers.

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

This release needs `@ecopages/radiant`, `@ecopages/jsx` and `@ecopages/signals` 0.14 or later: the peer ranges rose from `>=0.13.0` after 0.7.1 was published.
