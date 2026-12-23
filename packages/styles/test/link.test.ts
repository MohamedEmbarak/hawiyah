import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* A link on a coloured surface, in every state and palette. A state of the pointer or of the focus is data-is, see look.ts;
   tests/host/link-on-color.spec.ts looks at the same surfaces in a browser. */

const themes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const palettes = themes.map(([theme, mode]) => palette(theme, mode));
const show = (html: string, selector = '#link') => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
afterEach(() => { document.body.innerHTML = ''; });

/** The brand colour, a dark neutral surface that names the colour of its text, and the footer. */
const surfaces: Record<string, (inside: string) => string> = {
  primary: inside => `<div id="ground" data-on-color="true">${inside}</div>`,
  inverse: inside => `<div id="ground" style="--hw-on-color: var(--hw-color-on-inverse)">${inside}</div>`,
  footer: inside => `<footer id="ground" class="hw-portal-footer">${inside}</footer>`,
};
const link = (attributes = '', state = '') => `<a id="link" class="hw-link" href="/"${attributes} data-is="${state}">Services</a>`;
const variants = ['', ' data-variant="neutral"', ' data-variant="standalone"'], states = ['', 'hover', 'active', 'hover active', 'visited', 'visited hover', 'visited active', 'focus-visible'];

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`), dga = look.name.startsWith('dga');
  const grounds: Record<string, string> = { primary: color('primary'), inverse: color('inverse'), ...(dga ? { footer: color('footer') } : {}) };
  const words: Record<string, string> = { primary: color('on-primary'), inverse: color('on-inverse'), footer: color('on-footer') };
  /** The colour and the line of a link in one state. */
  const seen = (element: Element) => [look.style(element, 'color'), look.style(element, 'text-decoration')];

  it('[link-on-color] every state has the colour of the surface, and the pointer shows in the line', () => {
    for (const [surface, ground] of Object.entries(grounds)) for (const variant of variants) for (const state of states) {
      const element = show(surfaces[surface]!(link(variant, state))), note = `${surface}${variant} ${state}`, [text, line] = seen(element);
      expect(text, note).toBe(words[surface]); expect(look.ratio(text!, ground), note).toBeGreaterThanOrEqual(4.5);
      if (state.includes('hover')) expect(line, note).toBe(`underline 2px ${words[surface]}`);
      else if (variant) expect(line, note).toMatch(state.includes('active') ? /^(none|underline 2px #\w+)$/ : /^none$/);
      else expect([line, look.style(element, 'text-decoration-thickness')], note).toEqual(['underline', '1px']);
      if (state.includes('focus')) { expect(look.style(element, 'outline-color'), note).toBe(words[surface]); expect(look.style(element, 'outline-width'), note).toBe('2px'); }
    }
  });
  it('[link-on-color] an unavailable link has 60% of the colour, and the pointer changes nothing of it', () => {
    for (const surface of Object.keys(grounds)) for (const variant of variants) for (const state of states.slice(0, 7)) {
      const [text, line] = seen(show(surfaces[surface]!(link(`${variant} aria-disabled="true"`, state))));
      expect([text, line], `${surface}${variant} ${state}`).toEqual([`${words[surface]}99`, variant ? 'none' : 'underline 1px']);
    }
  });
  it('[link-on-color] the attribute stands on the link too, and "false" or a popup takes the colours back', () => {
    for (const variant of variants) for (const state of states) for (const extra of ['', ' aria-disabled="true"']) {
      const usual = seen(show(link(variant + extra, state))), note = `${variant}${extra} ${state}`;
      expect(seen(show(link(`${variant}${extra} data-on-color="true"`, state))), note).toEqual(seen(show(surfaces.primary!(link(variant + extra, state)))));
      if (!state) expect(usual[0], note).not.toBe(extra ? `${color('on-primary')}99` : words.primary);
      for (const inside of [`<div data-on-color="false">${link(variant + extra, state)}</div>`, link(`${variant}${extra} data-on-color="false"`, state), `<dialog class="hw-dialog" open>${link(variant + extra, state)}</dialog>`]) expect(seen(show(surfaces.primary!(inside))), note).toEqual(usual);
    }
  });
  it('[link-on-color] a link on the page keeps its own colours', () => {
    const colors = (variant: string) => ['', 'hover', 'active', 'visited'].map(state => look.style(show(link(variant, state)), 'color'));
    expect(colors('')).toEqual(['link', 'link-hover', 'link-active', 'link-visited'].map(color)); expect(colors(' data-variant="neutral"')).toEqual(['link-neutral', 'link-neutral-hover', 'link-neutral-active', 'link-neutral'].map(color));
    expect(look.style(show(link(' aria-disabled="true"')), 'color')).toBe(color('on-disabled')); expect(look.style(show(link('', 'focus-visible')), 'outline-color')).toBe(color('focus-contrast'));
    // The footer of the Hawiyah theme has the colour of the page, so its links are the usual ones.
    if (!dga) for (const text of ['', 'hover', 'active'].map(state => look.style(show(surfaces.footer!(link('', state))), 'color'))) { expect(text).not.toBe(words.primary); expect(look.ratio(text, color('canvas'))).toBeGreaterThanOrEqual(4.5); }
  });
});

it('[link-on-color] with system colours a link has those of the system on every surface', () => {
  const forced = palette('dga', 'light', ['(forced-colors: active)']);
  for (const surface of Object.values(surfaces)) for (const variant of variants) {
    const text = (state: string, extra = '') => forced.style(show(surface(link(variant + extra, state))), 'color');
    expect(['', 'hover', 'active', 'focus-visible', 'visited'].map(state => text(state)), variant).toEqual(['LinkText', 'LinkText', 'LinkText', 'LinkText', 'VisitedText']); expect([text('', ' aria-disabled="true"'), text('hover', ' aria-disabled="true"')], variant).toEqual(['GrayText', 'GrayText']);
    expect(forced.style(show(surface(link(variant, 'focus-visible'))), 'outline-color'), variant).toBe('Highlight');
  }
});
