import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const themes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const palettes = themes.map(([theme, mode]) => palette(theme, mode));
const tones = ['neutral', 'primary', 'info', 'success', 'warning', 'danger'], variants = ['', 'soft', 'neutral', 'outline', 'inverted', 'ghost', 'dot'];
const badge = (tone: string, variant: string) => { document.body.innerHTML = `<span class="hw-badge" data-tone="${tone}"${variant && ` data-variant="${variant}"`}>Approved</span>`; return document.querySelector('.hw-badge')!; };
afterEach(() => { document.body.replaceChildren(); });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[BADGE-02] the words of every tone in every style stand out by 4.5:1, on a card and on the page', () => {
    for (const under of ['color-surface', 'color-canvas'].map(look.token)) for (const tone of tones) for (const variant of variants) {
      const element = badge(tone, variant), [text, fill] = [look.style(element, 'color'), look.style(element, 'background-color')];
      expect(look.ratio(text, fill, under), `${tone} ${variant || 'default'}: ${text} on ${fill} on ${under}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('[BADGE-03] the styles differ as the Platforms Code draws them: a grey ground, an edge, a filled ground, and nothing at all', () => {
    const draw = (tone: string, variant: string) => { const element = badge(tone, variant); return ['background-color', 'border-color', 'color'].map(property => look.style(element, property)); };
    const [soft, grey, outline, inverted, ghost] = ['soft', 'neutral', 'outline', 'inverted', 'ghost'].map(variant => draw('success', variant));
    expect(grey!.slice(0, 2)).toEqual(draw('neutral', 'soft').slice(0, 2)); expect(grey![2]).toBe(soft![2]);
    expect(outline).toEqual(['transparent', soft![2], soft![2]]); expect(ghost).toEqual(['transparent', 'transparent', soft![2]]);
    expect(inverted).toEqual([soft![2], soft![2], look.token('color-surface')]); expect(draw('primary', 'inverted')).toEqual([look.token('color-primary'), look.token('color-primary'), look.token('color-on-primary')]);
  });
});

it('[BADGE-04] forced colours give every style an edge', () => {
  const look = palette('dga', 'light', ['(forced-colors: active)']);
  for (const tone of tones) for (const variant of variants) { const element = badge(tone, variant); expect([look.style(element, 'border-color'), look.style(element, 'color'), look.style(element, 'background-color')], `${tone} ${variant}`).toEqual(['CanvasText', 'CanvasText', 'Canvas']); }
});
