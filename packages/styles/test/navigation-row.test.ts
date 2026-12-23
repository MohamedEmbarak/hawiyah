import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* What a reader moves through a site with, in every state and palette: the rows that NavigationDrawer and SideNavigation
   share, the links of PortalHeader and SecondaryNav, and the back control of MobileTopBar. The pairs of the sheets are
   measured here; tests/host looks at them in a browser. A state of the pointer or of the focus is data-is, see look.ts. */

const themes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const palettes = themes.map(([theme, mode]) => palette(theme, mode));
const show = (html: string, selector: string) => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
afterEach(() => { document.body.innerHTML = ''; });

const states = ['', 'hover', 'active', 'hover active', 'focus-visible', 'hover active focus-visible'] as const;
/** A state shows one fill: the one of the press lies over that of the pointer. */
const fillOf = (state: string, rest: string, hover: string, pressed: string) => state.includes('active') ? pressed : state.includes('hover') ? hover : rest;
const drawer = (row: string, attributes = '') => `<dialog class="hw-drawer hw-navigation-drawer" open${attributes}><div class="hw-dialog-body"><nav class="hw-navigation-drawer-nav"><ul><li>${row}</li></ul></nav></div></dialog>`;
const rows = {
  link: (extra: string) => drawer(`<a id="row" class="hw-navigation-drawer-row" href="/"${extra}><span class="hw-navigation-drawer-copy"><span class="hw-navigation-drawer-label">Home</span><span class="hw-navigation-drawer-description">Open</span></span></a>`),
  action: (extra: string) => drawer(`<button id="row" type="button" class="hw-navigation-drawer-row"${extra}><span class="hw-navigation-drawer-copy"><span class="hw-navigation-drawer-label">Sign out</span><span class="hw-navigation-drawer-description">Here</span></span></button>`),
  group: (extra: string) => drawer(`<details class="hw-navigation-drawer-group" open><summary id="row" class="hw-navigation-drawer-row"${extra}><span class="hw-navigation-drawer-copy"><span class="hw-navigation-drawer-label">Guides</span><span class="hw-navigation-drawer-description">All</span></span></summary><ul></ul></details>`),
};
const nav = (inside: string) => `<header class="hw-portal-header"><nav><ul><li>${inside}</li></ul></nav></header>`;
const branch = (summary: string, inside = '', attributes = '') => nav(`<details class="hw-portal-branch"${attributes}><summary${summary}>Services</summary><div class="hw-portal-branch-panel">${inside}</div></details>`);

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`), panel = color('surface'), pressed = color('action-outline-active'), hover = color('surface-hover');
  const fill = (element: Element, pseudo = '') => look.style(element, 'background-color', pseudo);

  it('[nr-states] a row shows the pointer and the press, and its words stay readable', () => {
    for (const [kind, row] of Object.entries(rows)) for (const state of states) {
      const element = show(row(` data-is="${state}"`), '#row'), note = `${kind} ${state}`, text = look.style(element, 'color');
      expect(fill(element), note).toBe(fillOf(state, 'transparent', hover, pressed)); expect(text, note).toBe(color('text')); expect(look.style(element, 'cursor'), note).toBe('pointer');
      expect(look.ratio(text, fill(element)), note).toBeGreaterThanOrEqual(state.includes('active') ? 7.3 : 10.1);
      expect(look.ratio(look.style(element.querySelector('.hw-navigation-drawer-description')!, 'color'), fill(element)), note).toBeGreaterThanOrEqual(4.5);
      if (state) expect([look.style(element, 'outline-width'), look.style(element, 'outline-offset')], note).toEqual(state.includes('focus') ? ['2px', 'calc(-1 * 2px)'] : ['', '']);
      if (state.includes('focus')) { expect(look.style(element, 'outline-color'), note).toBe(color('focus-contrast')); expect(look.ratio(color('focus-contrast'), fill(element)), note).toBeGreaterThanOrEqual(3); }
    }
    expect(look.distance(hover)).toBeGreaterThan(3.9); expect(look.distance(pressed, hover)).toBeGreaterThan(3.9);
  });
  it('[nr-disabled] an unavailable row stays as it is under the pointer', () => {
    for (const tag of ['span', 'a', 'button']) for (const state of states.slice(0, 4)) {
      const element = show(drawer(`<${tag} id="row" class="hw-navigation-drawer-row" aria-disabled="true" data-is="${state}"><span class="hw-navigation-drawer-label">Archive</span></${tag}>`), '#row');
      expect([fill(element), look.style(element, 'color'), look.style(element, 'cursor'), look.style(element, 'opacity')], `${tag} ${state}`).toEqual(['transparent', color('on-disabled'), 'not-allowed', '']);
    }
  });
  it('[nr-current] the current page has a fill and a marker, and so has the closed group that hides it', () => {
    const current = (state: string) => show(rows.link(` aria-current="page" data-is="${state}"`), '#row');
    for (const state of states) {
      const element = current(state), under = fill(element);
      expect(under, state).toBe(fillOf(state, hover, hover, pressed)); expect(look.style(element, 'font-weight'), state).toBe('600');
      expect(look.ratio(look.style(element, 'color'), under), state).toBeGreaterThanOrEqual(state.includes('active') ? 7.3 : 10.1);
      expect(fill(element, '::before'), state).toBe(color('primary-text')); expect(look.ratio(color('primary-text'), under), state).toBeGreaterThanOrEqual(3);
    }
    const group = (attributes: string) => show(drawer(`<details class="hw-navigation-drawer-group"${attributes}><summary id="row" class="hw-navigation-drawer-row">Guides</summary></details>`), '#row');
    const marked = (element: Element) => [fill(element), fill(element, '::before')];
    expect(marked(group(' data-current="true"'))).toEqual([hover, color('primary-text')]);
    expect(marked(group(' data-current="true" open=""'))).toEqual(['transparent', '']); expect(marked(group(''))).toEqual(['transparent', '']);
  });
  it('[nr-grey] on a grey panel every row is still a step apart from it, with readable words and a marker', () => {
    const grey = color('surface-muted'), step = color('surface-muted-hover');
    const panels = { side: (row: string) => `<nav id="panel" class="hw-side-navigation hw-navigation-drawer-nav" data-surface="muted"><ul><li>${row}</li></ul></nav>`, dialog: (row: string) => drawer(row, ' id="panel" data-surface="muted"'), host: (row: string) => `<hw-navigation-drawer class="hw-navigation-drawer-host" data-surface="muted"><hw-drawer><dialog id="panel" class="hw-drawer" open><div class="hw-dialog-body"><nav class="hw-navigation-drawer-nav"><ul><li>${row}</li></ul></nav></div></dialog></hw-drawer></hw-navigation-drawer>` };
    expect(look.distance(step, grey)).toBeGreaterThan(2.5);
    for (const [name, inside] of Object.entries(panels)) for (const current of ['', ' aria-current="page"']) for (const state of states) {
      const row = show(inside(`<a id="row" class="hw-navigation-drawer-row" href="/"${current} data-is="${state}"><span class="hw-navigation-drawer-copy"><span class="hw-navigation-drawer-label">Home</span><span class="hw-navigation-drawer-description">Open</span></span></a>`), '#row'), note = `${name} ${current} ${state}`, back = fill(document.querySelector('#panel')!), under = fill(row);
      expect(back, note).toBe(grey); expect(under, note).toBe(fillOf(state, current ? step : 'transparent', step, pressed));
      expect(look.ratio(look.style(row, 'color'), under, back), note).toBeGreaterThanOrEqual(7); expect(look.ratio(look.style(row.querySelector('.hw-navigation-drawer-description')!, 'color'), under, back), note).toBeGreaterThanOrEqual(4.5);
      if (current) expect(look.ratio(fill(row, '::before'), under, back), note).toBeGreaterThanOrEqual(3);
      if (state.includes('focus')) expect(look.ratio(look.style(row, 'outline-color'), under, back), note).toBeGreaterThanOrEqual(3);
    }
    const heading = show('<nav class="hw-side-navigation hw-navigation-drawer-nav" data-surface="muted"><ul><li class="hw-navigation-section"><h2 class="hw-navigation-section-heading">Account</h2></li></ul></nav>', 'h2'); expect(look.ratio(look.style(heading, 'color'), grey)).toBeGreaterThanOrEqual(4.5);
    // Green words on the panel, such as a link in its header, have 4.5:1 too.
    const link = show('<nav class="hw-side-navigation" data-surface="muted"><div class="hw-side-navigation-header"><p id="green" style="">x</p></div></nav>', '#green'); expect(look.ratio(look.style(link, '--hw-color-primary-text'), grey)).toBeGreaterThanOrEqual(4.5);
    // The last choices of a grey drawer stand on white.
    for (const footer of ['<dialog class="hw-drawer hw-navigation-drawer" data-surface="muted" open><div class="hw-dialog-footer"></div></dialog>', '<hw-navigation-drawer class="hw-navigation-drawer-host" data-surface="muted"><hw-drawer><dialog class="hw-drawer" open><div class="hw-dialog-footer"></div></dialog></hw-drawer></hw-navigation-drawer>']) expect(fill(show(footer, '.hw-dialog-footer'))).toBe(panel);
  });
  it('[nr-badge] a badge is readable on a row, on the current one it is filled, and on an unavailable one it is grey', () => {
    const badge = (row: string) => { const element = show(drawer(row), '.hw-badge'); return [look.style(element, 'color'), fill(element)] as const; }, content = '<span class="hw-navigation-drawer-label">Requests</span><span class="hw-badge hw-navigation-badge" data-size="sm">3</span>';
    const rest = badge(`<a class="hw-navigation-drawer-row" href="/">${content}</a>`), current = badge(`<a class="hw-navigation-drawer-row" href="/" aria-current="page">${content}</a>`), closed = badge(`<details class="hw-navigation-drawer-group" data-current="true"><summary class="hw-navigation-drawer-row">${content}</summary></details>`);
    for (const [text, back] of [rest, current]) expect(look.ratio(text, back, hover)).toBeGreaterThanOrEqual(4.5);
    expect(current).toEqual([color('on-primary'), color('primary')]); expect(closed).toEqual(current); expect(rest).not.toEqual(current);
    expect(badge(`<span class="hw-navigation-drawer-row" aria-disabled="true">${content}</span>`)[0]).toBe(color('on-disabled'));
    // The header and the row of a section have the same badge.
    for (const html of [nav(`<a class="hw-link" href="/" aria-current="page">${content}</a>`), branch('', '', ' data-current="true"').replace('>Services<', `>${content}<`), `<nav class="hw-secondary-nav"><ul><li><a href="/" aria-current="page">${content}</a></li></ul></nav>`]) { const element = show(html, '.hw-badge'); expect([look.style(element, 'color'), fill(element)], html).toEqual(current); }
  });
  it('[nr-header] the links of the header, its branches and the links inside one react alike', () => {
    const link = (extra: string) => `<a id="item" class="hw-link" href="/"${extra}>Services</a>`, items: Record<string, (extra: string) => string> = { link: extra => nav(link(extra)), panel: extra => branch('', link(extra), ' open'), branch: extra => branch(` id="item"${extra}`) };
    for (const [kind, item] of Object.entries(items)) for (const state of [...states, 'visited', 'visited hover', 'visited active']) {
      const element = show(item(` data-is="${state}"`), '#item'), note = `${kind} ${state}`;
      expect(fill(element), note).toBe(fillOf(state, '', hover, pressed).replace('transparent', '')); expect(look.ratio(look.style(element, 'color'), fill(element) || 'transparent'), note).toBeGreaterThanOrEqual(state.includes('active') ? 7.3 : 10.1); expect(look.style(element, 'text-decoration'), note).toBe('none');
    }
    // The current one keeps a line under its words in the primary colour, which a deeper green follows under the pointer.
    for (const [kind, item] of Object.entries({ ...items, branch: (extra: string) => branch(` id="item"${extra.replace(' aria-current="page"', '')}`, '', ' data-current="true"') })) for (const state of states) {
      const element = show(item(` aria-current="page" data-is="${state}"`), '#item'), note = `${kind} ${state}`, under = fill(element) || 'transparent';
      expect(under, note).toBe(fillOf(state, 'transparent', hover, pressed)); expect(look.ratio(look.style(element, 'color'), under), note).toBeGreaterThanOrEqual(state.includes('active') ? 7.3 : 4.5);
      expect([look.style(element, 'text-decoration-color'), look.style(element, 'text-decoration-thickness')], note).toEqual([color('primary-text'), '2px']); expect(look.ratio(color('primary-text'), under), note).toBeGreaterThanOrEqual(3);
    }
  });
  it('[nr-secondary] the links of a section show the pointer, the press and the current page', () => {
    for (const current of ['', ' aria-current="page"']) for (const state of states) {
      const element = show(`<nav class="hw-secondary-nav"><ul><li><a href="/"${current} data-is="${state}">Requests</a></li></ul></nav>`, 'a'), note = `${current} ${state}`, under = fill(element) || 'transparent';
      expect(under, note).toBe(fillOf(state, 'transparent', hover, pressed)); expect(look.ratio(look.style(element, 'color'), under), note).toBeGreaterThanOrEqual(state.includes('active') ? 7.3 : 4.5);
      expect(fill(element, '::after'), note).toBe(current ? color('primary-text') : ''); expect(look.ratio(color('primary-text'), under), note).toBeGreaterThanOrEqual(3);
      if (state.includes('focus')) { expect([look.style(element, 'outline-color'), look.style(element, 'outline-offset')], note).toEqual([color('focus-contrast'), 'calc(-1 * 2px)']); expect(look.ratio(color('focus-contrast'), under), note).toBeGreaterThanOrEqual(3); }
    }
  });
  it('[nr-back] the back control of a top bar and the buttons at its ends show the pointer and the press alike', () => {
    const bar = (inside: string, side = 'leading') => `<header class="hw-mobile-top-bar"><div class="hw-mobile-top-bar-${side}">${inside}</div></header>`;
    for (const state of states) {
      const back = show(bar(`<a class="hw-mobile-top-bar-back" href="/" data-is="${state}">Back</a>`), 'a'), under = fill(back);
      expect(under, state).toBe(fillOf(state, 'transparent', hover, pressed)); expect(look.style(back, 'color'), state).toBe(color('text')); expect(look.ratio(color('text'), under), state).toBeGreaterThanOrEqual(state.includes('active') ? 7.3 : 10.1);
      for (const variant of ['', ' data-variant="ghost"', ' data-variant="primary"', ' data-variant="secondary"']) for (const side of ['leading', 'actions']) {
        const button = show(bar(`<button class="hw-button hw-icon-button"${variant} data-is="${state}">S</button>`, side), 'button'), note = `${variant} ${side} ${state}`;
        // The Hawiyah theme gives every button with the focus the fill of the pointer.
        expect(fill(button), note).toBe(state === 'focus-visible' && look.name.startsWith('hawiyah') ? hover : under); expect(look.ratio(look.style(button, 'color'), fill(button)), note).toBeGreaterThanOrEqual(7);
      }
    }
  });
});

describe('without a pointer, with system colours and with less motion', () => {
  const forced = palette('dga', 'light', ['(forced-colors: active)']), still = palette('dga', 'light', ['(prefers-reduced-motion: reduce)']);
  const current = rows.link(' aria-current="page"'), disabled = rows.link(' aria-disabled="true"');
  it('[nr-forced] the marker, the current page and an unavailable row keep a system colour, and so does the ring', () => {
    expect([forced.style(show(current, '#row'), 'color'), forced.style(show(current, '#row'), 'background-color', '::before')]).toEqual(['LinkText', 'LinkText']); expect(forced.style(show(disabled, '#row'), 'color')).toBe('GrayText');
    expect(forced.style(show(drawer('<details class="hw-navigation-drawer-group" data-current="true"><summary id="row" class="hw-navigation-drawer-row">Guides</summary></details>'), '#row'), 'background-color', '::before')).toBe('LinkText');
    for (const html of [rows.link(' data-is="focus-visible"'), rows.action(' data-is="focus-visible"'), rows.group(' data-is="focus-visible"')]) expect(forced.style(show(html, '#row'), 'outline-color')).toBe('Highlight');
    for (const html of ['<nav class="hw-secondary-nav"><ul><li><a id="row" href="/" data-is="focus-visible">Requests</a></li></ul></nav>', '<header class="hw-mobile-top-bar"><a id="row" class="hw-mobile-top-bar-back" href="/" data-is="focus-visible">Back</a></header>', branch(' id="row" data-is="focus-visible"')]) expect(forced.style(show(html, '#row'), 'outline-color'), html).toBe('Highlight');
  });
  it('[nr-motion] a fill fades in with the time of the theme, and at once for a reader who asks for less motion', () => {
    for (const html of [rows.link(''), rows.action(''), rows.group(''), nav('<a id="row" class="hw-link" href="/">Services</a>'), branch(' id="row"'), '<nav class="hw-secondary-nav"><ul><li><a id="row" href="/">Requests</a></li></ul></nav>', '<header class="hw-mobile-top-bar"><a id="row" class="hw-mobile-top-bar-back" href="/">Back</a></header>']) {
      expect(palettes[0]!.style(show(html, '#row'), 'transition'), html).toMatch(/^background-color 120ms /); expect(still.style(show(html, '#row'), 'transition'), html).toBe('none');
    }
  });
});

describe('the focus tokens of the application', () => {
  it('[nr-ring] every ring of the navigation and of the footer takes its width and its distance from the two tokens', () => {
    const wide = palette('custom', 'light', [], { '--hw-focus-width': '3px', '--hw-focus-offset': '4px' }), focus = ' data-is="focus-visible focus"';
    const ring = (html: string) => ['outline-width', 'outline-offset'].map(property => wide.style(show(html, '#row'), property));
    // A row that touches its neighbours has the ring inside its edge.
    for (const html of [rows.link(focus), rows.action(focus), rows.group(focus), `<nav class="hw-secondary-nav"><ul><li><a id="row" href="/"${focus}>Requests</a></li></ul></nav>`]) expect(ring(html), html).toEqual(['3px', 'calc(-1 * 3px)']);
    for (const html of [`<header class="hw-mobile-top-bar"><a id="row" class="hw-mobile-top-bar-back" href="/"${focus}>Back</a></header>`, `<footer class="hw-portal-footer"><nav class="hw-portal-footer-group"><a id="row" class="hw-link" href="/"${focus}>Privacy</a></nav></footer>`, `<footer class="hw-portal-footer"><button id="row"${focus}>Contact</button></footer>`,
      `<section class="hw-site-verification"><details><summary id="row"${focus}>How to know</summary></details></section>`, `<section class="hw-site-verification"><a id="row" class="hw-link" href="/"${focus}>Licence</a></section>`]) expect(ring(html), html).toEqual(['3px', '4px']);
  });
});

describe('the frame around the rows', () => {
  const wide = palette('dga', 'light'), folded = palette('dga', 'light', ['(scripting: enabled) and (max-width: 63.999rem)']), phone = palette('dga', 'light', ['(max-width: 47.999rem)']), tall = palette('dga', 'light', ['(max-width: 47.999rem)', '(max-width: 47.999rem) and (min-height: 30rem)']), paper = palette('dga', 'light', ['print']);
  const side = (attributes: string) => `<nav class="hw-side-navigation hw-navigation-drawer-nav"${attributes}><button class="hw-button hw-side-navigation-toggle" data-variant="secondary">Services</button><div class="hw-side-navigation-header">x</div><div class="hw-side-navigation-body"><ul></ul></div></nav>`;
  const places = (look: typeof wide, attributes: string) => ['.hw-side-navigation-toggle', '.hw-side-navigation-header', '.hw-side-navigation-body'].map(part => look.style(show(side(attributes), part), 'display') || 'block');
  it('[nr-fold] the list folds only below 64rem, only where a script runs, and only when it may', () => {
    expect(places(wide, ' data-collapsible="true" data-open="false"')).toEqual(['none', 'block', 'block']);
    expect(places(folded, ' data-collapsible="true" data-open="false"')).toEqual(['flex', 'none', 'none']); expect(places(folded, ' data-collapsible="true" data-open="true"')).toEqual(['flex', 'block', 'block']);
    expect(places(folded, '')).toEqual(['none', 'block', 'block']);
  });
  it('[nr-regions] a navigation that stays in view has a list that scrolls, and in a low window it scrolls as a whole', () => {
    const low = palette('dga', 'light', ['(min-width: 64rem)']), roomy = palette('dga', 'light', ['(min-width: 64rem)', '(min-width: 64rem) and (min-height: 30rem)']);
    const boxes = (look: typeof wide, attributes: string) => ['nav', '.hw-side-navigation-header', '.hw-side-navigation-body'].map(part => { const element = show(side(attributes), part); return [look.style(element, 'position'), look.style(element, 'display'), look.style(element, 'flex'), look.style(element, 'overflow-y')]; });
    expect(boxes(roomy, ' data-sticky="true"')).toEqual([['sticky', 'flex', '', 'auto'], ['', '', 'none', ''], ['', '', '0 1 auto', 'auto']]);
    expect(boxes(low, ' data-sticky="true"')).toEqual([['sticky', 'block', '', 'auto'], ['', '', '', ''], ['', '', '', '']]);
    for (const [look, attributes] of [[roomy, ''], [wide, ' data-sticky="true"']] as const) expect(boxes(look, attributes)).toEqual([['', 'block', '', ''], ['', '', '', ''], ['', '', '', '']]);
  });
  const row = (attributes = '') => `<nav class="hw-secondary-nav"${attributes}><ul><li><a href="/">Requests</a></li></ul></nav>`;
  it('[nr-overflow] a section has one row on a phone and more where there is room, unless it says which', () => {
    const wraps = (look: typeof wide, attributes?: string) => look.style(show(row(attributes), 'ul'), 'flex-wrap');
    expect([wraps(wide), wraps(phone)]).toEqual(['wrap', 'nowrap']); expect([wraps(wide, ' data-overflow="scroll"'), wraps(phone, ' data-overflow="scroll"')]).toEqual(['nowrap', 'nowrap']); expect([wraps(wide, ' data-overflow="wrap"'), wraps(phone, ' data-overflow="wrap"')]).toEqual(['wrap', 'wrap']);
    expect([wraps(wide, ' data-variant="mobile"'), wraps(phone, ' data-variant="mobile" data-overflow="wrap"')]).toEqual(['nowrap', 'nowrap']); expect(phone.style(show(row(), 'a'), 'white-space')).toBe('nowrap'); expect(phone.style(show(row(' data-overflow="wrap"'), 'a'), 'white-space')).toBe('normal');
  });
  it('[nr-placement] a bar stays at the lower edge of a phone, not in a low or a wide window, and not on paper', () => {
    const at = (look: typeof wide, attributes: string) => { const element = show(row(attributes), 'nav'); return [look.style(element, 'position'), look.style(element, 'inset-block-end'), look.style(element, 'display')]; }, bottom = ' data-variant="mobile" data-placement="bottom"';
    expect(at(tall, bottom)).toEqual(['sticky', '0', 'grid']); expect(at(phone, bottom)).toEqual(['', '', 'grid']); expect(at(wide, bottom)).toEqual(['', '', 'grid']); expect(at(paper, bottom)).toEqual(['', '', 'none']);
    expect(at(tall, ' data-variant="mobile"')).toEqual(['', '', 'grid']); expect(at(tall, ' data-placement="bottom"')).toEqual(['', '', 'grid']); expect(at(paper, ' data-variant="mobile"')).toEqual(['', '', 'grid']);
    // Room at the end of a page for the home bar of a phone, inside the bar.
    expect(tall.style(show(row(bottom), 'nav'), 'padding-block-end')).toBe('env(safe-area-inset-bottom, 0px)');
  });
});
