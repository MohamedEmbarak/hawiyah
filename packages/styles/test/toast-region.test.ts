import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const tones = ['neutral', 'info', 'success', 'warning', 'danger'] as const;
const palettes = (['dga', 'hawiyah', 'custom'] as const).flatMap(theme => (['light', 'dark'] as const).map(mode => palette(theme, mode)));
afterEach(() => { document.body.innerHTML = ''; });
const toast = (region: string, tone: string) => {
  document.body.innerHTML = `<section class="hw-toast-region" ${region}><div data-hw-live="polite"><article class="hw-toast" data-hw-toast="a" data-tone="${tone}"><span class="hw-icon hw-toast-icon" data-icon="information-circle" aria-hidden="true"></span><div class="hw-toast-content"><strong>Title</strong><p>Text</p></div></article></div></section>`;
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

describe('the default message', () => {
  it('[TOAST-ICON-03] has one line on all sides; its icon alone has the colour of the tone', () => {
    const token = { neutral: 'color-text-muted', info: 'color-info', success: 'color-success', warning: 'color-warning', danger: 'color-danger' };
    for (const look of palettes) for (const tone of tones) for (const variant of ['', 'data-variant="inline"']) {
      const message = toast(variant, tone), icon = message.querySelector('.hw-toast-icon')!, name = `${look.name} ${tone} ${variant}`;
      expect(look.style(message, 'border-color'), name).toBe(look.token('color-border')); expect(look.style(message, 'border-inline-start-color'), name).toBe('');
      expect(look.style(icon, 'color'), name).toBe(look.token(token[tone])); expect(look.ratio(look.style(icon, 'color'), look.style(message, 'background-color')), name).toBeGreaterThanOrEqual(3);
    }
  });
  it('[TOAST-ICON-04] the dismiss button is quieter than the text and readable', () => {
    for (const look of palettes) {
      const message = toast('', 'info'); message.insertAdjacentHTML('beforeend', '<button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-size="md" data-hw-dismiss></button>');
      const button = message.querySelector('button')!; expect(look.style(button, 'color'), look.name).toBe(look.token('color-text-muted')); expect(look.ratio(look.style(button, 'color'), look.style(message, 'background-color')), look.name).toBeGreaterThanOrEqual(4.5);
    }
  });
});
