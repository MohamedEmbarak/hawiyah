import { afterEach, describe, expect, it } from 'vitest';
import { layoutBreakpoints, layoutItemStyles, layoutStyles, type LayoutProps, type Responsive } from '../../core/src/layout';
import { cascade, list, sheet, sheets, specificity } from './cascade';
import { palette } from './look';

/* layout.css, app-shell.css and page-header.css: the steps, the boundaries and what stands between the children. The sizes
   are measured in browsers by tests/host/layout.spec.ts. */
const layout = sheet('layout.css'), all = sheets.map(sheet).join('\n');
const outside = ':where(:not([data-hw-query-container] *))';
const blocks = (at: string) => [...layout.matchAll(new RegExp(String.raw`@${at} ([^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}`, 'g'))].map(([, query, body]) => ({ query: query!.trim(), body: body! }));
const rules = (body: string) => [...body.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(([, selector, declarations]) => ({ selector: selector!.trim().replace(/\s+/g, ' '), declarations: declarations!.trim().replace(/\s+/g, ' ') }));
const widths = Object.entries(layoutBreakpoints);
/** The rule that resets the options of a layout. */
const boundary = rules(layout.replace(/@(?:media|container) [^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '')).find(rule => rule.declarations.startsWith('--hw-layout-gap: var(--hw-gap'))!;
const classes = [...boundary.selector.matchAll(/\.(hw-[a-z-]+)/g)].map(match => match[1]!);
afterEach(() => { document.body.innerHTML = ''; });
const show = (html: string, selector = '#x') => { document.body.innerHTML = html; return document.querySelector(selector)!; };

describe('steps', () => {
  const media = blocks('media').filter(({ query }) => query.includes('min-width')), container = blocks('container');
  it('[LAYOUT-64] counts the width of the window outside a query container and the same steps of the container inside it', () => {
    const queries = widths.flatMap(([, width]) => [`(min-width: ${width})`, `not (min-width: ${width})`]);
    expect(container.map(({ query }) => query)).toEqual(queries.map(query => `hw-layout ${query}`));
    expect(media.map(({ query }) => query)).toEqual(queries.map(query => query.replace('not ', 'not all and ')));
    for (const [index, { query, body }] of media.entries()) {
      const window = rules(body), inside = rules(container[index]!.body);
      expect(window.length, query).toBeGreaterThan(1);
      // Every rule of the window leaves out what stands in a container, and is the same rule otherwise.
      for (const { selector } of window) expect(selector.split(outside), `${query} ${selector}`).toHaveLength(2);
      expect(window.map(rule => ({ ...rule, selector: rule.selector.replace(outside, '') })), query).toEqual(inside);
    }
  });
  it('[LAYOUT-64] asks no child for the width of its parent, because the parent can be the container', () => {
    for (const { query, body } of container) for (const { selector, declarations } of rules(body)) {
      const combined = /[>~+]| (?!\*$)/.test(selector.replace(/\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, ''));
      // The one exception hands a line to a sibling, and every sibling has the same container.
      if (combined) expect(`${selector} { ${declarations} }`, query).toMatch(/> \[data-hw-hide-(?:below|from)='\w+'\][^>]* ~ \* \{ --_hw-line: ''; \}$/);
    }
  });
  it('[LAYOUT-61] resets at each layout every value that an adapter can write, so a nested layout starts with its own', () => {
    const steps = <T,>(value: T): Responsive<T> => ({ base: value, sm: value, md: value, lg: value, xl: value });
    const props: LayoutProps = { gap: steps(1), rowGap: steps(1), columnGap: steps(1), padding: steps(1), paddingBlock: steps(1), paddingInline: steps(1), direction: steps('row'), align: steps('end'), justify: steps('end'), wrap: steps(true), columns: steps(2), sidebarWidth: '1rem', maxWidth: '1rem', ratio: 1 };
    const written = [...Object.keys(layoutStyles(props)), ...Object.keys(layoutStyles({ minItemWidth: '1rem' }))];
    const reset = (declarations: string) => [...declarations.matchAll(/(?:^|; )(--hw-[a-z-]+): /g)].map(match => match[1]!);
    const lines = rules(layout).find(rule => rule.declarations.startsWith('--hw-layout-row: 0'))!;
    const names = [...new Set(written)];
    expect(names.length).toBeGreaterThan(50);
    expect(names.filter(name => !reset(boundary.declarations).includes(name) && !reset(lines.declarations).includes(name))).toEqual([]);
    const item = rules(layout).find(rule => rule.selector === ':where(.hw-grid-item)')!;
    expect(Object.keys(layoutItemStyles({ span: steps(2) })).filter(name => !reset(item.declarations).includes(name))).toEqual([]);
    // Without weight: a class of the application or the style of an adapter wins.
    expect(specificity(boundary.selector)).toBe(0); expect(specificity(item.selector)).toBe(0);
  });
  it('[LAYOUT-61] stands for AppShell and PageHeader too, whose sheets repeat nothing of it', () => {
    expect(classes).toEqual(expect.arrayContaining(['hw-app-shell', 'hw-page-header', 'hw-stack', 'hw-section']));
    for (const name of ['app-shell.css', 'page-header.css']) expect(sheet(name), name).not.toMatch(/--hw-layout-[a-z-]+-(?:sm|md|lg|xl)\b/);
  });
  it('[LAYOUT-34] reads align, justify and wrap with their steps everywhere', () => {
    const read = `${layout}\n${sheet('app-shell.css')}\n${sheet('page-header.css')}`.match(/(?:align-items|justify-content|flex-wrap|flex-direction): var\(--hw-layout-[^)]*\)/g)!;
    expect(read.length).toBeGreaterThan(10);
    expect(read.filter(value => !value.includes('--hw-layout-current-'))).toEqual([]);
  });
});

describe('children', () => {
  it('[LAYOUT-65] takes the margins of the browser from a child of a layout, and lets a class of the application win', () => {
    for (const name of ['stack', 'inline', 'grid', 'columns', 'center']) for (const tag of ['p', 'h2', 'ul', 'dl', 'hr', 'figure', 'blockquote']) expect(cascade(layout, show(`<div class="hw-${name}"><${tag} id="x"></${tag}></div>`), 'margin-block'), `${name} > ${tag}`).toBe('0');
    expect(cascade(`${layout} .note { margin-block: 1rem; }`, show('<div class="hw-stack"><p id="x" class="note"></p></div>'), 'margin-block')).toBe('1rem');
    expect(cascade(layout, show('<div class="hw-stack"><div><p id="x"></p></div></div>'), 'margin-block')).toBeUndefined();
    const section = '<section class="hw-section"><h2></h2><p></p><p></p></section>';
    expect(['h2', 'p', 'p:last-child'].map(child => ['margin-block-start', 'margin-block-end'].map(property => cascade(layout, show(section, child), property)))).toEqual([['0', undefined], [undefined, undefined], [undefined, '0']]);
  });
  it('[LAYOUT-32] takes the marker, the space and the frame of the browser from a list and a group of fields', () => {
    const look = (tag: string, name: string) => ['list-style', 'margin', 'border', 'min-inline-size'].map(property => cascade(layout, show(`<${tag} id="x" class="${name}"></${tag}>`), property));
    for (const name of ['hw-stack', 'hw-grid', 'hw-inline', 'hw-grid-item']) { expect(look('ul', name), name).toEqual(['none', '0', undefined, '0']); expect(look('ol', name), name).toEqual(['none', '0', undefined, '0']); expect(look('fieldset', name), name).toEqual([undefined, '0', '0', '0']); expect(look('div', name), name).toEqual([undefined, undefined, undefined, '0']); }
    // The padding of a layout comes later in the sheet than the reset of the list.
    expect(cascade(layout, show('<ul id="x" class="hw-stack"></ul>'), 'padding')).toBe('var(--_hw-layout-padding)'); expect(cascade(layout, show('<ul id="x" class="hw-grid-item"></ul>'), 'padding')).toBe('0');
  });
  it('[LAYOUT-62] draws a line before each child that stands after a visible one', () => {
    const line = (html: string, media: string[] = []) => cascade(layout, show(html), '--_hw-line', media);
    expect(line('<div class="hw-stack" data-dividers="true"><p id="x"></p><p></p></div>')).toBe('none');
    expect(line('<div class="hw-stack" data-dividers="true"><p></p><p id="x"></p></div>')).toBe("''");
    expect(line('<div class="hw-inline" data-dividers="true"><p hidden></p><p id="x"></p></div>')).toBe('none');
    expect(line('<div class="hw-inline" data-dividers="true"><p></p><p hidden></p><p id="x"></p></div>')).toBe("''");
    // A child that is hidden by width counts where it is on the page.
    const below = '<div class="hw-stack" data-dividers="true"><p data-hw-hide-below="md"></p><p id="x"></p></div>', from = below.replace('below', 'from');
    expect(line(below)).toBe('none'); expect(line(below, ['(min-width: 48rem)'])).toBe("''");
    expect(line(from)).toBe('none'); expect(line(from, ['not all and (min-width: 48rem)'])).toBe("''");
    const inside = (html: string) => `<div data-hw-query-container>${html}</div>`;
    expect(line(inside(below), ['(min-width: 48rem)'])).toBe('none'); expect(line(inside(below), ['hw-layout (min-width: 48rem)'])).toBe("''");
    // The line inside a child belongs to that child.
    expect(line('<div class="hw-stack" data-dividers="true"><p></p><div class="hw-inline" data-dividers="true"><p id="x"></p></div></div>')).toBe('none');
    expect(line('<div class="hw-stack"><p></p><p id="x"></p></div>')).toBeUndefined();
  });
  it('[LAYOUT-62] gives a box to every host of Angular that has none, because the line stands on the host', () => {
    const without = rules(all).filter(rule => rule.selector.startsWith(':where(hw-') && rule.declarations === 'display: contents;').flatMap(rule => list(/^:where\(([^)]*)\)/.exec(rule.selector)![1]!));
    expect(without.length).toBeGreaterThan(1);
    for (const host of without) { expect(cascade(all, show(`<div class="hw-stack" data-dividers="true"><${host} id="x"></${host}></div>`), 'display'), host).toBe('block'); expect(cascade(all, show(`<div class="hw-stack"><${host} id="x"></${host}></div>`), 'display'), host).toBe('contents'); }
  });
});

describe('hiding by width', () => {
  it('[LAYOUT-63] hides an element of any kind for everybody, whatever its own display is', () => {
    const queries = widths.map(([, width]) => `(min-width: ${width})`);
    const shown = (html: string, media: string[]) => cascade(layout, show(html), 'display', media) !== 'none !important';
    for (const [index, [step]] of widths.entries()) {
      const wide = queries.slice(0, index + 1), narrow = queries.slice(index).map(query => `not all and ${query}`);
      for (const tag of ['p', 'div', 'nav']) {
        expect([shown(`<${tag} id="x" data-hw-hide-below="${step}"></${tag}>`, wide), shown(`<${tag} id="x" data-hw-hide-below="${step}"></${tag}>`, narrow)], step).toEqual([true, false]);
        expect([shown(`<${tag} id="x" data-hw-hide-from="${step}"></${tag}>`, wide), shown(`<${tag} id="x" data-hw-hide-from="${step}"></${tag}>`, narrow)], step).toEqual([false, true]);
      }
    }
  });
});

describe('tones of a section', () => {
  it.each((['dga', 'hawiyah'] as const).flatMap(theme => (['light', 'dark'] as const).map(mode => [`${theme} ${mode}`, palette(theme, mode)] as const)))('[LAYOUT-66] %s: text is no link in the brand tone, and the muted tone differs from what is around it', (name, look) => {
    const parts = (tone: string) => ({ section: show(`<section id="x" class="hw-section" data-tone="${tone}"><h2 id="title"></h2><div class="hw-stack"><h3 id="inner"></h3></div><p id="text"></p><article class="hw-card"><div class="hw-card-header"><h3 id="card"></h3></div></article></section>`), title: document.querySelector('#title')!, inner: document.querySelector('#inner')!, text: document.querySelector('#text')!, card: document.querySelector('#card')! });
    const brand = parts('brand'), fill = look.style(brand.section, 'background-color');
    expect(fill).toBe(look.token('color-primary-subtle'));
    expect(look.style(brand.text, 'color')).toBe(look.token('color-text')); expect(look.ratio(look.style(brand.text, 'color'), fill)).toBeGreaterThanOrEqual(7);
    for (const heading of [brand.title, brand.inner]) { expect(look.style(heading, 'color')).toBe(look.token('color-link')); expect(look.ratio(look.style(heading, 'color'), fill)).toBeGreaterThanOrEqual(4.5); }
    expect(look.style(brand.card, 'color')).toBe(look.token('color-card-text'));
    const muted = parts('muted'), quiet = look.token('color-surface-hover');
    // The token surface-subtle is the hover step of the surface.
    expect(look.style(muted.section, 'background-color')).toBe('var(--hw-color-surface-hover)');
    for (const element of [muted.title, muted.inner, muted.text]) { expect(look.style(element, 'color')).toBe(look.token('color-text')); expect(look.ratio(look.style(element, 'color'), quiet)).toBeGreaterThanOrEqual(7); }
    if (name.endsWith('dark')) for (const around of ['color-surface', 'color-canvas']) expect(look.ratio(quiet, look.token(around)), around).toBeGreaterThan(1.2);
  });
});
