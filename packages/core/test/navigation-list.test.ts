import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkNavigationActions, followNavigationGroups, getNavigationGroups, getOpenNavigationGroups, isNavigationCurrentShown, toggleNavigationGroup } from '../src/navigation-groups.js';
import { getNavigationCurrentId, getNavigationEntries, getNavigationGroupEntries, getNavigationItemKind, hasExternalLink, isNavigationGroupCurrent, isNavigationGroupOpen, isNavigationLinkCurrent, revealNavigationCurrent, revealNavigationRow, type NavigationItem, type NavigationLinkItem } from '../src/navigation-list.js';
import { resetTextWarnings } from '../src/text.js';

const page = (id: string, extra: Partial<NavigationLinkItem> = {}): NavigationLinkItem => ({ id, label: id, href: `/${id}`, ...extra });
const group = (id: string, children: readonly NavigationItem[], extra: Partial<NavigationLinkItem> = {}): NavigationLinkItem => ({ id, label: id, children, ...extra });
const section = (id: string, children: readonly NavigationItem[], label = id): NavigationItem => ({ type: 'section', id, label, children });
const action = (id: string, disabled?: boolean): NavigationItem => ({ type: 'action', id, label: id, disabled });
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { warn.mockRestore(); document.body.replaceChildren(); });

describe('navigation list rules', () => {
  it('chooses how an entry is rendered: section, disabled, action, group, link, then text', () => {
    expect(getNavigationItemKind(section('s', [page('a')]))).toBe('section'); expect(getNavigationItemKind(action('a'))).toBe('action'); expect(getNavigationItemKind(action('a', true))).toBe('disabled');
    expect(getNavigationItemKind(page('a', { disabled: true, children: [page('b')] }))).toBe('disabled');
    expect(getNavigationItemKind(page('a', { children: [page('b')] }))).toBe('group');
    expect(getNavigationItemKind(page('a', { children: [] }))).toBe('link');
    expect(getNavigationItemKind({ id: 'a', label: 'a' })).toBe('text');
  });
  it('repeats a group with its own href as the first link, under an unused id', () => {
    const group = page('forms', { current: true, expanded: true, children: [page('select'), page('forms-page')] });
    const entries = getNavigationGroupEntries(group);
    expect(entries.map(item => item.id)).toEqual(['forms-page-page', 'select', 'forms-page']);
    expect(entries[0]).toMatchObject({ href: '/forms', current: true, children: undefined, expanded: undefined });
    const plain: NavigationItem = { id: 'forms', label: 'Forms', children: [page('select')] };
    expect(getNavigationGroupEntries(plain)).toBe(plain.type === undefined && plain.children); expect(getNavigationGroupEntries(page('leaf'))).toEqual([{ ...page('leaf'), id: 'leaf-page', children: undefined, expanded: undefined }]);
  });
  it('[nl-external] finds a link that leaves the site in a list, in its groups and in a branch', () => {
    const near = { label: 'a', href: '/a' }, far = { label: 'b', href: 'https://example.test', external: true };
    for (const list of [[far], [near, far], [{ title: 'g', links: [near, far] }], [{ label: 'x', groups: [{ title: 'g', links: [near] }, { title: 'h', links: [far] }] }]]) expect(hasExternalLink(list), JSON.stringify(list)).toBe(true);
    for (const list of [undefined, [], [near], [{ ...far, external: false }], [{ title: 'g', links: [near] }], [{ label: 'x', groups: [{ title: 'g', links: [] }] }]]) expect(hasExternalLink(list), JSON.stringify(list)).toBe(false);
  });
  it('opens a group when expanded is true or a rendered link inside it is the current page', () => {
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', children: [page('a')] })).toBe(false);
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', expanded: true, children: [page('a')] })).toBe(true);
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', expanded: false, children: [page('a', { current: true })] })).toBe(true);
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', children: [{ id: 'h', label: 'h', children: [page('a', { current: true })] }] })).toBe(true);
    expect(isNavigationGroupOpen(page('g', { current: true, children: [page('a')] }))).toBe(true);
    // Entries that are not rendered as a current link do not open their group.
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', current: true, children: [page('a')] })).toBe(false);
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', children: [page('a', { current: true, disabled: true })] })).toBe(false);
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', children: [{ id: 'a', label: 'a', current: true }] })).toBe(false);
    expect(isNavigationGroupOpen({ id: 'g', label: 'g', children: [{ id: 'h', label: 'h', disabled: true, children: [page('a', { current: true })] }] })).toBe(false);
  });
  it('finds the first current link in document order', () => {
    expect(getNavigationCurrentId([])).toBe(''); expect(getNavigationCurrentId([page('a'), { id: 'g', label: 'g', children: [page('b')] }])).toBe('');
    expect(getNavigationCurrentId([page('a'), { id: 'g', label: 'g', children: [page('b', { current: true })] }, page('c', { current: true })])).toBe('b');
    expect(getNavigationCurrentId([page('g', { current: true, children: [page('b', { current: true })] })])).toBe('g-page');
    expect(getNavigationCurrentId([page('a', { current: true, disabled: true }), { id: 't', label: 't', current: true }, page('c', { current: true })])).toBe('c');
    expect(getNavigationCurrentId([action('run'), section('s', [group('g', [page('in', { current: true })])]), page('c', { current: true })])).toBe('in');
  });
  it('[nl-external] never takes a link to another site for the current page', () => {
    const outside = page('out', { external: true, current: true });
    expect(isNavigationLinkCurrent(outside)).toBe(false); expect(isNavigationGroupCurrent(group('g', [outside]))).toBe(false); expect(isNavigationGroupOpen(group('g', [outside]))).toBe(false);
    expect(getNavigationCurrentId([outside, page('in', { current: true })])).toBe('in');
  });
  it('[nl-sections] leaves out an empty section and refuses one inside another, with one warning', () => {
    const inner = section('inner', [page('deep', { current: true })]), entries = [section('empty', []), section('outer', [page('a'), inner]), page('b')];
    expect(getNavigationEntries(entries).map(item => item.id)).toEqual(['outer', 'b']); expect(warn).toHaveBeenCalledTimes(1);
    expect(getNavigationEntries([page('a'), inner], true).map(item => item.id)).toEqual(['a']); expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toContain('"inner"');
    // What is not rendered is not the current page, and a section that holds nothing else is empty.
    expect(getNavigationCurrentId(entries)).toBe(''); expect(getNavigationEntries([section('only', [inner])])).toEqual([]);
    // A group inside a section holds none either: its headings would have another level.
    expect(getNavigationGroups([section('outer', [group('g', [section('nested', [group('lost', [page('x')])])])])]).map(({ id }) => id)).toEqual(['g']);
  });
});

describe('the open groups of a list', () => {
  const list = (current?: string, expanded: readonly string[] = []): NavigationItem[] => {
    const link = (id: string) => page(id, { current: id === current || undefined }), open = (id: string) => ({ expanded: expanded.includes(id) || undefined });
    return [group('a', [link('a1'), group('a2', [link('a2x')], open('a2')), group('a3', [link('a3x')], open('a3'))], open('a')), section('s', [group('b', [link('b1')], open('b'))]), group('c', [link('c1')], open('c')), group('off', [link('d1')], { disabled: true })];
  };
  it('[nl-groups] lists each group with the one around it; a section is no level of its own', () => {
    expect(getNavigationGroups(list('a2x', ['c']))).toEqual([
      { id: 'a', parent: '', current: true, open: true }, { id: 'a2', parent: 'a', current: true, open: true }, { id: 'a3', parent: 'a', current: false, open: false },
      { id: 'b', parent: '', current: false, open: false }, { id: 'c', parent: '', current: false, open: true },
    ]);
  });
  it('[nl-initial] opens what holds the current page and what is expanded, with exclusive one of each level', () => {
    const groups = getNavigationGroups(list('a2x', ['a3', 'b', 'c']));
    expect(getOpenNavigationGroups(groups, undefined)).toEqual(['a', 'a2', 'a3', 'b', 'c']); expect(getOpenNavigationGroups(groups, undefined, true)).toEqual(['a', 'a2']);
    expect(getOpenNavigationGroups(getNavigationGroups(list(undefined, ['b', 'c'])), undefined, true)).toEqual(['b']);
    // What the application names is shown as it is; with exclusive one of each level, as the browser shows details that share a name.
    expect(getOpenNavigationGroups(groups, ['c', 'later'])).toEqual(['c', 'later']); expect(getOpenNavigationGroups(groups, ['b', 'c'], true)).toEqual(['b']); expect(getOpenNavigationGroups(groups, [])).toEqual([]);
  });
  it('[nl-toggle] keeps the order of the list and closes the others of a level only with exclusive', () => {
    const groups = getNavigationGroups(list());
    expect(toggleNavigationGroup(groups, ['c'], 'a', true)).toEqual(['a', 'c']); expect(toggleNavigationGroup(groups, ['a', 'c'], 'a', false)).toEqual(['c']);
    expect(toggleNavigationGroup(groups, ['a', 'a2', 'c'], 'b', true, true)).toEqual(['a2', 'b']); expect(toggleNavigationGroup(groups, ['a', 'a2'], 'a3', true, true)).toEqual(['a', 'a3']);
    expect(toggleNavigationGroup(groups, ['a', 'a2'], 'a2', false, true)).toEqual(['a']); expect(toggleNavigationGroup(groups, ['later'], 'c', true)).toEqual(['c', 'later']);
  });
  it('[nl-follow] opens the groups around a new current page in one step, and closes them behind it only where the application names none', () => {
    const at = (current?: string, expanded?: readonly string[]) => getNavigationGroups(list(current, expanded));
    expect(followNavigationGroups(at('b1'), at('a2x'), ['a', 'a2', 'c'], false)).toEqual(['b', 'c']); expect(followNavigationGroups(at('b1'), at('a2x'), ['a', 'a2', 'c'], true)).toEqual(['a', 'a2', 'b', 'c']);
    expect(followNavigationGroups(at('a2x'), at('b1'), ['b', 'c'], true, true)).toEqual(['a', 'a2']);
    // What the reader did stands until the list asks for something else, and the same array comes back when nothing changed.
    const held = ['c']; expect(followNavigationGroups(at('a1'), at('a1'), held, false)).toBe(held); expect(followNavigationGroups(at('a1'), at('a1'), held, true)).toBe(held);
    expect(followNavigationGroups(at(undefined, ['b']), at(), held, false)).toEqual(['b', 'c']); expect(followNavigationGroups(at(undefined, ['b']), at(), held, true)).toBe(held);
    expect(followNavigationGroups(at('a1'), [], held, false)).toEqual(['a', 'c']);
  });
  it('[nl-shown] tells whether the groups around the current link are open', () => {
    const groups = getNavigationGroups(list('a2x'));
    expect(isNavigationCurrentShown(groups, ['a'])).toBe(false); expect(isNavigationCurrentShown(groups, ['a', 'a2'])).toBe(true); expect(isNavigationCurrentShown(getNavigationGroups(list()), [])).toBe(true);
  });
  it('[nl-action-unheard] reports the first action that a reader can press', () => {
    checkNavigationActions('SideNavigation', [page('a'), action('off', true), group('closed', [action('hidden')], { disabled: true })], 'onAction'); expect(warn).not.toHaveBeenCalled();
    const entries = [section('s', [group('g', [action('leave')])])];
    checkNavigationActions('SideNavigation', entries, 'onAction'); checkNavigationActions('SideNavigation', entries, 'onAction');
    expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toBe('Hawiyah: SideNavigation shows the action "leave", but the application does not listen to onAction, so a press does nothing.');
  });
});

describe('revealNavigationCurrent', () => {
  const number = (element: object, key: string, value: number) => Object.defineProperty(element, key, { configurable: true, value });
  const rect = (element: HTMLElement, top: number, height: number) => { element.getBoundingClientRect = () => ({ top, bottom: top + height, left: 0, right: 200, x: 0, y: top, width: 200, height, toJSON() {} }); };
  const setup = (linkTop: number, linkHeight = 40) => {
    document.body.innerHTML = '<nav><ul><li><a href="/a">A</a></li><li><a href="/b" aria-current="page">B</a></li></ul></nav><button>Outside</button>';
    const navigation = document.querySelector('nav')!, link = navigation.querySelector<HTMLElement>('[aria-current]')!;
    number(navigation, 'clientHeight', 200); number(navigation, 'scrollHeight', 1000); number(navigation, 'clientTop', 0); navigation.scrollTop = 100;
    rect(navigation, 50, 200); rect(link, linkTop, linkHeight); navigation.scrollTo = vi.fn();
    return { navigation, link };
  };
  it('centres a current link that is out of view, without animation, page scroll or focus', () => {
    const { navigation } = setup(600); const page = vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); const view = vi.fn(); Element.prototype.scrollIntoView = view;
    const button = document.querySelector('button')!; button.focus();
    expect(revealNavigationCurrent(navigation)).toBe(true);
    expect(navigation.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 570, behavior: 'instant' });
    expect(page).not.toHaveBeenCalled(); expect(view).not.toHaveBeenCalled(); expect(document.activeElement).toBe(button);
    page.mockRestore(); delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });
  it('clamps to the scroll range and writes scrollTop where scrollTo is missing', () => {
    const above = setup(-400); expect(revealNavigationCurrent(above.navigation)).toBe(true); expect(above.navigation.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
    const below = setup(5000); (below.navigation as { scrollTo?: unknown }).scrollTo = undefined;
    expect(revealNavigationCurrent(below.navigation)).toBe(true); expect(below.navigation.scrollTop).toBe(800);
  });
  it('does nothing when the link is visible, the list does not overflow, the group is closed or nothing is current', () => {
    const visible = setup(100); expect(revealNavigationCurrent(visible.navigation)).toBe(false); expect(visible.navigation.scrollTo).not.toHaveBeenCalled();
    const fits = setup(600); number(fits.navigation, 'scrollHeight', 200); expect(revealNavigationCurrent(fits.navigation)).toBe(false);
    const closed = setup(0, 0); expect(revealNavigationCurrent(closed.navigation)).toBe(false);
    const none = setup(600); none.link.removeAttribute('aria-current'); expect(revealNavigationCurrent(none.navigation)).toBe(false); expect(none.navigation.scrollTo).not.toHaveBeenCalled();
  });
  it('is inert without layout or without an element', () => {
    const { navigation } = setup(600); Object.defineProperty(navigation, 'getBoundingClientRect', { configurable: true, value: undefined });
    expect(revealNavigationCurrent(navigation)).toBe(false); expect(revealNavigationCurrent(null)).toBe(false); expect(revealNavigationCurrent(undefined)).toBe(false);
  });
});

describe('revealNavigationRow', () => {
  const box = (element: HTMLElement, left: number, width: number) => { element.getBoundingClientRect = () => ({ left, right: left + width, top: 0, bottom: 48, x: left, y: 0, width, height: 48, toJSON() {} }); };
  const row = (current: number) => {
    document.body.innerHTML = `<nav>${[0, 1, 2].map(index => `<a href="/${index}"${index === current ? ' aria-current="page"' : ''}>${index}</a>`).join('')}</nav>`;
    const navigation = document.querySelector('nav')!; navigation.scrollTo = vi.fn(); box(navigation, 0, 300);
    for (const [key, value] of Object.entries({ clientWidth: 300, scrollWidth: 900, clientLeft: 0 })) Object.defineProperty(navigation, key, { configurable: true, value });
    navigation.querySelectorAll('a').forEach((link, index) => box(link, index * 300 + 50, 100)); return navigation;
  };
  it('[nl-row] brings the link of the current page into view with a part of its neighbour, and moves nothing else', () => {
    const page = vi.spyOn(window, 'scrollTo').mockImplementation(() => {}), navigation = row(2); revealNavigationRow(navigation);
    expect(navigation.scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 482, behavior: 'instant' }); expect(page).not.toHaveBeenCalled(); expect(document.activeElement).toBe(document.body); page.mockRestore();
  });
  it('[nl-row] leaves a row alone whose current link is in view, or that has none', () => {
    for (const current of [0, -1]) { const navigation = row(current); revealNavigationRow(navigation); expect(navigation.scrollTo).not.toHaveBeenCalled(); }
    expect(() => { revealNavigationRow(null); revealNavigationRow(undefined); }).not.toThrow();
  });
});
