import { afterEach, describe, expect, it } from 'vitest';
import { sheet } from './cascade';
import { palette } from './look';

/* The look of the breadcrumb in every palette, computed from the sheets. tests/host/breadcrumb.spec.ts measures the rest in a browser. */

const themes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const show = (html: string, selector: string) => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
const trail = (state = '', root = '') => `<nav class="hw-breadcrumb" ${root}><a class="hw-breadcrumb-back" href="/services" ${state}>Services</a><ol><li><a href="/" ${state}>Home</a></li><li data-hw-more><button class="hw-breadcrumb-more" ${state}>…</button></li><li data-hw-middle><a href="/services">Services</a></li><li><span aria-current="page">Renewal</span></li></ol></nav>`;
const states = ['', 'data-is="hover"', 'data-is="hover active"', 'data-is="focus focus-visible"', 'data-is="hover active focus focus-visible"'];
afterEach(() => { document.body.innerHTML = ''; });

describe.each(themes.map(([theme, mode]) => [`${theme} ${mode}`, theme, mode] as const))('%s', (_, theme, mode) => {
  const look = palette(theme, mode), color = (name: string) => look.token(`color-${name}`);

  it('[breadcrumb-look] every state of a link, the current page and the button can be read, and the ring stands out', () => {
    for (const under of ['surface', 'canvas', 'surface-muted']) for (const state of states) {
      for (const selector of ['.hw-breadcrumb-back', 'li a', '.hw-breadcrumb-more']) {
        const part = show(trail(state), selector); expect(look.ratio(look.style(part, 'color'), look.style(part, 'background-color') || 'transparent', color(under)), `${selector} ${state} on ${under}`).toBeGreaterThanOrEqual(4.5);
        if (state.includes('focus')) expect(look.ratio(look.style(part, 'outline-color'), 'transparent', color(under)), `${selector} ${state} on ${under}`).toBeGreaterThanOrEqual(3);
      }
      expect(look.ratio(look.style(show(trail(), '[aria-current]'), 'color'), 'transparent', color(under))).toBeGreaterThanOrEqual(4.5);
    }
    expect(look.style(show(trail(), 'li a'), 'text-decoration-color')).toBe('transparent'); expect(look.style(show(trail('data-is="hover"'), 'li a'), 'text-decoration-color')).toBe(color('link-neutral-hover'));
  });

  // The dark neutral surface: an application sets --hw-on-color there, which the attribute reads from the token of the primary colour.
  it.each([['primary', 'on-primary'], ['inverse', 'on-inverse']])('[breadcrumb-on-color] on the %s colour everything takes %s in every state, and the ring too', (surface, words) => {
    const root = 'data-on-color="true"', under = color(surface), own = palette(theme, mode, [], { '--hw-color-on-primary': color(words) });
    for (const state of states) for (const selector of ['.hw-breadcrumb-back', 'li a', '.hw-breadcrumb-more', '[aria-current]']) {
      const part = show(trail(state, root), selector); expect(own.style(part, 'color'), `${selector} ${state}`).toBe(color(words)); expect(own.ratio(own.style(part, 'color'), 'transparent', under), `${selector} ${state}`).toBeGreaterThanOrEqual(4.5);
      if (state.includes('focus') && selector !== '[aria-current]') { expect(own.style(part, 'outline-color'), `${selector} ${state}`).toBe(color(words)); expect(own.ratio(own.style(part, 'outline-color'), 'transparent', under)).toBeGreaterThanOrEqual(3); }
    }
    expect(own.style(show(trail('', root), 'li + li'), 'color', '::before')).toBe(color(words)); expect(own.style(show(trail('', root), 'li a'), 'text-decoration-color')).toBe(color(words)); expect(own.style(show(trail('', root), 'li a'), 'text-decoration')).toBe('underline');
  });

  it('[breadcrumb-on-color] the button answers to the pointer in the tints of the coloured surface', () => {
    const fill = (state: string) => look.style(show(trail(state, 'data-on-color="true"'), '.hw-breadcrumb-more'), 'background-color'); expect([fill(''), fill('data-is="hover"'), fill('data-is="hover active"')]).toEqual(['transparent', 'rgb(0 0 0 / .08)', 'rgb(0 0 0 / .16)']);
    const plain = (state: string) => look.style(show(trail(state), '.hw-breadcrumb-more'), 'background-color'); expect([plain(''), plain('data-is="hover"'), plain('data-is="hover active"')]).toEqual(['transparent', color('surface-hover'), color('action-outline-active')]);
  });
});

it('[breadcrumb-on-color] a visited link has the colour of the others, and no rule asks for the attribute', () => {
  const css = sheet('breadcrumb.css'), body = (selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, prelude]) => prelude!.trim() === selector).map(([, , rule]) => /(?<![\w-])color:\s*([^;]+)/.exec(rule!)?.[1]);
  expect(body('.hw-breadcrumb a:visited')).toEqual(['var(--hw-on-color, var(--hw-color-link-neutral))']); expect(css).not.toContain('data-on-color');
});

/** What shows of a trail in a window of the given width: the link back, the first item, the button, the middle, the last item. */
const visible = (query: string[], root: string, markup = trail('', root)) => {
  const look = palette('dga', 'light', query); document.body.innerHTML = markup; const display = (selector: string) => { const found = document.querySelector(selector); return found ? look.style(found, 'display') : 'none'; };
  const list = display('ol') !== 'none'; return [display('.hw-breadcrumb-back') !== 'none' && 'back', list && 'first', list && display('[data-hw-more]') !== 'none' && 'more', list && display('[data-hw-middle]') !== 'none' && 'middle', list && 'last'].filter(Boolean).join(' ');
};
it('[breadcrumb-truncation] [breadcrumb-back-link] the width of the window alone decides which version shows', () => {
  const phone = ['(max-width: 47.999rem)'], medium = ['(min-width: 48rem) and (max-width: 63.999rem)'], wide: string[] = [], long = 'data-truncated="true"', top = (html: string) => html.replace(/<a class="hw-breadcrumb-back"[^>]*>.*?<\/a>/, '');
  expect([wide, medium, phone].map(query => visible(query, long))).toEqual(['first more last', 'first more last', 'back']); expect([wide, medium, phone].map(query => visible(query, ''))).toEqual(['first middle last', 'first more last', 'back']);
  // Without a page to go back to, a phone shows the trail as a wide window does.
  expect([visible(phone, long, top(trail('', long))), visible(phone, '', top(trail()))]).toEqual(['first more last', 'first middle last']);
  for (const query of [wide, medium]) expect(visible([...query, '(scripting: none)'], long)).toBe('first middle last'); expect(visible([...phone, '(scripting: none)'], long)).toBe('back');
});
