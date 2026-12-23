// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = (['dga', 'hawiyah'] as const).flatMap(theme => (['light', 'dark'] as const).map(mode => [theme, mode] as const));
const properties = ['color', 'background-color', 'border-color', 'border-width', 'border-style', 'border-start-start-radius', 'border-end-end-radius', 'outline-color', 'outline-width', 'outline-style', 'outline-offset', 'box-shadow', 'cursor', 'min-block-size', 'min-inline-size', 'padding', 'margin-inline-end', 'font-size', 'line-height', 'font-weight', 'opacity', 'inset-inline-start', 'content'];
type Form = 'list' | 'flat';
interface Scene { variant?: string; kind?: 'radio' | 'button'; group?: string; input?: string; label?: string; chosen?: boolean; legend?: string }

/** Three segments, the first one chosen: in the list of today or, as in 0.4, in the fieldset itself. */
function show(form: Form, { variant = 'segmented', kind = 'radio', group = '', input = '', label = '', chosen = true, legend = 'hw-label' }: Scene = {}) {
  const segments = [0, 1, 2].map(index => kind === 'radio' ? `<label ${index ? '' : label}><input type="radio" ${!index && chosen ? 'checked' : ''} ${input}>Day</label>` : `<button class="hw-button" data-variant="secondary" data-size="md" aria-pressed="${!index && chosen}" ${index ? '' : label} ${input}>Day</button>`).join('');
  document.body.innerHTML = `<fieldset class="hw-toggle-group" data-variant="${variant}" ${form === 'list' ? 'data-orientation="horizontal"' : ''} ${group}><legend class="${legend}">Period</legend>${form === 'list' ? `<div class="hw-toggle-group-list">${segments}</div>` : segments}<p class="hw-hint">Hint</p></fieldset>`;
  return { group: document.querySelector('fieldset')!, box: document.querySelector('.hw-toggle-group-list'), all: [...document.querySelectorAll(':is(fieldset, .hw-toggle-group-list) > :is(label, button)')] };
}
afterEach(() => { document.body.replaceChildren(); });

describe.each(palettes)('ToggleGroup in %s, %s', (theme, mode) => {
  let look: ReturnType<typeof palette>;
  beforeAll(() => { look = palette(theme, mode); });
  const read = (scene: Scene, form: Form) => show(form, scene).all.map(segment => ['', '::before', '::after'].map(pseudo => properties.map(property => `${pseudo} ${property}: ${look.style(segment, property, pseudo)}`)));

  it('[TOGGLE-GROUP-40] a segment looks the same in the list as in the markup of 0.4, in every state', () => {
    const states: Scene[] = [{}, { input: 'data-is="focus-visible focus"' }, { group: 'data-hw-readonly="true"', input: 'readonly aria-disabled="true"' }, { group: 'disabled' }, { input: 'disabled' }, { group: 'aria-invalid="true"' }, { group: 'aria-invalid="true" data-hw-readonly="true"', input: 'readonly aria-disabled="true"' }, { label: 'data-is="hover"' }, { label: 'data-is="hover active"' }, { legend: 'hw-label hw-sr-only' }];
    for (const variant of ['segmented', 'outline']) for (const kind of ['radio', 'button'] as const) for (const state of states) { const scene = { variant, kind, ...state }, flat = read(scene, 'flat'); expect(read(scene, 'list'), JSON.stringify(scene)).toEqual(flat); }
  });
  it('[TOGGLE-GROUP-41] a browser without :has() tells the chosen and the unavailable segment by the attributes that the script writes', () => {
    for (const variant of ['segmented', 'outline']) for (const group of ['', 'data-hw-readonly="true"', 'aria-invalid="true"']) {
      // The radio button in the label does not say it here, so only the attribute can.
      const marked = read({ variant, group, chosen: false, label: 'data-selected="true"' }, 'list')[0], usual = read({ variant, group }, 'list')[0]; expect(marked, `${variant} ${group}`).toEqual(usual);
    }
    for (const variant of ['segmented', 'outline']) { const [marked] = show('list', { variant, chosen: false, label: 'data-disabled="true"' }).all, color = look.style(marked!, 'color'), cursor = look.style(marked!, 'cursor'); expect([color, cursor]).toEqual([look.token('color-on-disabled'), 'not-allowed']); }
  });
  it('[TOGGLE-GROUP-42] the box of a theme stands around the segments alone, so a hint, a reason or a button beside them does not make it wider', () => {
    const { group, box } = show('list'), edge = (element: Element) => [look.style(element, 'border-width'), look.style(element, 'background-color')];
    expect(edge(group)).toEqual(['0', '']); expect(look.style(group, 'content', '::before')).toBe('');
    expect(edge(box!)).toEqual(theme === 'hawiyah' ? ['1px', look.token('color-surface-muted')] : ['0px', 'transparent']); expect(look.style(group, 'gap')).toBe(look.token('space-2'));
    // An error frames the box too.
    const wrong = show('list', { group: 'aria-invalid="true"' }).box!; expect(look.style(wrong, 'border-color')).toBe(look.token('color-danger'));
  });
  it('[TOGGLE-GROUP-43] the reason of an unavailable option can be read, and the ring of one that can be reached shows over its edge', () => {
    document.body.innerHTML = '<p class="hw-option-reason">Soon</p>'; expect(look.ratio(look.style(document.querySelector('p')!, 'color'))).toBeGreaterThanOrEqual(4.5);
    for (const variant of ['segmented', 'outline']) for (const chosen of [true, false]) { const [segment] = show('list', { variant, kind: 'button', chosen, label: 'data-disabled="true" aria-disabled="true" data-is="focus-visible focus"' }).all; expect(['outline-width', 'outline-style', 'outline-color'].map(property => look.style(segment!, property)), `${variant} ${chosen}`).toEqual([look.token('focus-width'), 'solid', look.token('color-focus-contrast')]); }
  });
});
