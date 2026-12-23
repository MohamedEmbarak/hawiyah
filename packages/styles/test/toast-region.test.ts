import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const tones = ['neutral', 'info', 'success', 'warning', 'danger'] as const;
const palettes = (['dga', 'hawiyah', 'custom'] as const).flatMap(theme => (['light', 'dark'] as const).map(mode => palette(theme, mode)));
afterEach(() => { document.body.innerHTML = ''; });
const toast = (region: string, tone: string) => {
  document.body.innerHTML = `<section class="hw-toast-region" ${region}><div data-hw-live="polite"><article class="hw-toast" data-hw-toast="a" data-tone="${tone}"><span class="hw-toast-icon" aria-hidden="true"></span><div class="hw-toast-content"><strong>Title</strong><p>Text</p></div></article></div></section>`;
  return document.querySelector<HTMLElement>('.hw-toast')!;
};

describe('the banner', () => {
  it('[LOOK-N1] is solid in every palette, so nothing of the page shows through its text', () => {
    for (const look of palettes) for (const tone of tones) {
      const banner = toast('data-variant="banner"', tone), name = `${look.name} ${tone}`;
      const surface = look.token('color-surface'), tint = /^linear-gradient\((#[\da-f]+) 0 0\)$/i.exec(look.style(banner, 'background-image'))?.[1];
      expect(look.style(banner, 'background-color'), name).toBe(surface); expect(surface, name).toMatch(/^#[\da-f]{6}$/i); expect(tint, name).toBeDefined();
      for (const part of ['strong', 'p']) expect(look.ratio(look.style(banner.querySelector(part)!, 'color'), tint, surface), `${name} ${part}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
