import { createCleanup, getPaginationJump, getPaginationView, isDisabled, placeGapMenus } from '@hawiyah/core/internal';
import { emit, eventElement, nameRoot, ownText, remember, requireText, templated, text, writeContent, writeText } from './dom.js';
import { bindSettings } from './provider.js';

export interface PaginationOptions {
  page?: number;
  /** The number of pages (data-hw-total). It may be left out where `hasNextPage` is given. */
  totalPages?: number;
  /** Whether another page follows, while the number of pages is not known (data-hw-has-next, which the page changes when it knows more). */
  hasNextPage?: boolean;
  siblingCount?: number;
  disabled?: boolean;
  hideOnSinglePage?: boolean;
  /** Accessible name of the root, unless the authored nav is named (data-hw-label). */
  label?: string;
  /** Makes the generated pages, and the arrows that are `a` elements, links to these addresses (data-hw-page-href="?page={page}").
   * A click then follows the link; after a router has shown the page, the application calls `select`. */
  getPageHref?: string | ((page: number) => string);
  /** Accessible name of a generated page button (data-hw-page-label="… {page}"). Required with an items container. */
  getPageLabel?: string | ((page: number) => string);
  formatPage?: (page: number) => string;
  /** Where the reader is (data-hw-status-label="… {page} … {total}"). It stands in place of the numbers on a narrow page.
   * `total` is undefined while it is not known. */
  getStatusLabel?: string | ((page: number, total: number | undefined) => string);
  /** With `getStatusLabel`: `compact` shows it in place of the numbers at every width (data-display). */
  display?: 'responsive' | 'compact';
  /** Accessible name of a gap disclosure (data-hw-gap-label="… {start} … {end}"). Required with an items container. */
  getGapLabel?: string | ((start: number, end: number) => string);
  /** Label of the page-number input inside a large gap (data-hw-jump-label). Required with an items container. */
  jumpLabel?: string;
  /** Text of the jump button (data-hw-go-label). Required with an items container. */
  goLabel?: string;
  onPageChange?: (page: number) => void;
}
export interface PaginationController { readonly page: number; select(page: number): void; destroy(): void }

/** Authored links remain links; an optional items container enables generated page windows. */
export function createPagination(root: HTMLElement, options: PaginationOptions = {}): PaginationController {
  const owns = (node: Element) => {
    const owner = node.closest('[data-hw="pagination"]');
    return !owner || owner === root;
  };
  const document = root.ownerDocument;
  const authored = [...root.querySelectorAll<HTMLElement>('[data-hw-page]')].filter(owns);
  const container = [...root.querySelectorAll<HTMLElement>('[data-hw-pagination-items]')].find(owns);
  const numeric = authored.map(node => Number(node.dataset.hwPage)).filter(Number.isFinite);
  const scope = createCleanup();
  remember(scope, root, ['hidden', 'aria-label', 'data-disabled', 'data-display', 'data-hw-has-next']);
  if (options.hasNextPage !== undefined) root.dataset.hwHasNext = String(options.hasNextPage);
  const hasNext = () => root.dataset.hwHasNext === undefined ? undefined : root.dataset.hwHasNext !== 'false';
  const total = options.totalPages ?? (root.dataset.hwTotal !== undefined ? Number(root.dataset.hwTotal) : hasNext() === undefined ? Math.max(1, ...numeric) : undefined);
  if (total !== undefined && (!Number.isSafeInteger(total) || total < 1)) { scope.destroy(); throw new Error('Hawiyah: pagination totalPages must be a positive safe integer.'); }
  let page = options.page ?? Number(root.dataset.hwCurrent ?? authored.find(node => node.getAttribute('aria-current') === 'page')?.dataset.hwPage ?? 1);
  if (!Number.isInteger(page) || page < 1 || total !== undefined && page > total) page = 1;
  const view = () => getPaginationView('Pagination', page, total, hasNext(), options.siblingCount ?? Number(root.dataset.hwSiblings ?? 1));
  // An arrow that the page wrote as unavailable for the first or the last page is not off for good.
  const off = new Set(authored.filter(node => node.hasAttribute('disabled') || Number.isFinite(Number(node.dataset.hwPage)) && node.getAttribute('aria-disabled') === 'true'));
  authored.forEach(node => remember(scope, node, ['aria-current', 'aria-disabled', 'disabled', 'href', 'rel', 'role', 'tabindex']));
  if (container) {
    const children = [...container.childNodes];
    scope.add(() => container.replaceChildren(...children));
  }
  // A fieldset that is off takes buttons with it. A link has no such state and stays.
  const links = !!ownText(root, 'getPageHref', options.getPageHref);
  const blocked = () => !!options.disabled || isDisabled(root) || !links && !!root.closest('fieldset[disabled]');
  // The texts of what `render` created: written again when `enhance` brings others, so that an open gap and a typed page stay.
  let written: (() => void)[] = [];
  const write = (step: () => void) => { written.push(step); step(); };
  bindSettings(scope, root, 'Pagination', () => { for (const step of written) step(); });
  const pageHref = templated(root, 'getPageHref', options.getPageHref, (page: number) => ({ page }));
  const pageLabel = templated(root, 'getPageLabel', options.getPageLabel, (page: number) => ({ page }));
  const gapLabel = templated(root, 'getGapLabel', options.getGapLabel, (start: number, end: number) => ({ start, end }));
  const statusLabel = templated(root, 'getStatusLabel', options.getStatusLabel, (page: number, total: number | undefined) => ({ page, total: total ?? '' }));
  nameRoot(root, 'Pagination', text(root, 'label', options.label));
  if (container) {
    requireText('Pagination', 'getPageLabel', text(root, 'getPageLabel', options.getPageLabel));
    requireText('Pagination', 'getGapLabel', text(root, 'getGapLabel', options.getGapLabel));
    requireText('Pagination', 'jumpLabel', text(root, 'jumpLabel', options.jumpLabel)); requireText('Pagination', 'goLabel', text(root, 'goLabel', options.goLabel));
  }
  let status: HTMLElement | undefined;
  if (ownText(root, 'getStatusLabel', options.getStatusLabel)) {
    status = [...root.querySelectorAll<HTMLElement>('.hw-pagination-status')].find(owns);
    if (status) { const { textContent } = status; const element = status; scope.add(() => { element.textContent = textContent; }); }
    else {
      status = document.createElement('span'); status.className = 'hw-pagination-status';
      const previous = authored.find(node => node.dataset.hwPage === 'previous'); if (previous) previous.after(status); else root.prepend(status);
      const element = status; scope.add(() => element.remove());
    }
    if (options.display) root.dataset.display = options.display; else root.dataset.display ??= 'responsive';
  }
  const close = (except?: HTMLDetailsElement) => {
    for (const details of root.querySelectorAll<HTMLDetailsElement>('details.hw-pagination-gap[open]')) {
      if (owns(details) && details !== except) details.open = false;
    }
  };
  const create = <T extends keyof HTMLElementTagNameMap>(name: T, className: string, data: Record<string, string> = {}): HTMLElementTagNameMap[T] => {
    const element = document.createElement(name); element.className = className; Object.assign(element.dataset, data);
    if (name === 'button') (element as HTMLButtonElement).type = 'button';
    return element;
  };
  /** Gives a link the address of the page at `to`. One that leads to no page keeps its place in the tab order, so that the focus stays on it. */
  const linkTo = (link: HTMLElement, to: number | undefined, rel?: string) => {
    const address = to !== undefined && !blocked() && !off.has(link) && to >= 1 && to <= view().last ? pageHref(to) : undefined;
    for (const [name, value] of Object.entries(address ? { href: address, rel } : { role: 'link', 'aria-disabled': 'true', tabindex: '0' })) if (value) link.setAttribute(name, value);
    for (const name of address ? ['role', 'aria-disabled', 'tabindex'] : ['href', 'rel']) link.removeAttribute(name);
  };
  const pageControl = (value: number) => {
    const control = create(links ? 'a' : 'button', 'hw-button hw-pagination-item', { variant: 'ghost', hwPage: String(value) });
    control.textContent = options.formatPage?.(value) ?? String(value);
    if (links) linkTo(control, value);
    write(() => writeText(control, 'aria-label', 'Pagination', 'getPageLabel', pageLabel(value)));
    return control;
  };
  const passiveGap = () => { const gap = create('span', 'hw-pagination-ellipsis'); gap.setAttribute('aria-hidden', 'true'); gap.textContent = '…'; return gap; };
  /** The field for a page of a gap with more than a hundred of them. */
  const jumpForm = ({ start, end }: { start: number; end: number }) => {
    const jump = create('div', 'hw-pagination-jump'), label = create('label', 'hw-label'), caption = document.createTextNode('');
    write(() => writeContent(caption, 'Pagination', 'jumpLabel', text(root, 'jumpLabel', options.jumpLabel)));
    const input = create('input', 'hw-input', { hwJumpInput: '', hwFilled: 'true' });
    input.type = 'number'; input.inputMode = 'numeric'; input.min = String(start); input.max = String(end); input.step = '1'; input.required = true; input.value = String(start);
    // Page jumping is navigation, not a field in a surrounding application form.
    input.setAttribute('form', '');
    const submit = create(links ? 'a' : 'button', 'hw-button', { variant: 'secondary', hwJumpSubmit: '' });
    if (links) linkTo(submit, start);
    write(() => writeContent(submit, 'Pagination', 'goLabel', text(root, 'goLabel', options.goLabel)));
    label.append(caption, input); jump.append(label, submit); return jump;
  };
  const render = () => {
    const { total, current, last, items, more } = view(); page = current;
    if (container) {
      written = [];
      const fragment = document.createDocumentFragment();
      for (const item of items) {
        if (typeof item === 'number') { fragment.append(pageControl(item)); continue; }
        if (blocked()) { fragment.append(passiveGap()); continue; }
        const details = create('details', 'hw-pagination-gap'), summary = create('summary', 'hw-pagination-gap-trigger'), menu = create('div', 'hw-pagination-menu');
        write(() => writeText(summary, 'aria-label', 'Pagination', 'getGapLabel', gapLabel(item.start, item.end))); summary.textContent = '…';
        if (item.end - item.start < 100) for (let value = item.start; value <= item.end; value++) menu.append(pageControl(value));
        else menu.append(jumpForm(item));
        details.append(summary, menu); fragment.append(details);
      }
      if (more) fragment.append(passiveGap());
      container.replaceChildren(fragment);
    }
    if (status) status.textContent = statusLabel(current, total) ?? '';
    if (options.disabled || isDisabled(root)) root.dataset.disabled = 'true'; else delete root.dataset.disabled;
    for (const node of [...root.querySelectorAll<HTMLElement>('[data-hw-page]')].filter(owns)) {
      const target = node.dataset.hwPage, step = target === 'previous' ? -1 : target === 'next' ? 1 : 0;
      if (Number(target) === page) node.setAttribute('aria-current', 'page'); else node.removeAttribute('aria-current');
      // At the first or last page the arrow keeps focus: aria-disabled only.
      if (links && node.localName === 'a') { if (step) linkTo(node, page + step, step < 0 ? 'prev' : 'next'); continue; }
      const unavailable = blocked() || off.has(node);
      const native = node.localName === 'button' && unavailable;
      node.setAttribute('aria-disabled', String(!native && (unavailable || step !== 0 && page === (step < 0 ? 1 : last))));
      if (node.localName === 'button') node.toggleAttribute('disabled', native);
    }
    if (options.hideOnSinglePage ?? root.dataset.hwHideSingle === 'true') root.hidden = last === 1;
  };
  const select = (nextPage: number) => {
    if (scope.destroyed || blocked() || !Number.isInteger(nextPage) || nextPage < 1 || nextPage > (total ?? Number.MAX_SAFE_INTEGER) || nextPage === page) return;
    const focus = !!container?.contains(document.activeElement);
    page = nextPage; close(); render();
    if (focus) container?.querySelector<HTMLElement>(`[data-hw-page="${page}"]`)?.focus();
    emit<'Pagination'>(root, {page}); options.onPageChange?.(page);
  };
  /** The page in the field beside `target`, or undefined. */
  const jumpPage = (input: HTMLInputElement) => getPaginationJump(input.value, { start: Number(input.min), end: Number(input.max) });
  scope.listen(root, 'click', event => {
    const target = eventElement(event); if (!target || !owns(target)) return;
    if (blocked()) { event.preventDefault(); close(); return; }
    const submit = target.closest('[data-hw-jump-submit]');
    if (submit) {
      // Read from the field: a browser that restores a form sends no event for the value.
      const input = submit.closest('.hw-pagination-jump')?.querySelector<HTMLInputElement>('[data-hw-jump-input]'), wanted = input && jumpPage(input);
      if (wanted && links) { linkTo(submit as HTMLElement, wanted); return; }
      event.preventDefault();
      // The browser reports first: `enhance` marks the field at its event, and gives the mark back that it found there.
      if (wanted) { input.removeAttribute('aria-invalid'); select(wanted); } else if (input) { input.reportValidity(); input.setAttribute('aria-invalid', 'true'); }
      return;
    }
    const node = target.closest<HTMLElement>('[data-hw-page]'); if (!node || !owns(node)) return;
    if (isDisabled(node)) { event.preventDefault(); return; }
    // Real navigation links retain native URL and modifier-key behavior.
    if (node.localName === 'a' && node.hasAttribute('href')) return;
    event.preventDefault();
    const targetPage = node.dataset.hwPage;
    select(targetPage === 'previous' ? page - 1 : targetPage === 'next' ? page + 1 : Number(targetPage));
  });
  scope.listen(root, 'keydown', event => {
    const key = event as KeyboardEvent, target = eventElement(event); if (!target || !owns(target)) return;
    const details = target.closest<HTMLDetailsElement>('details.hw-pagination-gap');
    if (key.key === 'Escape' && details?.open) {
      event.preventDefault(); details.open = false; details.querySelector<HTMLElement>('summary')?.focus();
    } else if (key.key === 'Enter' && target.matches('[data-hw-jump-input]')) {
      event.preventDefault(); target.closest('.hw-pagination-jump')?.querySelector<HTMLElement>('[data-hw-jump-submit]')?.click();
    }
  });
  scope.listen(root, 'input', event => {
    const target = eventElement(event);
    if (target?.matches('[data-hw-jump-input]') && owns(target)) {
      const input = target as HTMLInputElement, wanted = jumpPage(input), go = input.closest('.hw-pagination-jump')?.querySelector<HTMLElement>('[data-hw-jump-submit]');
      input.setAttribute('data-hw-filled', String(!!input.value.trim()));
      if (input.hasAttribute('aria-invalid')) { if (wanted) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', 'true'); }
      if (links && go) linkTo(go, wanted);
    }
  });
  scope.listen(root, 'toggle', event => {
    const details = event.target as HTMLDetailsElement;
    if (details.matches('details.hw-pagination-gap') && owns(details) && details.open) {
      if (blocked()) details.open = false; else close(details);
    }
  }, {capture: true});
  scope.listen(document, 'click', event => {
    const target = event.target as Node | null;
    if (target && !root.contains(target)) close();
  });
  scope.add(placeGapMenus(root));
  const Observer = document.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(() => {
      // The generated pages are new elements, so the focus goes on to the one with the same number.
      const active = document.activeElement as HTMLElement | null, held = container?.contains(active) ? active?.dataset.hwPage : undefined;
      render(); if (held) container?.querySelector<HTMLElement>(`[data-hw-page="${held}"]`)?.focus();
    });
    observer.observe(root, {attributes: true, attributeFilter: ['aria-disabled', 'disabled', 'data-hw-has-next']});
    for (let ancestor = root.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.localName === 'fieldset') observer.observe(ancestor, {attributes: true, attributeFilter: ['disabled']});
    }
    scope.add(() => observer.disconnect());
  }
  render();
  return { get page() { return page; }, select, destroy: () => scope.destroy() };
}
