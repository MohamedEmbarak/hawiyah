import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* The list of sections of a page: its button on a small screen, its rows and its rings. */

/** The widths at which a list that does not stick can fold, and only where scripts run. */
const small = '(scripting: enabled) and (max-width: 1199.98px)';
const seen = 3.9;
const show = (attributes = '', heading = true) => {
  const button = '<button type="button" class="hw-content-nav-toggle" aria-expanded="false" aria-controls="list">On this page<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></button>';
  document.body.innerHTML = `<nav class="hw-content-nav" aria-label="On this page" ${attributes}>${heading ? `<h2 class="hw-content-nav-heading"><span class="hw-content-nav-title">On this page</span>${button}</h2>` : button}<ul class="hw-content-nav-list" id="list"><li><a class="hw-content-nav-link" href="#one" aria-current="location"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">One</span></a></li></ul></nav>`;
  return (selector: string) => document.querySelector(selector)!;
};
afterEach(() => { document.body.innerHTML = ''; });

describe('[content-navigation-collapsed] the folded list', () => {
  const page = palette('dga', 'light'), phone = palette('dga', 'light', [small]);
  /** The title, the button and the list, as they are displayed. */
  const shown = (look: typeof page, attributes: string, heading = true) => { const get = show(attributes, heading); return ['.hw-content-nav-title', '.hw-content-nav-toggle', '.hw-content-nav-list'].filter(selector => get(selector) && look.style(get(selector), 'display') !== 'none'); };
  it('shows the button in place of the title below 1200px, and hides the list there alone', () => {
    const folded = 'data-collapsible="true" data-open="false"', open = 'data-collapsible="true" data-open="true"';
    expect(shown(phone, folded)).toEqual(['.hw-content-nav-toggle']); expect(shown(phone, open)).toEqual(['.hw-content-nav-toggle', '.hw-content-nav-list']); expect(shown(phone, folded, false)).toEqual(['.hw-content-nav-toggle']);
    // Wide, or without a script: the title and the whole list, also under data-open="false".
    expect(shown(page, folded)).toEqual(['.hw-content-nav-title', '.hw-content-nav-list']); expect(shown(page, folded, false)).toEqual(['.hw-content-nav-list']);
  });
  it('leaves a list alone that is not collapsible', () => { expect(shown(phone, '')).toEqual(['.hw-content-nav-title', '.hw-content-nav-list']); expect(shown(phone, 'data-open="false"')).toEqual(['.hw-content-nav-title', '.hw-content-nav-list']); });
});

describe.each([palette('dga', 'light', [small]), palette('dga', 'dark', [small]), palette('hawiyah', 'light', [small]), palette('hawiyah', 'dark', [small])].map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);
  const toggle = (state = '') => { const button = show('data-collapsible="true" data-open="false"')('.hw-content-nav-toggle'); if (state) button.setAttribute('data-is', state); return button; };
  it('[content-navigation-collapsed] the button is a target of 44px that shows the pointer and a press', () => {
    expect([look.style(toggle(), 'min-block-size'), look.style(toggle(), 'inline-size')]).toEqual(['2.75rem', '100%']);
    const fills = ['', 'hover', 'hover active', 'hover active focus focus-visible'].map(state => look.style(toggle(state), 'background-color')); expect(fills).toEqual([color('surface'), color('surface-hover'), color('action-outline-active'), color('action-outline-active')]);
    for (const fill of fills) expect(look.ratio(look.style(toggle(), 'color'), fill)).toBeGreaterThanOrEqual(7); expect(look.distance(fills[1]!, fills[0])).toBeGreaterThanOrEqual(seen);
  });
  it('the rings have the width and the distance of their tokens, inside the edge of rows that touch', () => {
    const ring = (element: Element) => ['outline-style', 'outline-width', 'outline-offset', 'outline-color'].map(name => look.style(element, name)); expect(ring(toggle('focus focus-visible'))).toEqual(['solid', '2px', '2px', color('focus-contrast')]);
    const link = show()('.hw-content-nav-link'); link.setAttribute('data-is', 'focus focus-visible'); expect(ring(link)).toEqual(['solid', '2px', 'calc(-1 * 2px)', color('focus-contrast')]);
  });
  it('the line of the current section is the green of the text', () => { const marker = show()('.hw-content-nav-marker'); expect(look.style(marker, 'background-color')).toBe(color('primary-text')); expect(look.ratio(look.style(marker, 'background-color'))).toBeGreaterThanOrEqual(3); });
});
