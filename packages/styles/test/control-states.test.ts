import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { sheet, sheets } from './cascade';
import { palette } from './look';

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const forced = palette('dga', 'light', ['(forced-colors: active)']);
/** The markup and, for each selector, its first element. */
const show = (html: string, ...selectors: string[]) => { document.body.innerHTML = html; return selectors.map(selector => { const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; }); };
const variants = ['primary', 'default', 'secondary', 'outline', 'ghost', 'soft', 'light', 'danger', 'link'];
/** What is written in the primary colour and stands on the fill of the pointer. */
const tinted = [
  ['<button class="hw-button" data-variant="soft" data-is="hover">Send</button>', 'button'], ['<button class="hw-button" data-variant="soft" data-is="hover active">Send</button>', 'button'],
  ['<button class="hw-button hw-icon-button" data-variant="ghost" aria-pressed="true" data-is="hover">+</button>', 'button'], ['<div class="hw-option" aria-selected="true" data-active>Riyadh</div>', 'div'],
  ['<div class="hw-multi-select-options"><label data-is="hover"><input type="checkbox" checked>Health</label></div>', 'label'], ['<div class="hw-search-option" aria-selected="true"><strong>Ri</strong>yadh</div>', 'strong', 'div'],
  ['<details class="hw-portal-branch" data-current="true"><summary data-is="hover">Services</summary></details>', 'summary'], ['<nav class="hw-secondary-nav"><a aria-current="page" data-is="hover">Home</a></nav>', 'a'],
] as const;
const focus = 'data-is="focus-visible focus"';
/** Every control whose ring stands apart from it. */
const apart = [
  ...variants.map(variant => [`<button class="hw-button" data-variant="${variant}" ${focus}>Send</button>`, 'button']), [`<button class="hw-button" aria-disabled="true" ${focus}>Send</button>`, 'button'],
  [`<input class="hw-checkbox" type="checkbox" ${focus}>`, 'input'], [`<input class="hw-radio" type="radio" ${focus}>`, 'input'], [`<input class="hw-switch" type="checkbox" role="switch" ${focus}>`, 'input'],
  [`<input class="hw-slider" type="range" ${focus}>`, 'input'], [`<input class="hw-input" readonly ${focus}>`, 'input'], [`<textarea class="hw-textarea" readonly ${focus}></textarea>`, 'textarea'],
  [`<input class="hw-input" type="file" aria-disabled="true" ${focus}>`, 'input'], ...['', 'readonly'].map(more => [`<div class="hw-tag-input"><input class="hw-input" ${more} ${focus}></div>`, 'div']), [`<fieldset class="hw-rating"><label><input type="radio" ${focus}></label></fieldset>`, 'label'], [`<a class="hw-link" href="#" ${focus}>Guide</a>`, 'a'],
  [`<div class="hw-prose"><a href="#" ${focus}>Guide</a></div>`, 'a'], [`<nav class="hw-breadcrumb"><a href="#" ${focus}>Home</a></nav>`, 'a'], [`<button class="hw-search-term" ${focus}>Licence</button>`, 'button'],
  ...['item', 'arrow'].map(part => [`<nav class="hw-pagination"><button class="hw-button hw-pagination-${part}" data-variant="ghost" ${focus}></button></nav>`, 'button']), [`<nav class="hw-pagination"><button class="hw-button hw-pagination-arrow" data-variant="ghost" aria-disabled="true" ${focus}></button></nav>`, 'button'],
] as [html: string, selector: string][];
/** Every joined control, whose ring lies inside its edge. */
const joined = [
  ...['', 'data-variant="outline"'].flatMap(variant => [[`<fieldset class="hw-toggle-group" ${variant}><label><input type="radio" ${focus}>Day</label></fieldset>`, 'label'], [`<fieldset class="hw-toggle-group" ${variant}><button class="hw-button" aria-pressed="false" ${focus}>Day</button></fieldset>`, 'button']]),
  [`<div class="hw-button-group" data-variant="attached"><button class="hw-button" ${focus}>Day</button></div>`, 'button'], [`<div class="hw-input-group"><input class="hw-input" readonly ${focus}></div>`, 'input'],
  [`<div class="hw-input-group"><button class="hw-button" ${focus}>Check</button></div>`, 'button'], [`<button class="hw-calendar-day" ${focus}>1</button>`, 'button'], [`<div class="hw-calendar-switch"><label><input type="radio" ${focus}></label></div>`, 'label'],
  [`<div class="hw-input-group"><div class="hw-search-control"><input class="hw-input" type="search" readonly ${focus}></div><button class="hw-button hw-search-submit"></button></div>`, 'input'],
] as [html: string, selector: string][];
const button = (variant: string, more = '') => show(`<button class="hw-button" data-variant="${variant}" ${more}>Send</button>`, 'button')[0]!;
/** The smallest distance of two fills that is seen, see look.ts. */
const seen = 3.9, outside = ['solid', '2px', '2px'], inside = ['solid', '2px', 'calc(-1 * (2px + 2px))'], along = ['solid', '2px', 'calc(-1 * 2px)'];
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);
  const box = (element: Element, pseudo = '') => ['color', 'background-color', 'border-color'].map(property => look.style(element, property, pseudo));
  const ring = (element: Element) => ['outline-style', 'outline-width', 'outline-offset'].map(property => look.style(element, property));

  it('[button-busy] a busy button keeps the colours of its variant, an unavailable one has one quiet look', () => {
    for (const variant of variants) {
      const rest = box(button(variant));
      expect(box(button(variant, 'disabled aria-busy="true"')), variant).toEqual(rest);
      expect(box(button(variant, 'aria-disabled="true" aria-busy="true"')), variant).toEqual(rest);
      const [text, fill, edge] = box(button(variant, 'disabled'));
      expect(text, variant).toBe(color('on-disabled'));
      // A variant without a box at rest gets none, and an edge is the quiet one.
      expect(fill === 'transparent', variant).toBe(rest[1] === 'transparent');
      expect(edge, variant).toBe(rest[2] === 'transparent' ? 'transparent' : color('border'));
      expect(look.style(button(variant, 'disabled'), 'opacity'), variant).toBe('');
    }
  });
  it('[button-hover] the pointer changes the fill of every button that has one, and the label stays readable', () => {
    for (const variant of variants) for (const state of ['hover', 'active']) {
      const [, rest] = box(button(variant)), [text, fill] = box(button(variant, `data-is="${state === 'active' ? 'hover active' : state}"`));
      for (const under of ['canvas', 'surface', 'surface-raised']) {
        expect(look.ratio(text!, fill, color(under)), `${variant} ${state} on ${under}`).toBeGreaterThanOrEqual(4.5);
        if (variant !== 'link' && state === 'hover') expect(look.distance(fill!, rest, color(under)), `${variant} ${state} on ${under}`).toBeGreaterThanOrEqual(seen);
      }
      if (variant === 'primary') expect(fill).toBe(color(`primary-${state}`));
    }
  });
  it('[tinted] what is written in the primary colour stays readable on the fill of the pointer', () => {
    for (const [html, selector, filled = selector] of tinted) {
      const [label, row] = show(html, selector, filled), fill = look.style(row!, 'background-color');
      expect(look.ratio(look.style(label!, 'color'), fill), html).toBeGreaterThanOrEqual(4.5); expect(look.distance(fill), html).toBeGreaterThanOrEqual(seen);
    }
  });
  it('[pagination-off] an unavailable pagination marks the current page as quietly as its number', () => {
    const [page, gap] = show('<nav class="hw-pagination"><button class="hw-button hw-pagination-item" data-variant="ghost" aria-current="page" disabled>3</button><span class="hw-pagination-ellipsis">…</span></nav>', 'button', 'span');
    expect([look.style(page!, 'color'), look.style(page!, 'background-color', '::after'), look.style(gap!, 'color')]).toEqual([1, 2, 3].map(() => color('on-disabled')));
    // The mark is a line in one theme and an edge in the other.
    expect(look.style(page!, 'border-color')).toBe(look.name.startsWith('dga') ? 'transparent' : color('border'));
  });
  it('[button-icon] an icon beside a label is 20px, 16px in a small button', () => {
    const icon = (size: string) => look.style(show(`<button class="hw-button" ${size}><span class="hw-icon"></span>Send</button>`, '.hw-icon')[0]!, 'inline-size');
    expect([icon(''), icon('data-size="lg"'), icon('data-size="sm"')]).toEqual(['1.25rem', '1.25rem', '1rem']);
  });
  it('[icon-pressed] a pressed icon button has one look in every variant, also while it is held', () => {
    for (const state of ['', 'data-is="hover"', 'data-is="hover active"', focus]) for (const variant of ['', ...variants]) {
      const [icon, fill, edge] = box(show(`<button class="hw-button hw-icon-button" ${variant && `data-variant="${variant}"`} aria-pressed="true" ${state}>+</button>`, 'button')[0]!), at = `${variant || 'no variant'} ${state}`;
      // The hawiyah theme gives a focused button the fill of the pointer.
      const deeper = state.includes('hover') || state === focus && look.name.startsWith('hawiyah');
      expect([fill, edge], at).toEqual([color(deeper ? 'primary-subtle-hover' : 'primary-subtle'), color('primary')]); expect(look.ratio(icon!, fill), at).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('[ring] there is one focus ring: 2px, away from the control, and inside the edge where controls are joined', () => {
    for (const [html, selector] of apart) expect(ring(show(html, selector)[0]!), html).toEqual(outside);
    for (const [html, selector] of joined) expect(ring(show(html, selector)[0]!), html).toEqual(inside);
    // The calendar button of static markup is no .hw-button, and Angular gives it no variant. The focus adds no fill.
    for (const [control, part] of [['date-picker', 'class="hw-date-picker-trigger"'], ['date-picker', 'class="hw-button hw-date-picker-trigger"'], ['date-picker', 'class="hw-button hw-date-picker-trigger" data-variant="ghost"'], ['search', 'class="hw-button hw-search-clear" data-variant="ghost"']]) for (const around of ['', 'hw-input-group']) {
      const [button] = show(`<div class="${around}"><div class="hw-${control}-control"><input class="hw-input"><button ${part} ${focus}></button></div></div>`, 'button'), at = `${around} ${part}`; expect(ring(button!), at).toEqual(along); expect(look.style(button!, 'background-color'), at).toBe('transparent');
      // The ring has the colour of a ring and not of the icon: a red one would report an error.
      expect(look.style(button!, 'outline-color'), at).toBe(color('focus-contrast'));
    }
  });
  it('[ring] the ring is seen on what is under it, also on the fill of a chosen segment, a chosen day and a joined button', () => {
    for (const [html, selector] of [
      ...['', 'data-variant="outline"'].flatMap(variant => ['', 'checked'].map(chosen => [`<fieldset class="hw-toggle-group" ${variant}><label><input type="radio" ${chosen} ${focus}>Day</label></fieldset>`, 'label'])),
      ['<fieldset class="hw-toggle-group" data-hw-readonly="true"><label><input type="radio" checked readonly data-is="focus-visible focus">Day</label></fieldset>', 'label'],
      ...variants.map(variant => [`<div class="hw-button-group" data-variant="attached"><button class="hw-button" data-variant="${variant}" ${focus}>Day</button></div>`, 'button']), [`<button class="hw-calendar-day" aria-selected="true" ${focus}>1</button>`, 'button'],
    ] as const) { const [control] = show(html!, selector!); expect(look.ratio(look.style(control!, 'outline-color'), look.style(control!, 'background-color')), html).toBeGreaterThanOrEqual(3); }
    // The fill of the chosen calendar is a plate of the group that slides under its label.
    const [frame, chosen] = show(`<div class="hw-calendar-switch"><label><input type="radio" checked ${focus}></label></div>`, 'div', 'label'); expect(look.ratio(look.style(chosen!, 'outline-color'), look.style(frame!, 'background-color', '::before')), 'calendar switch').toBeGreaterThanOrEqual(3);
  });
  it('[field-states] a read-only field keeps its text and its edge on a fill of its own; an unavailable one is quiet', () => {
    for (const element of ['<input class="hw-input"', '<textarea class="hw-textarea"']) for (const variant of ['', ' data-variant="filled"']) {
      const field = (more = '') => box(show(`${element}${variant}${more}>`, 'input, textarea')[0]!), at = `${element}${variant}`;
      const [text, fill] = field(), edge = box(show(`${element}>`, 'input, textarea')[0]!)[2];
      expect(field(' readonly'), at).toEqual([text, color('surface-hover'), edge]);
      for (const state of ['hover', 'focus-visible focus', 'focus-visible focus active']) expect(field(` readonly data-is="${state}"`), `${at} ${state}`).toEqual(field(' readonly'));
      expect(field(' readonly aria-invalid="true"')[2], at).toBe(color('danger')); expect(field(' aria-invalid="true"')[2], at).toBe(color('danger'));
      const [quiet, , quietEdge] = field(' disabled'); expect([quiet, quietEdge], at).toEqual([color('on-disabled'), color('border')]);
      expect(look.ratio(edge!, 'transparent'), at).toBeGreaterThanOrEqual(3);
      if (variant) expect(look.distance(fill!), at).toBeGreaterThanOrEqual(seen);
      expect(look.distance(color('surface-hover')), at).toBeGreaterThanOrEqual(seen);
      for (const more of ['', ' readonly']) { const [control] = show(`${element}${variant}${more}>`, 'input, textarea'); expect(look.ratio(look.style(control!, 'color', '::placeholder'), look.style(control!, 'background-color')), `${at}${more} placeholder`).toBeGreaterThanOrEqual(4.5); }
    }
  });
  it('[file-off] an unavailable file field is quiet in the upload area and in the drop zone too, frame and button included', () => {
    for (const area of ['hw-upload', 'hw-file-dropzone']) for (const name of ['class="hw-input"', '']) {
      const [zone, field] = show(`<div class="${area}"><input ${name} type="file" disabled></div>`, 'div', 'input'), at = `${area} ${name}`;
      expect(look.style(zone!, 'border-color'), at).toBe(color('border'));
      if (name) expect([look.style(field!, 'color'), look.style(field!, 'border-color'), look.style(field!, 'color', '::file-selector-button')], at).toEqual([color('on-disabled'), color('border'), color('on-disabled')]);
      if (area === 'hw-upload') expect(['color', 'border-color', 'background-color'].map(property => look.style(field!, property, '::file-selector-button')), at).toEqual([color('on-disabled'), color('border'), 'transparent']);
    }
  });
  it('[file-readonly] a read-only file field has the look of a read-only text field, and its button asks for nothing', () => {
    const [field, text] = show('<div class="hw-file-dropzone" data-hw-readonly="true"><input class="hw-input" type="file" aria-disabled="true"></div><input class="hw-input" readonly>', 'input[type=file]', 'input[readonly]');
    for (const property of ['background-color', 'border-color', 'color']) expect(look.style(field!, property), property).toBe(look.style(text!, property));
    expect([look.style(field!, 'background-color', '::file-selector-button'), look.style(field!, 'color', '::file-selector-button'), look.style(field!, 'cursor')]).toEqual(['transparent', color('text'), 'default']);
    for (const [more, edge] of [['data-is="hover"', 'border-strong'], ['data-is="focus"', 'border-strong'], ['aria-invalid="true" data-is="hover"', 'danger']]) {
      const [state] = show(`<div class="hw-file-dropzone"><input class="hw-input" type="file" aria-disabled="true" ${more}></div>`, 'input'); expect(look.style(state!, 'border-color'), more).toBe(color(edge!));
    }
    // The colours of a zone that takes files are not for one that takes none.
    const zone = (more: string) => box(show(`<div class="hw-file-dropzone" ${more}><input type="file"></div>`, 'div')[0]!);
    expect(zone('data-hw-readonly="true" data-is="focus-within"')).toEqual(zone('data-hw-readonly="true"'));
    expect(zone('data-is="focus-within"').slice(1)).toEqual([color('primary-subtle'), color('primary')]); expect(zone('data-is="focus-within" data-state="error"')[2]).toBe(color('danger'));
  });
  it('[tag-field] a tag field has the edge of a text field in every state, and one ring: on its frame for the text, on the button for a tag', () => {
    const inside = (tag: string, text: string) => show(`<div class="hw-tag-input" ${text.includes('hover') ? 'data-is="hover"' : /focus/.test(tag + text) ? 'data-is="focus-within"' : ''}><ul data-hw-tags><li class="hw-chip"><button ${tag}></button></li></ul><input class="hw-input" ${text}></div>`, 'div', 'button', 'div > input');
    for (const more of ['', 'data-is="hover"', focus, 'readonly', `readonly ${focus}`, 'disabled', 'aria-invalid="true"', 'aria-invalid="true" data-is="hover"', `aria-invalid="true" ${focus}`]) {
      const [field] = show(`<input class="hw-input" ${more}>`, 'input'), edge = look.style(field!, 'border-color'), [frame, , text] = inside('', more);
      expect(look.style(frame!, 'border-color'), more || 'rest').toBe(edge); if (more.includes('focus')) expect([ring(frame!), look.style(text!, 'outline-style')], more).toEqual([outside, 'none']);
    }
    const [frame] = inside(focus, ''); expect(look.style(frame!, 'outline-style')).toBe(''); expect(look.style(frame!, 'border-color')).toBe(color('border-strong'));
  });
  it('[addon] the addon of an input group has the edge of its field in every state', () => {
    const edges = (more: string) => show(`<div class="hw-input-group"><input class="hw-input" ${more}><span class="hw-input-addon">SAR</span></div>`, 'input', 'span').map(part => look.style(part, 'border-color'));
    for (const more of ['', 'data-is="hover"', 'data-is="focus"', 'readonly', 'disabled', 'aria-invalid="true"', 'aria-invalid="true" data-is="hover"', 'aria-invalid="true" data-is="focus"']) { const [field, addon] = edges(more); expect(addon, more || 'rest').toBe(field); }
    const [addon] = show('<div class="hw-input-group"><input class="hw-input" disabled><span class="hw-input-addon">SAR</span></div>', 'span'); expect(look.style(addon!, 'color')).toBe(color('on-disabled'));
  });
  it('[number-joined] the step buttons of a number field share the edge of an invalid and of a read-only field, and each ring stays inside its part', () => {
    const parts = (field: string, step = '', button = '') => show(`<div class="hw-number-field-control"><button class="hw-button" data-variant="secondary" ${button}></button><input class="hw-input" type="number" ${field}><button class="hw-button" data-variant="secondary" ${step}></button></div>`, 'button', 'input', 'button + input + button');
    // The value is above the largest one, so the button that raises it is unavailable.
    for (const [field, step] of [['aria-invalid="true"', 'aria-disabled="true"'], ['data-is="user-invalid"', '']]) for (const part of parts(field!, step)) expect(look.style(part, 'border-color'), field).toBe(color('danger'));
    const locked = 'aria-disabled="true"'; for (const part of parts('readonly', locked, locked)) expect(look.style(part, 'border-color')).toBe(color('border-strong'));
    const [less, , more] = parts('', focus, focus); for (const button of [less, more]) expect(ring(button!)).toEqual(inside);
    expect(ring(parts(`readonly ${focus}`)[1]!)).toEqual(inside);
  });
  it('[choice-states] checkbox, radio and switch tell editable, read-only, unavailable and in error apart', () => {
    for (const [name, type] of [['checkbox', 'checkbox'], ['radio', 'radio'], ['switch', 'checkbox']]) for (const checked of ['', 'checked']) {
      const states = Object.fromEntries(['', 'readonly aria-disabled="true"', 'disabled', 'aria-invalid="true"'].map(more => {
        const [label, control] = show(`<label class="hw-choice"><input class="hw-${name}" type="${type}" ${checked} ${more}>Answer</label>`, 'label', 'input');
        return [more.split(/[ =]/)[0], { label: look.style(label!, 'color'), edge: look.style(control!, 'border-color'), fill: look.style(control!, 'background-color'), drawn: look.style(control!, 'appearance'), mark: look.style(control!, 'content', '::before') }];
      })), at = `${name} ${checked}`;
      expect(states.disabled!.label, at).toBe(color('on-disabled'));
      for (const state of ['', 'readonly', 'aria-invalid']) expect(states[state]!.label, `${at} ${state}`).toBe(color('text'));
      expect([states.readonly!.edge, states.readonly!.fill], at).toEqual([color('border-strong'), color('surface-hover')]);
      expect(states['aria-invalid']!.edge, at).toBe(color('danger')); if (checked && name === 'checkbox') expect(states['aria-invalid']!.fill, at).toBe(color('primary'));
      // The hawiyah theme leaves a checkbox and a radio button to the platform. Not in these two states: the platform shows
      // a read-only control as an editable one, and Safari paints no line of ours around its own control.
      for (const state of ['readonly', 'aria-invalid']) expect([states[state]!.drawn, states[state]!.mark], `${at} ${state}`).toEqual(['none', "''"]);
      if (look.name.startsWith('dga') || name === 'switch') expect(states.disabled!.edge, at).toBe(color('border'));
    }
    for (const group of ['hw-radio-group', 'hw-checkbox-group']) {
      const [control] = show(`<fieldset class="hw-field ${group}" aria-invalid="true"><label class="hw-choice"><input class="hw-radio" type="radio">Answer</label></fieldset>`, 'input');
      expect([look.style(control!, 'border-color'), look.style(control!, 'appearance')], group).toEqual([color('danger'), 'none']);
    }
  });
  it('[choice-marks] the tick, the dot and the halo grow with the text size, as the control does', () => {
    for (const [name, mark] of [['checkbox', '::before'], ['radio', '::before'], ['checkbox', '::after'], ['radio', '::after']] as const) for (const side of ['inline-size', 'block-size']) {
      const [control] = show(`<input class="hw-${name}" type="${name}" checked>`, 'input');
      expect([look.style(control!, side), look.style(control!, side, mark)], `${name} ${mark} ${side}`).toEqual([expect.stringMatching(/^[\d.]+rem$/), expect.stringMatching(/^[\d.]+rem$/)]);
    }
  });
  it('[switch-off] a switch that is off is not louder than one that is on, and both have an edge or a fill of 3:1', () => {
    const track = (more: string) => look.ratio(look.style(show(`<input class="hw-switch" type="checkbox" role="switch" ${more}>`, 'input')[0]!, 'background-color'));
    if (look.name === 'dga dark') expect(track('')).toBeLessThanOrEqual(track('checked'));
    for (const more of ['', 'checked']) expect(track(more), more || 'off').toBeGreaterThanOrEqual(3);
    for (const checked of ['', 'checked']) {
      const change = ['background-color', 'border-color'].map(property => ['', 'data-is="hover"'].map(state => look.style(show(`<input class="hw-switch" type="checkbox" ${checked} ${state}>`, 'input')[0]!, property)));
      expect(change.some(([rest, hover]) => rest !== hover), `hover ${checked}`).toBe(true);
    }
  });
  it('[segment-states] both variants of a toggle group show an error, read-only and unavailable', () => {
    for (const variant of ['', 'data-variant="outline"']) for (const kind of ['radio', 'button']) {
      const group = (more = '', input = '') => show(`<fieldset class="hw-toggle-group" ${variant} ${more}>${[true, false].map(chosen => kind === 'radio' ? `<label><input type="radio" ${chosen ? 'checked' : ''} ${input}>Day</label>` : `<button class="hw-button" data-variant="secondary" aria-pressed="${chosen}" ${input}>Day</button>`).join('')}</fieldset>`, 'fieldset', 'fieldset > :first-child', 'fieldset > :last-child');
      const at = `${variant || 'default'} ${kind}`;
      const [box, chosen, other] = group('data-hw-readonly="true"', kind === 'radio' ? 'readonly aria-disabled="true"' : 'aria-disabled="true"');
      expect([look.style(chosen!, 'color'), look.style(chosen!, 'background-color'), look.style(chosen!, 'border-color')], at).toEqual([color('text'), color('surface-hover'), color('border-strong')]);
      expect(look.ratio(look.style(other!, 'color')), at).toBeGreaterThanOrEqual(4.5); expect(look.style(other!, 'cursor'), at).toBe('default'); expect(box).toBeTruthy();
      // Unavailable: the chosen segment keeps a fill and an edge, and the others gain no box that they do not have at rest.
      const [, , plain] = group(), rest = look.style(plain!, 'background-color'), [, quietChosen, quiet] = group('disabled', kind === 'button' ? 'disabled' : '');
      for (const segment of [quietChosen, quiet]) expect(look.style(segment!, 'color'), at).toBe(color('on-disabled'));
      expect([look.style(quietChosen!, 'background-color'), look.style(quietChosen!, variant ? 'border-color' : 'outline-color')], at).toEqual([color('disabled'), color('border')]); expect(look.style(quiet!, 'background-color'), at).toBe(rest);
      const [frame, , wrong] = group('aria-invalid="true"');
      expect([look.style(frame!, 'border-color'), look.style(wrong!, 'border-color'), look.style(wrong!, 'border-color', '::after')], at).toContain(color('danger'));
      if (variant) expect(look.style(wrong!, 'border-color'), at).toBe(color('danger'));
    }
  });
  it('[calendar-days] the chosen day and the others tell editable, read-only and unavailable apart', () => {
    // Angular writes data-selected on every day, Vue on the chosen one, vanilla without a value, and React leaves it out.
    for (const marks of [['data-selected="true"', 'data-selected="false"'], ['data-selected="true"', ''], ['data-selected=""', ''], ['', '']]) {
      const days = (grid = '', day = '', state = '') => show(`<table class="hw-calendar-grid" role="grid" ${grid}><tr>${marks.map((mark, index) => `<td aria-selected="${!index}"><button class="hw-calendar-day" ${mark} ${day} ${state}>1</button></td>`).join('')}</tr></table>`, 'td button', 'td + td button')
        .map(button => Object.fromEntries(['color', 'background-color', 'border-color', 'cursor'].map(property => [property, look.style(button, property)])));
      const [chosen, other] = days(), [locked, still] = days('aria-readonly="true"'), [off, gone] = days('', 'disabled');
      expect(chosen).toMatchObject({ color: color('on-primary'), 'background-color': color('primary') }); expect(other).toMatchObject({ color: color('text'), cursor: 'pointer' });
      expect(locked).toEqual({ color: color('text'), 'background-color': color('surface-hover'), 'border-color': color('border-strong'), cursor: 'default' });
      expect(still).toEqual({ ...other, cursor: 'default' });
      expect(off).toMatchObject({ color: color('on-disabled'), 'background-color': color('disabled') }); expect(gone).toEqual({ ...other, color: color('on-disabled'), cursor: 'not-allowed' });
      // The pointer changes a day that can be chosen, and no other.
      expect(days('', '', 'data-is="hover"')[1]!['background-color']).toBe(color('surface-hover'));
      expect(days('aria-readonly="true"', '', 'data-is="hover"')).toEqual([locked, still]); expect(days('', 'disabled', 'data-is="hover"')).toEqual([off, gone]);
    }
  });
  it('[error-group] a multi-select, a tag field, a slider and the cells of a code show the error', () => {
    const edge = (html: string, selector: string, property = 'border-color') => look.style(show(html, selector)[0]!, property);
    expect(edge('<fieldset class="hw-field hw-multi-select" aria-invalid="true"></fieldset>', 'fieldset')).toBe(color('danger'));
    expect(edge('<div class="hw-tag-input"><input aria-invalid="true"></div>', 'div')).toBe(color('danger'));
    expect(edge('<div class="hw-pin-input"><input aria-invalid="true"><div class="hw-pin-slots"><span>1</span></div></div>', 'span')).toBe(color('danger'));
    expect(edge('<input class="hw-slider" type="range" aria-invalid="true">', 'input', '--_hw-slider-edge')).toBe(color('danger'));
    expect(edge('<fieldset class="hw-field hw-range-slider" aria-invalid="true"><input type="range"></fieldset>', 'input', '--_hw-slider-edge')).toBe(color('danger'));
  });
  it('[error-group] the edge of a star and the edges of a slider are seen in an error, and nothing moves', () => {
    const star = (more: string, checked = '') => show(`<fieldset class="hw-field hw-rating" ${more}><label><input type="radio" ${checked}><span aria-hidden="true">★</span></label></fieldset>`, 'span')[0]!;
    // An empty star has its outline alone; a chosen one keeps its fill.
    expect(look.ratio(look.style(star('aria-invalid="true"'), '-webkit-text-stroke').replace('1px ', ''))).toBeGreaterThanOrEqual(3);
    expect(look.style(star('aria-invalid="true"', 'checked'), 'color')).toBe(look.style(star('', 'checked'), 'color'));
    for (const [html, selector] of [['<input class="hw-slider" type="range">', 'input'], ['<fieldset class="hw-field hw-range-slider"><input type="range"></fieldset>', 'input']] as const) {
      const wrong = show(html.replace('>', ' aria-invalid="true">'), selector)[0]!; for (const part of ['edge', 'ring']) expect(look.ratio(look.style(wrong, `--_hw-slider-${part}`)), `${html} ${part}`).toBeGreaterThanOrEqual(3);
      const size = look.style(wrong, 'block-size'); expect(look.style(show(html, selector)[0]!, 'block-size')).toBe(size);
    }
  });
  it('[slider-size] a small slider has the height of a small control', () => {
    for (const html of ['<input class="hw-slider" type="range" data-size="SIZE">', '<fieldset class="hw-field hw-range-slider" data-size="SIZE"><input class="hw-slider" type="range"></fieldset>']) {
      expect(['sm', 'md'].map(size => look.style(show(html.replace('SIZE', size), 'input')[0]!, 'block-size')), html).toEqual([look.token('control-height-sm'), look.token('control-height')]);
    }
  });
  it('[value-boxes] every box that holds a value has the radius of a field and an edge of 3:1', () => {
    const field = look.style(show('<input class="hw-input">', 'input')[0]!, 'border-radius');
    for (const [html, selector] of [
      ['<select class="hw-select"></select>', 'select'], ['<textarea class="hw-textarea"></textarea>', 'textarea'], ['<div class="hw-tag-input"></div>', 'div'], ['<fieldset class="hw-multi-select"></fieldset>', 'fieldset'],
      ['<div class="hw-pin-input"><input><div class="hw-pin-slots"><span>1</span></div></div>', 'span'], ['<div class="hw-date-picker-control"><input class="hw-input"></div>', 'input'],
    ] as const) { const [control] = show(html, selector); expect(look.style(control!, 'border-radius'), html).toBe(field); if (selector !== 'fieldset') expect(look.ratio(look.style(control!, 'border-color')), html).toBeGreaterThanOrEqual(3); }
    const [segment] = show('<fieldset class="hw-toggle-group" data-variant="outline"><label><input type="radio">Day</label></fieldset>', 'label'); expect(look.style(segment!, 'border-start-start-radius')).toBe(field);
  });
  it('[textarea-large] a large textarea is as high as the default one, and not as high as a large field of one line', () => {
    const [usual, large] = show('<textarea class="hw-textarea"></textarea><textarea class="hw-textarea" data-size="lg"></textarea>', 'textarea', '[data-size]').map(area => look.style(area, 'min-block-size'));
    expect(large).toBe(usual);
  });
  it('[groups] every group is a fieldset without a frame, with one legend, one hint and one error', () => {
    for (const group of ['', 'hw-radio-group', 'hw-checkbox-group', 'hw-rating', 'hw-range-slider', 'hw-date-fields', 'hw-feedback-reasons']) {
      const [fieldset, legend, hint, error] = show(`<fieldset class="hw-field ${group}"><legend class="hw-label">Notice</legend><p class="hw-hint">One</p><p class="hw-error">Two</p></fieldset>`, 'fieldset', 'legend', '.hw-hint', '.hw-error');
      expect([look.style(fieldset!, 'border-width'), look.style(fieldset!, 'padding'), look.style(fieldset!, 'margin')], group).toEqual(['0', '0', '0']);
      expect([look.style(legend!, 'padding'), look.style(legend!, 'margin-block-end')], group).toEqual(['0', look.token('space-2')]);
      const [plain, plainHint, plainError] = show('<div class="hw-field"><label class="hw-label">Notice</label><p class="hw-hint">One</p><p class="hw-error">Two</p></div>', 'label', '.hw-hint', '.hw-error');
      const type = (element: Element) => ['font-size', 'font-weight', 'color'].map(property => look.style(element, property)), field = [plain, plainHint, plainError].map(part => type(part!));
      const again = show(`<fieldset class="hw-field ${group}"><legend class="hw-label">Notice</legend><p class="hw-hint">One</p><p class="hw-error">Two</p></fieldset>`, 'legend', '.hw-hint', '.hw-error');
      expect(again.map(type), group).toEqual(field); expect([legend, hint, error].every(Boolean)).toBe(true);
    }
  });
  it('[autofill] an autofilled field keeps its fill and its text, and the line of focus and of validity', () => {
    for (const [html, fill] of [['<input class="hw-input" data-is="autofill focus"', 'transparent'], ['<input class="hw-input" readonly data-is="autofill focus"', color('surface-hover')], ['<input class="hw-input" data-variant="filled" data-is="autofill focus"', color('surface-hover')]] as const) {
      const [field] = show(`${html}>`, 'input'), shadow = look.style(field!, 'box-shadow');
      expect(shadow, html).toContain(`inset 0 0 0 100vmax ${fill === 'transparent' ? look.style(show('<input class="hw-input">', 'input')[0]!, 'background-color').replace('transparent', color('surface')) : fill}`);
      expect(look.style(show(`${html}>`, 'input')[0]!, '-webkit-text-fill-color'), html).toBe(color('text'));
    }
    const line = (more: string) => look.style(show(`<input class="hw-input" data-is="autofill focus" ${more}>`, 'input')[0]!, '--_hw-autofill-line');
    expect(line('aria-invalid="true"')).toBe(color('danger'));
    // An inner shadow with a fill would cover the arrow of the browser, which stands in for the chevron.
    for (const variant of ['', 'data-variant="filled"']) {
      const [select] = show(`<select class="hw-select" ${variant} data-is="autofill"></select>`, 'select');
      expect(look.style(select!, 'box-shadow'), variant).toBe('inset 0 0 0 100vmax transparent'); expect(look.ratio(look.style(select!, 'border-color')), variant).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('a brand of the application', () => {
  it('[tinted] what is written in the primary colour follows the brand on the fill of the pointer too', () => {
    const blue = palette('custom', 'light', [], { '--hw-color-primary-text': '#134585', '--hw-color-primary-subtle': '#eaf2ff', '--hw-color-primary-subtle-hover': '#d6e5ff' });
    for (const [html, selector] of tinted) {
      const [red, green, share] = blue.style(show(html, selector)[0]!, 'color').match(/[\da-f]{2}/gi)!.map(value => Number.parseInt(value, 16));
      expect(share, html).toBeGreaterThan(green! + 20); expect(green, html).toBeGreaterThan(red!);
    }
  });
});

describe('the focus tokens of the application', () => {
  it('[ring] every ring takes its width and its distance from the two tokens', () => {
    const wide = palette('custom', 'light', [], { '--hw-focus-width': '3px', '--hw-focus-offset': '4px' });
    const ring = ([html, selector]: [string, string]) => ['outline-width', 'outline-offset'].map(property => wide.style(show(html, selector)[0]!, property));
    for (const control of apart) expect(ring(control), control[0]).toEqual(['3px', '4px']);
    for (const control of joined) expect(ring(control), control[0]).toEqual(['3px', 'calc(-1 * (4px + 3px))']);
  });
  it('[ring] a wider ring is wider in forced colours too', () => {
    const wide = palette('dga', 'light', ['(forced-colors: active)'], { '--hw-focus-width': '3px', '--hw-focus-offset': '4px' });
    for (const [controls, offset] of [[apart, '4px'], [joined, 'calc(-1 * (4px + 3px))']] as const) for (const [html, selector] of controls) { const [control] = show(html, selector); expect(['outline-width', 'outline-offset'].map(property => wide.style(control!, property)), html).toEqual(['3px', offset]); }
  });
});

describe('forced colours', () => {
  it('[forced-pagination] the current page of an unavailable pagination has the colour of unavailable text', () => {
    const [page] = show('<nav class="hw-pagination"><button class="hw-button hw-pagination-item" data-variant="ghost" aria-current="page" disabled>3</button></nav>', 'button');
    expect([forced.style(page!, 'outline-color'), forced.style(page!, 'background-color', '::after')]).toEqual(['GrayText', 'GrayText']);
  });
  it('[forced-file] an unavailable upload area has the colour of unavailable text on its frame and on its button', () => {
    for (const area of ['hw-upload', 'hw-file-dropzone']) {
      const [zone, field] = show(`<div class="${area}"><input class="hw-input" type="file" disabled></div>`, 'div', 'input');
      expect([forced.style(zone!, 'border-color'), forced.style(field!, 'border-color', '::file-selector-button')], area).toEqual(['GrayText', 'GrayText']);
    }
  });
  it('[forced-chosen] the label of a chosen segment has the pair of the selection, without the plate of the browser', () => {
    for (const html of ['<label><input type="radio" checked>Day</label>', '<button class="hw-button" aria-pressed="true">Day</button>']) {
      const [segment] = show(`<fieldset class="hw-toggle-group">${html}</fieldset>`, 'fieldset > *');
      expect(['forced-color-adjust', 'color', 'background-color'].map(property => forced.style(segment!, property)), html).toEqual(['none', 'HighlightText', 'Highlight']);
    }
  });
  it('[forced-ring] a control that leaves the forced palette has its ring in a colour of the system, and so has a chosen plate', () => {
    const color = (html: string, selector: string) => forced.style(show(html, selector)[0]!, 'outline-color');
    for (const name of ['checkbox', 'radio', 'switch']) for (const more of ['', 'readonly aria-disabled="true"']) expect(color(`<input class="hw-${name}" ${more} ${focus}>`, 'input'), `${name} ${more}`).toBe('Highlight');
    for (const [html, selector] of [[`<div class="hw-calendar-switch"><label><input type="radio" checked ${focus}></label></div>`, 'label'], [`<fieldset class="hw-toggle-group"><label><input type="radio" checked ${focus}>Day</label></fieldset>`, 'label'], [`<fieldset class="hw-toggle-group"><button class="hw-button" aria-pressed="true" ${focus}>Day</button></fieldset>`, 'button']]) expect(color(html!, selector!), html).toBe('HighlightText');
  });
  it('[forced-error] a dashed edge or a dashed line stands for the red of every invalid control', () => {
    const dashed = (html: string, selector: string) => { const [control] = show(html, selector); expect([forced.style(control!, 'border-style'), forced.style(control!, 'outline-style')], html).toContain('dashed'); };
    for (const name of ['checkbox', 'radio', 'switch', 'slider']) dashed(`<input class="hw-${name}" aria-invalid="true">`, 'input');
    for (const variant of ['', 'data-variant="outline"']) dashed(`<fieldset class="hw-toggle-group" ${variant} aria-invalid="true"><label><input type="radio">Day</label></fieldset>`, 'label');
    dashed('<fieldset class="hw-field hw-multi-select" aria-invalid="true"></fieldset>', 'fieldset'); dashed('<div class="hw-tag-input"><input aria-invalid="true"></div>', 'div');
    dashed('<div class="hw-input-group"><input class="hw-input" aria-invalid="true"><span class="hw-input-addon">SAR</span></div>', 'span');
    dashed('<div class="hw-number-field-control"><button class="hw-button"></button><input class="hw-input" aria-invalid="true"></div>', 'button');
    dashed('<div class="hw-pin-input"><input aria-invalid="true"><div class="hw-pin-slots"><span>1</span></div></div>', 'span');
    dashed('<fieldset class="hw-field hw-rating" aria-invalid="true"><label><input type="radio"></label></fieldset>', 'label');
  });
});

describe('the sheets', () => {
  const directory = resolve(import.meta.dirname, '../src'), rules = sheets.flatMap(name => [...sheet(name).matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(match => ({ name, selector: match[1]!.trim(), body: match[2]! })));
  it('[surface-hover] no fill of the pointer or of read-only is the static muted surface, which a dark card hides', () => {
    const wrong = rules.filter(rule => /:hover|:active|\[readonly\]|readonly='true'|\[data-active\]/.test(rule.selector) && rule.body.includes('--hw-color-surface-muted') || /--[\w-]*hover[\w-]*\s*:[^;]*--hw-color-surface-muted/.test(rule.body));
    expect(wrong.map(rule => `${rule.name}: ${rule.selector}`)).toEqual([]);
    expect(rules.filter(rule => rule.body.includes('--hw-color-surface-hover')).length).toBeGreaterThan(20);
  });
  it('[disabled] opacity marks no unavailable control. The arrows and dots of the carousel keep the recorded value', () => {
    const faded = rules.filter(rule => /(?<!:not\([^)]*)(:disabled|\[aria-disabled='true'\])/.test(rule.selector) && /(?:^|;)\s*opacity\s*:\s*(?:0?\.\d|var)/.test(rule.body));
    expect([...new Set(faded.map(rule => rule.name))]).toEqual(['carousel.css']);
  });
  it('[select-disabled] the chevron of an unavailable select is recorded with its source', () => {
    const icons = JSON.parse(readFileSync(resolve(directory, 'assets/icons/provenance.json'), 'utf8')) as Record<string, unknown>;
    expect(JSON.stringify(icons)).toContain('../select-down-disabled.svg');
    const [, stroke] = /stroke="(#[\da-f]{6})"/i.exec(readFileSync(resolve(directory, 'assets/select-down-disabled.svg'), 'utf8'))!;
    for (const look of palettes.slice(0, 2)) expect(stroke!.toLowerCase()).toBe(look.token('color-on-disabled').toLowerCase());
  });
});
