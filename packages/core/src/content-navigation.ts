import { getFragmentHref, getFragmentId, withoutFragment } from './fragment-link.js';

export interface ContentNavigationItem {
  id: string;
  label: string;
  disabled?: boolean;
  children?: readonly ContentNavigationItem[];
}
export interface ContentNavigationOptions {
  navigation: HTMLElement;
  getItems: () => readonly ContentNavigationItem[];
  getScrollRoot: () => HTMLElement | null;
  offset: () => number;
  onCurrentChange: (id: string) => void;
  /** Whether the address follows the reader: a followed link adds an entry to the history, another section that comes into
   * view replaces the address of the present one. */
  updateHash?: () => boolean;
  fold?: ContentNavigationFold;
}
/** A list that folds behind a button on a small screen. The stylesheet knows the width: where it does not display the
 * button, nothing folds. */
export interface ContentNavigationFold {
  button(): HTMLElement | null | undefined;
  isOpen(): boolean;
  /** Folds the list. A promise ends once the page shows it. */
  close(): void | Promise<unknown>;
}
export interface ContentNavigationObserver {
  refresh(): void;
  /** Scrolls to a section and makes it the current one. False when there is no such section in view of the reader. */
  navigate(id: string, options?: { focus?: boolean }): boolean;
  /** What a press on the link of a section does, with the pointer as with the keyboard: the address gets its entry, an
   * unfolded list folds, the page scrolls and the section takes the focus, so the next Tab goes on from there. */
  follow(id: string): boolean;
  destroy(): void;
}

/** Measures and scrolls existing elements; rendering and current-link attributes belong to adapters.
 * Without layout APIs (a server DOM) nothing is measured and no timer is started.
 * While a scroll that navigate() started is in progress the target stays current and measured
 * updates wait, so one activation reports one change however many sections the scroll passes. */
export function observeContentNavigation(options: ContentNavigationOptions): ContentNavigationObserver {
  const { navigation } = options;
  const document = navigation.ownerDocument;
  const view = document?.defaultView;
  if (!view || typeof navigation.getBoundingClientRect !== 'function') return { refresh() {}, navigate: () => false, follow: () => false, destroy() {} };
  let destroyed = false;
  let frame: number | undefined;
  let scrollRoot: HTMLElement | null = null;
  let current: string | undefined;
  // A scroll navigate() started. `top` is where it ends, `distance` how far it still was at the last scroll event.
  let hold: { id: string; top: number; distance: number } | undefined;
  // Where that scroll arrived. The target stays current until the position changes.
  let settled: { id: string; position: number } | undefined;
  let idle: number | undefined;
  // The page whose address was written here, and the section to which Back or Forward has just led, '' for none.
  let page: string | undefined;
  let returned: string | undefined;
  const takeover = ['wheel', 'touchmove', 'keydown'] as const;
  const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  // Browsers without scrollend end the hold after a short pause in scroll events; with it the pause is only a safety net.
  const idleDelay = (confirmed = false) => confirmed || !('onscrollend' in view) ? 150 : 1000;
  const position = () => scrollRoot?.scrollTop ?? view.scrollY ?? 0;
  const maxScroll = () => Math.max(0, (scrollRoot?.scrollHeight ?? Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0)) - (scrollRoot?.clientHeight ?? view.innerHeight ?? 0));
  /** Where the page has to stand to show an element below the offset. */
  const topOf = (element: HTMLElement, inset = offset()) => Math.max(0, element.getBoundingClientRect().top - (scrollRoot ? scrollRoot.getBoundingClientRect().top + scrollRoot.clientTop : 0) + position() - inset);
  const observed = new Set<Element>();
  const focusCleanups = new Map<HTMLElement, () => void>();
  const offset = () => { const value = options.offset(); return Number.isFinite(value) ? Math.max(0, value) : 80; };
  const reducedMotion = () => view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  // 'auto' can inherit a consumer's CSS smooth scrolling; 'instant' cannot.
  const scrollBehavior = (smooth: boolean): ScrollBehavior => smooth && !reducedMotion() ? 'smooth' : 'instant';
  const targets = () => {
    const found: Array<{ id: string; element: HTMLElement }> = [];
    const seenIds = new Set<string>();
    const seenItems = new Set<ContentNavigationItem>();
    const pending = [...options.getItems()].reverse();
    while (pending.length) {
      const item = pending.pop()!;
      if (seenItems.has(item)) continue;
      seenItems.add(item);
      if (item.children) pending.push(...[...item.children].reverse());
      if (!item.id || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      if (item.disabled) continue;
      const element = document.getElementById(item.id);
      if (!element?.isConnected || element.closest('[hidden], [inert]') || (scrollRoot && !scrollRoot.contains(element))) continue;
      let concealed = view?.getComputedStyle(element).visibility === 'hidden';
      for (let ancestor: HTMLElement | null = element; ancestor && !concealed; ancestor = ancestor.parentElement) {
        concealed = view?.getComputedStyle(ancestor).display === 'none';
        // Closed details can report visible styles and nonzero descendant boxes.
        // Only the first direct summary subtree remains exposed while closed.
        if (!concealed && ancestor !== element && ancestor.localName === 'details' && !ancestor.hasAttribute('open')) {
          const summary: Element | undefined = [...ancestor.children].find(child => child.localName === 'summary');
          concealed = !summary?.contains(element);
        }
      }
      if (concealed) continue;
      found.push({ id: item.id, element });
    }
    return found;
  };
  const ensureLinkVisible = (id: string, smooth: boolean) => {
    if (navigation.clientHeight <= 0 || navigation.scrollHeight <= navigation.clientHeight) return;
    const link = [...navigation.querySelectorAll<HTMLElement>('[data-hw-section]')].find(link => link.dataset.hwSection === id);
    if (!link) return;
    const outer = navigation.getBoundingClientRect(), inner = link.getBoundingClientRect();
    const top = outer.top + navigation.clientTop, bottom = top + navigation.clientHeight;
    if (inner.top >= top && inner.bottom <= bottom) return;
    const next = navigation.scrollTop + inner.top - top - navigation.clientHeight / 2 + inner.height / 2;
    navigation.scrollTo?.({ top: Math.min(Math.max(0, next), navigation.scrollHeight - navigation.clientHeight), behavior: scrollBehavior(smooth) });
  };
  const updateCurrent = (id: string, smooth = false) => {
    if (current !== id) { current = id; options.onCurrentChange(id); }
    if (id) ensureLinkVisible(id, smooth);
  };
  const writeAddress = (method: 'pushState' | 'replaceState', id: string) => {
    if (!options.updateHash?.()) return;
    page = withoutFragment(view.location.href);
    if (getFragmentId(view.location.hash) === id) return;
    try { view.history[method](view.history.state, '', getFragmentHref(id, view.location.href, document.baseURI)); } catch { /* An opaque origin has no address, and a browser takes only so many changes. */ }
  };
  const clearIdle = () => { if (idle !== undefined) { view.clearTimeout(idle); idle = undefined; } };
  const endHold = () => {
    if (!hold) return;
    hold = undefined; clearIdle();
    for (const type of takeover) view.removeEventListener(type, onTakeover, true);
  };
  /** Ends the hold and measures. A scroll that arrived keeps its target until the position
   * changes; one that stopped short, or that the reader took over, shows what is measured. */
  const release = () => {
    if (!hold) return;
    settled = Math.abs(position() - hold.top) <= 1 ? { id: hold.id, position: position() } : undefined;
    endHold(); refresh();
  };
  const armIdle = (confirmed = false) => { clearIdle(); idle = view.setTimeout(() => { idle = undefined; release(); }, idleDelay(confirmed)); };
  function onTakeover(event: Event) { if (event.type !== 'keydown' || scrollKeys.has((event as KeyboardEvent).key)) release(); }
  function onScroll() {
    if (hold) {
      const distance = Math.abs(position() - hold.top);
      // Arrived, or moving away from the target: the reader dragged the scrollbar or another script scrolled.
      if (distance <= 1 || distance > hold.distance + 2) release();
      else { hold.distance = distance; armIdle(); }
    }
    refresh();
  }
  // A scrollend short of the target can belong to a scroll this one replaced: wait briefly for more movement.
  function onScrollEnd() { if (!hold) return; if (Math.abs(position() - hold.top) <= 1) release(); else armIdle(true); }
  const bindRoot = () => {
    const next = options.getScrollRoot();
    if (next === scrollRoot) return;
    endHold(); settled = undefined;
    scrollRoot?.removeEventListener('scroll', onScroll); scrollRoot?.removeEventListener('scrollend', onScrollEnd);
    scrollRoot = next;
    scrollRoot?.addEventListener('scroll', onScroll, { passive: true }); scrollRoot?.addEventListener('scrollend', onScrollEnd);
  };
  const syncObserved = (elements: readonly HTMLElement[]) => {
    const next = new Set<Element>([navigation, ...(scrollRoot ? [scrollRoot] : []), ...elements]);
    for (const old of observed) if (!next.has(old)) { resize?.unobserve(old); observed.delete(old); }
    for (const element of next) if (!observed.has(element)) { observed.add(element); resize?.observe(element); }
  };
  const measure = () => {
    frame = undefined;
    if (destroyed) return;
    bindRoot();
    const entries = targets();
    syncObserved(entries.map(item => item.element));
    if (hold) { if (entries.some(item => item.id === hold!.id)) return; endHold(); }
    const back = returned; returned = undefined;
    if (!entries.length) { settled = undefined; updateCurrent(''); return; }
    if (settled) {
      if (Math.abs(position() - settled.position) <= 1 && entries.some(item => item.id === settled!.id)) { updateCurrent(settled.id); return; }
      settled = undefined;
    }
    const positioned = entries.map(item => ({...item, top: item.element.getBoundingClientRect().top})).sort((a,b) => a.top - b.top);
    const viewportTop = scrollRoot ? scrollRoot.getBoundingClientRect().top + scrollRoot.clientTop : 0;
    const limit = maxScroll();
    const atBottom = limit > 0 && position() >= limit - 1;
    const threshold = viewportTop + offset() + 20;
    const passed = positioned.filter(item => item.top <= threshold);
    const active = atBottom ? positioned[positioned.length - 1]! : passed[passed.length - 1] ?? positioned[0]!;
    // By now the browser has put the page back where the reader left it. Chrome leads to the section itself instead, behind
    // a header that stays in view, and near the end of the page the last section would count in place of a short one.
    const target = back ? entries.find(item => item.id === back)?.element : undefined;
    const bare = target && topOf(target, Number.parseFloat(view.getComputedStyle(target).scrollMarginTop) || 0);
    if (target && (active.id !== back || Math.abs(position() - Math.min(bare!, limit)) <= 1)) { navigate(back!, false, false); return; }
    // Not for the first section after the start or after Back: the reader has not moved yet.
    if (current && current !== active.id && back === undefined) writeAddress('replaceState', active.id);
    updateCurrent(active.id);
  };
  function refresh() {
    if (destroyed || frame !== undefined) return;
    frame = view?.requestAnimationFrame ? view.requestAnimationFrame(measure) : (view?.setTimeout(measure, 0) ?? 0);
  }
  const resize = view?.ResizeObserver ? new view.ResizeObserver(refresh) : undefined;
  const mutation = view?.MutationObserver ? new view.MutationObserver(refresh) : undefined;
  mutation?.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['id', 'hidden', 'inert', 'open', 'class', 'style', 'disabled', 'aria-disabled'] });
  view?.addEventListener('scroll', onScroll, { passive: true }); view?.addEventListener('scrollend', onScrollEnd);
  view?.addEventListener('resize', refresh);
  const fonts = document.fonts;
  fonts?.addEventListener('loadingdone', refresh);
  const focusTarget = (target: HTMLElement) => {
    if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
      const cleanup = () => {
        if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');
        target.removeEventListener('blur', cleanup); focusCleanups.delete(target);
      };
      focusCleanups.set(target, cleanup); target.addEventListener('blur', cleanup, { once: true });
    }
    target.focus({ preventScroll: true });
  };
  const find = (id: string) => { bindRoot(); return targets().find(item => item.id === id)?.element; };
  const navigate = (id: string, focus: boolean, smooth: boolean) => {
    const target = destroyed ? undefined : find(id);
    if (!target) return false;
    const top = topOf(target);
    endHold(); settled = undefined; returned = undefined;
    if (scrollRoot) scrollRoot.scrollTo?.({ top, behavior: scrollBehavior(smooth) });
    else view?.scrollTo({ top, behavior: scrollBehavior(smooth) });
    if (focus) focusTarget(target);
    // The scroll ends at the target or at the end of the scroll range, whichever comes first.
    const end = Math.min(top, maxScroll()), distance = Math.abs(position() - end);
    if (distance <= 1) settled = { id, position: position() };
    else {
      hold = { id, top: end, distance };
      for (const type of takeover) view.addEventListener(type, onTakeover, { capture: true, passive: true });
      armIdle();
    }
    updateCurrent(id, smooth);
    return true;
  };
  // Back and Forward inside the page. The browser moves the window before the next frame, see measure(). It knows no scroll
  // area of the application, and a router can have turned it off: then the section of the address comes into view here.
  const onPopState = () => {
    if (!options.updateHash?.() || withoutFragment(view.location.href) !== page) return;
    const id = getFragmentId(view.location.hash);
    endHold(); settled = undefined; returned = id;
    if (scrollRoot || view.history.scrollRestoration === 'manual') { if (id) navigate(id, false, false); else scrollRoot?.scrollTo?.({ top: 0, behavior: 'instant' }); }
    refresh();
  };
  view.addEventListener('popstate', onPopState);
  const isUnfolded = () => { const button = options.fold?.button(); return Boolean(button && options.fold!.isOpen() && view.getComputedStyle(button).display !== 'none'); };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !isUnfolded()) return;
    // The focus first: a list that goes would drop it.
    event.preventDefault(); options.fold!.button()!.focus(); void options.fold!.close();
  };
  navigation.addEventListener('keydown', onKeyDown);
  refresh();
  return {
    refresh,
    navigate: (id, { focus = false } = {}) => navigate(id, focus, true),
    follow(id) {
      if (destroyed || !find(id)) return false;
      // Before anything moves: the browser keeps the place of the page with the entry that the reader leaves.
      writeAddress('pushState', id);
      const folding = isUnfolded() ? options.fold!.close() : undefined;
      if (folding) void folding.then(() => navigate(id, true, true)); else navigate(id, true, true);
      return true;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (frame !== undefined) {
        if (view?.cancelAnimationFrame) view.cancelAnimationFrame(frame); else view?.clearTimeout(frame);
      }
      endHold();
      scrollRoot?.removeEventListener('scroll', onScroll); scrollRoot?.removeEventListener('scrollend', onScrollEnd);
      view?.removeEventListener('scroll', onScroll); view?.removeEventListener('scrollend', onScrollEnd); view?.removeEventListener('resize', refresh);
      view.removeEventListener('popstate', onPopState); navigation.removeEventListener('keydown', onKeyDown);
      fonts?.removeEventListener('loadingdone', refresh);
      mutation?.disconnect(); resize?.disconnect(); observed.clear();
      for (const cleanup of [...focusCleanups.values()]) cleanup();
    },
  };
}
