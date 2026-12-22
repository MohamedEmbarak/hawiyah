import { afterEach, expect, it } from 'vitest';
import { cascade, sheet } from './cascade';

// The options of a radio group and of a checkbox group, with the rules of the single controls that apply to them too.
const css = [...sheet('styles.css').matchAll(/@import '\.\/([\w-]+\.css)';/g)].map(match => sheet(match[1]!)).join('\n');
const FORCED = '(forced-colors: active)';
const TYPES = ['radio', 'checkbox'] as const;
const option = (type: string, state: string, input: string) => `<label class="hw-choice" data-state="${state}"><input class="hw-${type}" type="${type}" ${input}><span>Label</span><span class="hw-choice-description">Description</span></label>`;
/** `value('error', 'input', 'border-color')` is what applies to the input of the option in that state. */
function group(type: (typeof TYPES)[number], attributes = '', wrap = (markup: string) => markup) {
  document.body.innerHTML = `<fieldset class="hw-field hw-${type}-group" data-orientation="vertical" ${attributes}><legend class="hw-label">Legend</legend><div class="hw-choice-list">${[option(type, 'plain', ''), option(type, 'chosen', 'checked'), option(type, 'disabled', 'disabled'), option(type, 'readonly', 'readonly aria-disabled="true"')].map(wrap).join('')}</div></fieldset>`;
  return (state: string, part: 'label' | 'input' | 'description', property: string, ...media: string[]) => {
    const label = document.querySelector(`[data-state="${state}"]`)!;
    return cascade(css, part === 'label' ? label : label.querySelector(part === 'input' ? 'input' : '.hw-choice-description')!, property, media);
  };
}
afterEach(() => document.body.replaceChildren());

for (const type of TYPES) {
  it(`[${type === 'radio' ? 'rg' : 'cg'}-css-line] ${type}: the control starts with the label and is centred on its first line`, () => {
    const value = group(type); expect(value('plain', 'label', 'align-items')).toBe('start');
    // Label and control take the same line height for the sum; a label of one line is as high as a control.
    expect(value('plain', 'input', 'margin-block')).toMatch(/^calc\(\(.+ - 1\.25rem\) \/ 2\)$/); expect(value('plain', 'label', 'padding-block')).toMatch(/^calc\(\(var\(--hw-control-height\) - .+\) \/ 2\)$/);
  });
  it(`[${type === 'radio' ? 'rg' : 'cg'}-css-states] ${type}: a disabled option is dimmed as a whole, and a read-only one differs from an editable one and keeps its text`, () => {
    const value = group(type);
    expect(value('disabled', 'label', 'color')).toBe('var(--hw-color-on-disabled)'); expect(value('disabled', 'label', 'cursor')).toBe('not-allowed'); expect(value('disabled', 'description', 'color')).toBe('inherit');
    expect(value('disabled', 'label', 'color', FORCED)).toBe('GrayText');
    expect(value('readonly', 'input', 'border-color')).toBe('var(--hw-color-border-strong)'); expect(value('readonly', 'input', 'background')).not.toBe(value('plain', 'input', 'background'));
    expect(value('readonly', 'label', 'color')).toBe(value('plain', 'label', 'color')); expect(value('readonly', 'label', 'cursor')).toBe('default');
  });
  it(`[${type === 'radio' ? 'rg' : 'cg'}-css-error] ${type}: every enabled option of an invalid group shows the error, a chosen one too, and by a dashed line in forced colours`, () => {
    const value = group(type, 'aria-invalid="true"');
    for (const state of ['plain', 'chosen']) { expect(value(state, 'input', 'border-color'), state).toBe('var(--hw-color-danger)'); expect(value(state, 'input', 'outline', FORCED), state).toBe('1px dashed CanvasText'); }
    expect(value('disabled', 'input', 'border-color')).not.toBe('var(--hw-color-danger)'); expect(value('disabled', 'input', 'outline', FORCED)).toBeUndefined();
    const valid = group(type); for (const state of ['plain', 'chosen']) expect(valid(state, 'input', 'border-color'), state).not.toBe('var(--hw-color-danger)');
  });
  it(`[${type === 'radio' ? 'rg' : 'cg'}-css-composed] ${type}: an option in a field of its own, as the single control of React and Vue renders it, looks like an option of the group`, () => {
    const read = (value: ReturnType<typeof group>) => ['plain', 'chosen', 'disabled', 'readonly'].flatMap(state => [
      ...['align-items', 'padding-block', 'line-height', 'color', 'cursor'].map(property => value(state, 'label', property)), value(state, 'label', 'color', FORCED),
      ...['margin-block', 'scroll-margin-block-start', 'border-color', 'background', 'color', '--hw-choice-mark'].map(property => value(state, 'input', property)), value(state, 'description', 'color'),
    ]);
    const own = read(group(type));
    expect(read(group(type, '', markup => `<div class="hw-field">${markup}</div>`))).toEqual(own);
  });
}
