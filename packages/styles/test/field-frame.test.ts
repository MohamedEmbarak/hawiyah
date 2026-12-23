import { afterEach, expect, it } from 'vitest';
import { cascade, sheet, sheets } from './cascade';

afterEach(() => { document.body.replaceChildren(); });
const css = sheets.map(sheet).join('\n');
/** The scroll margin of each element that `selector` finds in the markup, with every sheet applied in its order. */
function margins(markup: string, selector: string) {
  document.body.innerHTML = markup;
  return [...document.querySelectorAll(selector)].map(element => cascade(css, element, 'scroll-margin-block-start'));
}

it('[frame-scroll] every field and every group has one room above it, and a control that of its label', () => {
  const frames = ['hw-field', 'hw-field hw-upload', 'hw-field hw-password-field', 'hw-field hw-multi-select', 'hw-field hw-radio-group', 'hw-field hw-checkbox-group', 'hw-field hw-range-slider', 'hw-field hw-date-fields', 'hw-toggle-group', 'hw-rating'];
  expect(margins(frames.map(name => `<fieldset class="${name}"></fieldset>`).join(''), 'fieldset')).toEqual(frames.map(() => 'var(--hw-space-2)'));
  const label = 'calc(var(--hw-text-sm) * var(--hw-leading-normal) + var(--hw-space-2))';
  const controls = '<input class="hw-input"><textarea class="hw-textarea"></textarea><select class="hw-select"></select><input class="hw-slider" type="range">';
  expect(margins(`<div class="hw-field">${controls}</div>`, '.hw-field > *')).toEqual([label, label, label, label]);
  // A control beside its label, and one without a field around it, needs no room for a label.
  expect(margins(`<div class="hw-field"><label class="hw-choice"><input class="hw-checkbox" type="checkbox"></label></div>${controls}`, '.hw-checkbox, body > :not(.hw-field)')).toEqual(Array(5).fill(undefined));
  // The page keeps the place of a sticky header free for all of them, once.
  expect(sheet('foundations.css')).toContain('scroll-padding-block-start: var(--hw-sticky-offset, 0px);'); expect(css.match(/scroll-(?:margin|padding)[\w-]*:[^;}]*--hw-sticky-offset/g)).toHaveLength(1);
});
