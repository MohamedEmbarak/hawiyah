# Rating

Rating uses a labelled native radio group in ascending value order. Selecting
three highlights stars one through three while only the third radio is checked
and submitted. This shared CSS behavior applies to vanilla, React, Vue and
Angular, including Arabic/RTL and English/LTR layouts.

On devices with hover, pointing at a star previews the full range up to it.
Moving away restores the checked value. Preview does not change form data or
emit a value-change event. Disabled and read-only controls do not preview.
The native radio keyboard behavior remains: Tab enters/leaves the group and
arrow keys move selection. Focus remains visible on the focused star.

A pressed star, and those before it, have a colour of their own
(`--hw-color-rating-pressed`), also on a touch screen, where nothing hovers.

```html
<fieldset class="hw-field hw-rating" data-hw="rating" data-hw-value-messages='["ضعيفة", "جيدة", "ممتازة"]'>
  <legend class="hw-label">قيّم الخدمة</legend>
  <label><input type="radio" name="rating" value="1" required aria-label="1 من 3: ضعيفة"><span aria-hidden="true"></span></label>
  <label><input type="radio" name="rating" value="2" checked aria-label="2 من 3: جيدة"><span aria-hidden="true"></span></label>
  <label><input type="radio" name="rating" value="3" aria-label="3 من 3: ممتازة"><span aria-hidden="true"></span></label>
  <span class="hw-rating-text" aria-hidden="true"></span>
</fieldset>
```

## Half stars, sizes, types and words

- `step={0.5}` makes each half of a star a choice of its own: ten radios for five
  stars, with the values 0.5, 1, 1.5 and so on, in the form data as "3.5". No other
  fraction exists, because the Platforms Code knows halves only. Each half is at least
  24 px wide, and the first one lies at the start of the line, on the right in Arabic.
  In vanilla markup a star is then `span.hw-rating-item` with the labels
  `data-half="start"` and `data-half="end"`.
- `size` is `sm`, `md` or `lg`. One variable, `--hw-rating-star-size`, drives the star,
  its cell and its fill. The press target of an input does not shrink with `sm`: 40 px,
  or 24 px for a half.
- `variant="brand"` takes the brand colour, `--hw-color-primary-text`, for the full
  stars. Without it they have `--hw-color-rating-fill`.
- `getValueMessage(value, max)` writes a word such as "Good" after the stars: for the
  star under the pointer, else for the answer, and nothing without one. It is hidden
  from assistive technology, so give the names of the stars (`getRatingLabel`) the same
  words. On a touch screen nothing hovers, so the word comes with the choice. In vanilla
  it is an option, or `data-hw-value-messages` with one text for each radio.
- `RatingDisplay` takes the same sizes and types, and `formatValue(value, max)` for the
  shown score.

Keep labels as siblings, either directly in the fieldset or in one wrapper.
Do not reverse DOM order for RTL; inherited direction handles placement.
The star span is decorative and empty: CSS draws the packaged icon `star` in it, so no
font changes its height. The radio needs its numeric accessible name.
Native `name`, `required`, disabled fieldsets and form reset retain their semantics.
An editable vanilla rating works without JavaScript. Call `enhance()` or
`createRating(fieldset)` when using `data-hw-readonly="true"`; HTML radios do not
have a native readonly mode. The controller blocks changes while retaining
keyboard focus and submission of the checked value. Call `destroy()`/cleanup
when removing an enhanced vanilla tree.

React uses `readOnly`, Vue uses `readonly`, and Angular uses `readOnly`.
These modes keep radios focusable and expose `aria-disabled="true"` while
blocking pointer/selection keys; Tab and Shift+Tab remain native. Angular no
longer disables the entire group for read-only presentation or adds a duplicate
hidden form value. Actual disabled controls remain excluded from form submission.
React/Vue restore their uncontrolled default on native form reset; Angular
continues to reset through its forms value accessor.

This is an interaction correction and approved accessibility adaptation, not a
claim of official DGA certification or pixel parity with every supplied variant.
