import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* The look of the pagination in every palette, computed from the sheets. tests/host/pagination.spec.ts measures the layout in a browser. */

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const show = (html: string, selector: string) => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
const page = (attributes = '', element = 'button') => `<nav class="hw-pagination"><div class="hw-pagination-items"><${element} class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="3" ${attributes}>3</${element}></div></nav>`;
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);

  it('[look-n3] the mark of the current page stands out from what is under it by 3:1', () => {
    const current = show(page('aria-current="page"'), '.hw-pagination-item'), line = look.style(current, 'background-color', '::after');
    expect(line).toBe(color('primary-text'));
    for (const under of ['surface', 'canvas', 'surface-raised']) expect(look.ratio(line, 'transparent', color(under)), under).toBeGreaterThanOrEqual(3);
    // The hawiyah theme draws an edge around the number instead of the line.
    if (look.name.startsWith('hawiyah')) expect(look.style(current, 'border-color')).toBe(color('primary-text')); else expect(look.style(current, 'border-color')).toBe('transparent');
  });
});
