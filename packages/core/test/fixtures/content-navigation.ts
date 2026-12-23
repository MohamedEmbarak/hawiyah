// The four adapters show the same list of sections, so their tests share these checks. Each test file mounts its own adapter.
import { expect, it, vi } from 'vitest';
import type { ContentNavigationItem } from '../../src/index.js';

export interface NavigationGiven {
  items?: readonly ContentNavigationItem[]; showHeading?: boolean; sticky?: boolean; updateHash?: boolean;
  collapsible?: boolean; open?: boolean; defaultOpen?: boolean;
}
export interface MountedNavigation {
  nav: HTMLElement;
  /** What the component reported. */
  opened: boolean[]; current: string[];
  /** What the application gives next. */
  update(next: NavigationGiven): Promise<void>;
  /** Runs `step` and lets the page and the adapter show what came of it. */
  run(step: () => void): Promise<void>;
  end(): void;
}
export const navigationLabel = 'On this page';
export const sectionItems: readonly ContentNavigationItem[] = [{ id: 'intro', label: 'Introduction' }, { id: 'use', label: 'Use', children: [{ id: 'setup', label: 'Setup' }] }, { id: 'api', label: 'API' }, { id: 'more', label: 'More' }];
/** jsdom paints no frame by itself; the observer waits for one before it measures. */
export const nextFrames = () => new Promise<void>(done => { setTimeout(done, 40); });

const has = (element: object, name: string, get: () => number) => Object.defineProperty(element, name, { configurable: true, get });
/** Sections of 500px, one under the other, in a window of 600px that moves at once. Every scroll says what the page showed then. */
export function layPage(ids = ['intro', 'use', 'setup', 'api', 'more']) {
  const page = { y: 0, scrolls: [] as { top: number; at: string }[], look: () => '' };
  const sections = ids.map((id, index) => {
    const section = document.createElement('section'); section.id = id; section.textContent = id; document.body.append(section);
    section.getBoundingClientRect = () => ({ top: index * 500 - page.y, bottom: index * 500 + 500 - page.y, left: 0, right: 300, x: 0, y: index * 500 - page.y, width: 300, height: 500, toJSON: () => ({}) });
    return section;
  });
  has(window, 'scrollY', () => page.y); has(window, 'innerHeight', () => 600); for (const element of [document.documentElement, document.body]) has(element, 'scrollHeight', () => ids.length * 500);
  const scroll = (top: number) => { page.y = Math.max(0, Math.min(top, ids.length * 500 - 600)); window.dispatchEvent(new Event('scroll')); };
  vi.spyOn(window, 'scrollTo').mockImplementation(((options: ScrollToOptions) => { page.scrolls.push({ top: options.top!, at: page.look() }); scroll(options.top!); }) as typeof window.scrollTo);
  return { ...page, sections, page, scroll };
}
export const linkTo = (nav: HTMLElement, id: string) => nav.querySelector<HTMLAnchorElement>(`a[data-hw-section="${id}"]`)!;
export const toggleOf = (nav: HTMLElement) => nav.querySelector<HTMLButtonElement>('.hw-content-nav-toggle')!;
const marked = (nav: HTMLElement) => [...nav.querySelectorAll<HTMLElement>('[aria-current="location"]')].map(link => link.dataset.hwSection);
/** A press with the pointer; the keyboard sends 0. */
export const pressLink = (link: HTMLElement, detail = 1) => { const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, detail }); link.dispatchEvent(event); return event; };
const escape = (target: HTMLElement) => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); target.dispatchEvent(event); return event.defaultPrevented; };

/** The checks of what the list of sections does in every adapter. */
export function testContentNavigation(mount: (given: NavigationGiven) => Promise<MountedNavigation>): void {
  it('a followed link scrolls and moves the focus to the section, with the pointer as with the keyboard', async () => {
    const { sections, page } = layPage(), { nav, run, current } = await mount({}); expect(marked(nav)).toEqual(['intro']);
    for (const [detail, id, top] of [[1, 'use', 420], [0, 'api', 1420]] as const) {
      const link = linkTo(nav, id); link.focus(); await run(() => { expect(pressLink(link, detail).defaultPrevented).toBe(true); });
      expect(page.scrolls.at(-1)!.top).toBe(top); expect(document.activeElement).toBe(sections.find(section => section.id === id)); expect(marked(nav)).toEqual([id]); expect(current.at(-1)).toBe(id);
    }
    expect(location.hash).toBe('');
  });

  it('with updateHash a followed link adds an entry to the history, and scrolling to another section replaces it', async () => {
    const { scroll } = layPage(), { nav, run } = await mount({ updateHash: true }), before = history.length; expect(location.hash).toBe('');
    await run(() => pressLink(linkTo(nav, 'use'))); expect([location.hash, history.length]).toEqual(['#use', before + 1]);
    await run(() => pressLink(linkTo(nav, 'use'))); expect(history.length).toBe(before + 1);
    await run(() => scroll(1450)); expect(marked(nav)).toEqual(['api']); expect([location.hash, history.length]).toEqual(['#api', before + 1]);
    await run(() => pressLink(linkTo(nav, 'intro'))); expect([location.hash, history.length]).toEqual(['#intro', before + 2]);
    const popped = new Promise(done => { addEventListener('popstate', done, { once: true }); }); history.back(); await popped; expect(location.hash).toBe('#api');
    // jsdom does not put the page back where it was, as a browser does then.
    await run(() => scroll(1450)); expect(marked(nav)).toEqual(['api']); expect(location.hash).toBe('#api'); history.replaceState(null, '', location.pathname);
  });

  it('[content-navigation-collapsed] a button with the title opens and folds the list, one report each', async () => {
    layPage(); const { nav, run, opened, update } = await mount({ collapsible: true }), toggle = toggleOf(nav), list = nav.querySelector(':scope > ul')!;
    expect([nav.dataset.collapsible, nav.dataset.open]).toEqual(['true', 'false']); expect(toggle.textContent).toBe(navigationLabel); expect(toggle.type).toBe('button'); expect(toggle.parentElement!.matches('h2.hw-content-nav-heading')).toBe(true);
    expect(nav.querySelector('h2 > .hw-content-nav-title')!.textContent).toBe(navigationLabel); expect(toggle.querySelector('.hw-icon[data-icon="arrow-down-01"]')!.getAttribute('aria-hidden')).toBe('true');
    expect([toggle.getAttribute('aria-expanded'), toggle.getAttribute('aria-controls')]).toEqual(['false', list.id]); expect(list.id).not.toBe('');
    await run(() => toggle.click()); expect([nav.dataset.open, toggle.getAttribute('aria-expanded'), opened]).toEqual(['true', 'true', [true]]); await run(() => toggle.click()); expect([nav.dataset.open, opened]).toEqual(['false', [true, false]]);
    await update({ showHeading: false }); expect(nav.querySelector('h2')).toBeNull(); expect(toggleOf(nav).parentElement).toBe(nav);
  });

  it('[content-navigation-collapsed] a followed link folds the list before the page scrolls, and the section has the focus', async () => {
    const { sections, page } = layPage(), { nav, run, opened } = await mount({ collapsible: true, defaultOpen: true }); expect(nav.dataset.open).toBe('true'); page.look = () => nav.dataset.open!;
    await run(() => pressLink(linkTo(nav, 'setup'))); expect(page.scrolls).toEqual([{ top: 920, at: 'false' }]); expect(opened).toEqual([false]); expect(document.activeElement).toBe(sections[2]); expect(marked(nav)).toEqual(['setup']);
    await run(() => pressLink(linkTo(nav, 'api'))); expect(opened).toEqual([false]); expect(page.scrolls).toHaveLength(2);
  });

  it('[content-navigation-collapsed] Escape folds the open list and goes back to the button', async () => {
    layPage(); const { nav, run, opened } = await mount({ collapsible: true, defaultOpen: true }), toggle = toggleOf(nav), link = linkTo(nav, 'use'); link.focus();
    await run(() => { expect(escape(link)).toBe(true); }); expect([nav.dataset.open, opened]).toEqual(['false', [false]]); expect(document.activeElement).toBe(toggle); expect(escape(toggle)).toBe(false); expect(opened).toEqual([false]);
  });

  it('[content-navigation-collapsed] nothing folds where the stylesheet does not show the button', async () => {
    layPage(); const { nav, run, opened } = await mount({ collapsible: true, defaultOpen: true }); toggleOf(nav).style.display = 'none'; const link = linkTo(nav, 'use'); link.focus();
    expect(escape(link)).toBe(false); await run(() => pressLink(link)); expect([nav.dataset.open, opened]).toEqual(['true', []]);
  });
}
