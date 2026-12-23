// The look of a slider and of a range slider in every state: the thumb of both engines, its ring, the filled track, the marks
// and the value. tests/host/slider.spec.ts and tests/host/range-slider.spec.ts measure what the browsers draw of it.
import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const forced = palette('dga', 'light', ['(forced-colors: active)']), thumbs = ['::-webkit-slider-thumb', '::-moz-range-thumb'];
const show = (html: string, ...selectors: string[]) => { document.body.innerHTML = html; return selectors.map(selector => document.querySelector(selector)!); };
const slider = (more = '') => show(`<div class="hw-field"><input class="hw-slider" type="range" ${more}></div>`, 'input')[0]!;
const range = (more = '', track = 'data-joined="true"', input = '') => show(`<fieldset class="hw-field hw-range-slider" ${more}><div class="hw-range-slider-track" ${track}><input class="hw-slider" type="range" ${input}><input class="hw-slider" type="range" ${input}></div></fieldset>`, '.hw-range-slider-track', 'input') as [Element, Element];
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`), fill = (element: Element, pseudo: string) => look.style(element, 'background-color', pseudo);

  it('[slider-ring] the focus ring lies around the thumb of both engines and not around the width', () => {
    for (const element of [slider('data-is="focus-visible"'), range('', undefined, 'data-is="focus-visible"')[1]]) {
      expect(look.style(element, 'outline-style')).toBe('none');
      for (const thumb of thumbs) expect(['outline-style', 'outline-width', 'outline-offset', 'outline-color'].map(property => look.style(element, property, thumb)), thumb).toEqual(['solid', '2px', 'calc(2px + 1px)', color('focus-contrast')]);
      expect(look.style(slider(), 'outline-style', thumbs[0])).toBe('');
    }
  });
  it('[slider-thumb] the thumb answers the pointer, and tells read-only and unavailable apart', () => {
    for (const thumb of thumbs) {
      const all = ['', 'data-is="hover"', 'data-is="hover active"', 'aria-readonly="true"', 'disabled'].map(more => fill(slider(more), thumb));
      expect(all, thumb).toEqual([color('primary'), color('primary-hover'), color('primary-active'), color('surface-hover'), color('on-disabled')]);
      // The pointer changes nothing that cannot be moved, and the hollow thumb has an edge that is seen.
      expect([fill(slider('aria-readonly="true" data-is="hover"'), thumb), fill(slider('disabled data-is="hover"'), thumb)], thumb).toEqual(all.slice(3));
    }
    expect(look.ratio(color('primary'))).toBeGreaterThanOrEqual(3); expect(look.style(slider('aria-readonly="true"'), '--_hw-slider-ring')).toBe(color('border-strong')); expect(look.ratio(color('border-strong'))).toBeGreaterThanOrEqual(3);
  });
  it('[slider-states] the track of a slider and of a range has one look for each state', () => {
    const part = (element: Element) => ['edge', 'fill', 'ring'].map(name => look.style(element, `--_hw-slider-${name}`));
    const single = ['aria-readonly="true"', 'disabled', 'aria-invalid="true"'].map(more => part(slider(more)));
    expect(single).toEqual([['', color('border-strong'), color('border-strong')], [color('border'), color('border'), color('on-disabled')], [color('danger'), '', color('danger')]]);
    expect([part(range('', 'data-joined="true" data-readonly="true"')[0]), part(range('disabled')[0]), part(range('aria-invalid="true"')[0])]).toEqual(single);
    // An error does not hide that nothing can be changed.
    expect(part(slider('disabled aria-invalid="true"'))).toEqual(single[1]); expect(part(range('disabled aria-invalid="true"')[0])).toEqual(single[1]);
  });
  it('[range-one-track] a script joins the two inputs on one track, and without one each keeps its own', () => {
    const [box, input] = range(); expect([look.style(input, '--_hw-slider-line'), look.style(input, 'pointer-events'), look.style(input, 'grid-area')]).toEqual(['none', 'none', '1 / 1']); expect(look.style(box, 'touch-action')).toBe('pan-y');
    for (const thumb of thumbs) { expect(look.style(range()[1], 'pointer-events', thumb)).toBe('auto'); expect(look.style(range('', 'data-joined="true" data-equal="true"')[1], 'pointer-events', thumb)).toBe(''); }
    const [, alone] = range('', ''); expect(look.style(alone, '--_hw-slider-line')).toContain('linear-gradient'); expect(look.style(alone, 'pointer-events')).toBe('');
  });
  it('[slider-parts] the value, the ends and the marks can be read, and a mark in the filled part is seen as one', () => {
    const [value, over, end, label] = show('<div class="hw-field" data-value-placement="label"><output class="hw-slider-value">5</output></div><div class="hw-field" data-value-placement="thumb"><output class="hw-slider-value">5</output></div><div class="hw-slider-limits"><span>0</span></div><div class="hw-slider-marks"><span class="hw-slider-mark"><span class="hw-slider-mark-label">Low</span></span></div>', 'output', '[data-value-placement="thumb"] > output', '.hw-slider-limits > span', '.hw-slider-mark-label');
    for (const text of [value!, end!, label!]) for (const surface of ['surface', 'canvas', 'surface-raised']) expect(look.ratio(look.style(text, 'color'), 'transparent', color(surface)), surface).toBeGreaterThanOrEqual(4.5);
    expect(look.ratio(look.style(over!, 'color'), look.style(over!, 'background-color'))).toBeGreaterThanOrEqual(4.5); expect(look.style(over!, 'pointer-events')).toBe('none');
    const [free, active] = show('<div class="hw-slider-marks"><span class="hw-slider-mark"></span><span class="hw-slider-mark" data-active="true"></span></div>', '.hw-slider-mark', '[data-active]').map(mark => fill(mark, '::before'));
    expect([free, active]).toEqual([color('border-strong'), color('primary')]); for (const tick of [free!, active!]) expect(look.ratio(tick)).toBeGreaterThanOrEqual(3);
  });
});

describe('the tokens of the application and forced colours', () => {
  it('[slider-ring] the ring takes its width and its distance from the two tokens, and in forced colours it is one of the system', () => {
    const brand = { '--hw-focus-width': '3px', '--hw-focus-offset': '4px' }, wide = palette('custom', 'light', [], brand), wideForced = palette('dga', 'light', ['(forced-colors: active)'], brand);
    for (const thumb of thumbs) expect(['outline-width', 'outline-offset'].map(property => wide.style(slider('data-is="focus-visible"'), property, thumb)), thumb).toEqual(['3px', 'calc(4px + 1px)']);
    expect(['outline-style', 'outline-width', 'outline-offset', 'outline-color'].map(property => wideForced.style(slider('data-is="focus-visible"'), property))).toEqual(['solid', '3px', '4px', 'Highlight']);
    for (const thumb of thumbs) expect(forced.style(range('', undefined, 'data-is="focus-visible"')[1], 'outline-color', thumb)).toBe('Highlight');
  });
  it('[slider-forced] the browser draws one slider itself, and a range its own track in the colours of the system', () => {
    expect([forced.style(slider(), 'appearance'), forced.style(range()[1], 'appearance')]).toEqual(['auto', 'none']); expect(['track', 'edge', 'fill'].map(part => forced.style(range()[0], `--_hw-slider-${part}`))).toEqual(['Canvas', 'CanvasText', 'Highlight']);
    expect(['edge', 'fill'].map(part => forced.style(range('disabled')[0], `--_hw-slider-${part}`))).toEqual(['GrayText', 'GrayText']); expect(forced.style(range('disabled', undefined, 'disabled')[1], '--_hw-slider-thumb')).toBe('GrayText');
    expect(forced.style(range('aria-invalid="true"')[0], 'outline-style')).toBe('dashed');
  });
});
