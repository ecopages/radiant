---
'@ecopages/radiant-ui': patch
---

- `RuiKnob` and `RuiSlider` take `drag="relative"`, a `scale` (`linear`, `log`, `powerScale()` or your own), `formatValue`, `origin` and `snap="input"`. A value set during a drag is now taken and dragged on from, and disabling a control or making it read-only ends its drag, keeping the value.
- With `scale` and `drag="relative"`, Shift makes an arrow key finer.
- A knob or slider no longer writes a `value` outside `min` and `max` back clamped; it only shows it so.
- `RuiKnob` can be composed from `RuiKnobControl` (with `indicator` and `disc`), `RuiKnobLabel` and `RuiKnobValue`.
- `RuiSlider` takes `marks`, and an upright one fills its place with a track length of `100%`.
- `RuiMeter` takes `orientation`. New `RuiLevelMeter` shows channels with peak hold and warm and hot zones at frame rate.
- `PointerDragController` has a `cancel()` method.
- Sliders, knobs and meters keep their parts apart in forced colors.
