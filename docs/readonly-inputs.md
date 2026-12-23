# Read-only choice and range controls

Read-only controls remain focusable and keep their named form values. Disabled
controls retain native disabled behavior, including when inherited from a
disabled fieldset. A read-only state prevents editing; it does not replace the
control with a disabled surrogate.

React `Checkbox`, `Radio` and `Switch` now guard native clicks and value-changing
keys when `readOnly` is true. Their values and change callbacks stay unchanged;
`aria-disabled="true"` communicates that the choice cannot be edited while
allowing keyboard focus. Consumer click/key handlers still run. For uncontrolled
radio groups, the last committed selection is restored when a canceled activation
would clear a checked peer. Switching between editable and read-only states keeps
the current selection. Normal form resets and editable radio changes remain
native. Vue spells the prop `readonly` on Checkbox, Radio and Switch, as on its
other controls; Angular and React use `readOnly`.

`Slider` and `RangeSlider` use `aria-readonly="true"` on the range input in every adapter. Read-only pointer gestures and Arrow/Home/End/Page keys
cannot change their values. Tab, Escape and unrelated keys retain their normal
behavior. The range input keeps its name and form value; Angular no longer needs
duplicate hidden inputs to submit read-only values. Guards also check effective
disabled state before accepting input events.

MultiSelect rows follow the same rule in every adapter: read-only checkboxes
stay enabled and focusable with `aria-disabled="true"`, and their values submit.

FileDropzone is read-only through `readOnly` (React, Angular), `readonly` (Vue)
or `data-hw-readonly="true"` on the root (vanilla). The file input stays enabled,
focusable and submitted with `aria-disabled="true"`; the file chooser and drops
are blocked, and the root carries `data-hw-readonly="true"` for styling. Use
`disabled` to leave the files out of the submission. FileUpload has no read-only
state.

In vanilla `createSlider` and `createRangeSlider` keep `aria-readonly` of their inputs as
`data-hw-readonly="true"` on the root says, also when the application writes it later;
RangeSlider takes `aria-readonly="true"` on the root too, and Slider the attribute
`readonly` of its input. Destruction restores the original attributes. A plain unenhanced
`input[type="range"]` has no native read-only behavior: applications should use
the supported adapter/controller when they need it.

React and Angular now place the existing `hw-slider` class on the native range
control, matching Vue and vanilla. The surrounding field retains intrinsic
height, and the input receives the shared track, thumb and focus styles rather
than text-field styling. Motion timing remains unchanged. Read-only choices must
remain visibly distinguishable and keyboard focus must remain visible, including
in forced-colors mode.

Changed on 2026-12-22: read-only has one look in every control, which differs from
editable and from disabled: text at full strength, the edge of an active field and the
fill `--hw-color-surface-hover`, without an answer to the pointer. The thumb of a
read-only slider is hollow, and a selected segment, day or star keeps its edge.
