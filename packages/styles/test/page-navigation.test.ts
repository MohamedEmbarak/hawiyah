import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* The look of the links to the previous and the next page in every palette, computed from the sheets. tests/host/page-navigation.spec.ts measures their places in a browser. */

const themes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const link = (state = '', ground = '', title = ' <span class="hw-page-navigation-title">Fees</span>') => { document.body.innerHTML = `<div ${ground}><nav class="hw-page-navigation"><a class="hw-page-navigation-link" data-hw-next href="/fees" ${state}><span class="hw-icon"></span><span class="hw-page-navigation-direction">Next page</span>${title}</a></nav></div>`; const found = document.querySelector('a')!; return { link: found, icon: found.children[0]!, direction: found.children[1]!, title: found.children[2]! }; };
const states = ['', 'data-is="hover"', 'data-is="hover active"', 'data-is="focus focus-visible"', 'data-is="hover active focus focus-visible"'];
afterEach(() => { document.body.innerHTML = ''; });

describe.each(themes.map(([theme, mode]) => [`${theme} ${mode}`, theme, mode] as const))('%s', (_, theme, mode) => {
  const look = palette(theme, mode), color = (name: string) => look.token(`color-${name}`);

  it('[pagination-neighbour-titles] both texts can be read in every state, and the ring stands out', () => {
    for (const under of ['surface', 'canvas', 'surface-muted']) for (const state of states) {
      const parts = link(state), fill = look.style(parts.link, 'background-color') || 'transparent';
      for (const part of [parts.direction, parts.title]) expect(look.ratio(look.style(part, 'color'), fill, color(under)), `${part.className} ${state} on ${under}`).toBeGreaterThanOrEqual(4.5);
      if (state.includes('focus')) expect(look.ratio(look.style(parts.link, 'outline-color'), 'transparent', color(under)), `${state} on ${under}`).toBeGreaterThanOrEqual(3);
    }
    expect(['', 'data-is="hover"', 'data-is="hover active"'].map(state => look.style(link(state).link, 'background-color') || 'transparent')).toEqual(['transparent', color('surface-hover'), color('action-outline-active')]);
  });

  it('[pagination-neighbour-titles] on a coloured surface edge, texts and ring take its one colour, and the fills its tints', () => {
    for (const state of states) { const parts = link(state, 'data-on-color="true"'); for (const [part, property] of [[parts.link, 'border-color'], [parts.direction, 'color'], [parts.title, 'color'], ...(state.includes('focus') ? [[parts.link, 'outline-color'] as const] : [])] as const) expect(look.style(part, property), `${part.className} ${property} ${state}`).toBe(color('on-primary')); }
    expect(['', 'data-is="hover"', 'data-is="hover active"'].map(state => look.style(link(state, 'data-on-color="true"').link, 'background-color') || 'transparent')).toEqual(['transparent', 'rgb(0 0 0 / .08)', 'rgb(0 0 0 / .16)']);
  });

  it('[pagination-neighbour-titles] a direction without a title looks as a title does', () => {
    const font = (element: Element) => ['color', 'font-size', 'font-weight'].map(property => look.style(element, property)), titled = link(), title = font(titled.title); expect(font(titled.direction)).not.toEqual(title); expect(font(link('', '', '').direction)).toEqual(title);
  });
});
