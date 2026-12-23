import { afterEach, expect, it } from 'vitest';
import { cascade, sheet } from './cascade';
import { palette } from './look';

const alert = sheet('alert.css');
const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const [light] = palettes, touch = palette('dga', 'light', ['(pointer: coarse)']), print = palette('dga', 'light', ['print']);
const tones = ['neutral', 'info', 'success', 'warning', 'danger'], variants = ['', 'data-variant="outline"', 'data-variant="minimal"'];
const show = (attributes = '', text = '<p>Saved</p>', actions = '<div class="hw-alert-actions"></div>') => {
  document.body.innerHTML = `<div class="hw-alert" ${attributes}><span class="hw-icon hw-alert-icon" data-icon="alert-02"></span><div class="hw-alert-content"><div class="hw-alert-text"><p class="hw-alert-title">Title</p>${text}</div>${actions}</div><button class="hw-button hw-alert-dismiss" data-variant="ghost" data-size="md" aria-label="Close"><span class="hw-icon"></span></button></div>`;
  return (selector = '.hw-alert') => document.querySelector(selector)!;
};
afterEach(() => { document.body.replaceChildren(); });

it.each(palettes)('[ALERT-10] $name: text, links and the two icons keep their contrast on every tone and variant', ({ style, ratio, token }) => {
  for (const tone of tones) for (const variant of variants) for (const under of [token('color-surface'), token('color-canvas')]) {
    const at = show(`data-tone="${tone}" ${variant}`, `<a class="hw-link" id="rest">x</a>${['hover', 'active hover', 'focus-visible'].map((state, index) => `<a class="hw-link" id="link${index}" data-is="${state}">x</a>`).join('')}`), name = `${tone} ${variant} on ${under}`;
    const fill = style(at(), 'background-color'), text = (selector: string) => ratio(style(at(selector), 'color'), fill, under);
    for (const selector of ['.hw-alert', '.hw-alert-title', '#rest', '#link0', '#link1', '#link2']) expect(text(selector), `${name} ${selector}`).toBeGreaterThanOrEqual(4.5);
    for (const selector of ['.hw-alert-icon', '.hw-alert-dismiss']) expect(text(selector), `${name} ${selector}`).toBeGreaterThanOrEqual(3);
    expect(style(at('.hw-alert-icon'), 'color'), name).toBe(style(at(), 'color'));
  }
});
it.each(palettes)('[ALERT-10] $name: the edge is the same on every side, thin and calm around a filled message and in the colour of the tone around an outlined one', ({ style, token }) => {
  for (const tone of tones) {
    const filled = show(`data-tone="${tone}"`)(); expect(['border-width', 'border-style', 'border-radius'].map(property => style(filled, property))).toEqual(['1px', 'solid', token('radius-md')]);
    expect(style(filled, 'border-color'), tone).toMatch(/^#[\da-f]{6}$/); expect(style(filled, 'border-color'), tone).not.toBe(style(filled, 'color'));
    const outline = show(`data-tone="${tone}" data-variant="outline"`)(); expect(style(outline, 'border-color'), tone).toBe(style(outline, 'color'));
  }
  expect(alert).not.toMatch(/border-inline-start/); expect(style(show('data-variant="minimal"')(), 'border-width')).toBe('0');
});
it('[ALERT-11] a region that holds nothing takes no room, in the markup of Angular too', () => {
  const at = show('', '', '<div class="hw-alert-actions"></div>'); at('.hw-alert-title').textContent = '';
  for (const selector of ['.hw-alert-title', '.hw-alert-actions']) expect(cascade(alert, at(selector), 'display'), selector).toBe('none');
  at('.hw-alert-title').textContent = 'Title'; at('.hw-alert-actions').append('Undo'); expect(cascade(alert, at('.hw-alert-title'), 'display')).toBeUndefined(); expect(cascade(alert, at('.hw-alert-actions'), 'display')).toBe('flex');
  at('.hw-alert-actions').innerHTML = '<div hwAlertActions><button>Undo</button></div>'; expect(cascade(alert, at('.hw-alert-actions > div'), 'display')).toBe('contents');
});
it('[ALERT-12] the compact message has the small distances and icons, and every close button stays large enough for a finger', () => {
  const sizes = (attributes: string, look = light!) => { const at = show(attributes); return [look.style(at('.hw-alert-icon'), '--hw-icon-context-size'), look.style(at('.hw-alert-dismiss'), 'inline-size'), look.style(at('.hw-alert-dismiss'), 'block-size')]; };
  expect(sizes('')).toEqual(['1.25rem', '2.5rem', '2.5rem']); expect(sizes('data-size="sm"')).toEqual(['1rem', '2rem', '2rem']);
  for (const attributes of ['', 'data-size="sm"', 'data-placement="page" data-size="sm"']) expect(sizes(attributes, touch).slice(1), attributes).toEqual(['2.75rem', '2.75rem']);
  const small = show('data-size="sm"')(), space = (step: number) => light!.token(`space-${step}`); expect([light!.style(small, 'padding'), light!.style(small, 'padding-inline'), light!.style(small, 'gap'), light!.style(small, 'font-size')]).toEqual([space(2), space(3), space(2), light!.token('text-sm')]);
});
it('[ALERT-13] a page notice reaches both edges of the page: no corners and no lines at its sides, and a printed page shows no buttons', () => {
  for (const attributes of ['data-placement="page"', 'data-placement="page" data-size="sm"', 'data-placement="page" data-variant="outline"']) { const notice = show(attributes)(); expect([light!.style(notice, 'border-radius'), light!.style(notice, 'border-inline')], attributes).toEqual(['0', '0']); expect(light!.style(notice, 'padding-inline'), attributes).toContain(light!.token('content-gutter')); }
  const at = show('', '<p>Saved</p>', '<div class="hw-alert-actions"><button class="hw-button">Undo</button></div>');
  for (const selector of ['.hw-alert-actions', '.hw-alert-dismiss']) { expect(print.style(at(selector), 'display'), selector).toBe('none'); expect(light!.style(at(selector), 'display'), selector).not.toBe('none'); }
});
it.each(palettes)('[ALERT-14] $name: the notice of a trial has a badge and a link that can be read', ({ style, ratio, token }) => {
  document.body.innerHTML = '<div class="hw-alert" data-placement="page" data-tone="neutral" data-size="sm"><div class="hw-alert-content"><div class="hw-alert-text"><span class="hw-badge" data-tone="info">Beta</span> This service is new. <a class="hw-link" href="#">Tell us what you think</a></div></div></div>';
  const fill = style(document.querySelector('.hw-alert')!, 'background-color'), badge = document.querySelector('.hw-badge')!;
  expect(ratio(style(document.querySelector('.hw-link')!, 'color'), fill)).toBeGreaterThanOrEqual(4.5); expect(ratio(style(badge, 'color'), style(badge, 'background-color'), fill)).toBeGreaterThanOrEqual(4.5);
  // The strip can be told from the header below it by its line, not only by its fill.
  expect(style(document.querySelector('.hw-alert')!, 'border-width')).toBe('1px'); expect(token('color-surface')).not.toBe(style(document.querySelector('.hw-alert')!, 'border-color'));
});
