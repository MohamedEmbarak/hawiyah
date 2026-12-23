import { expect, type Page } from '@playwright/test';
import { section, type Adapter } from './support';

export const NARROW = { width: 320, height: 800 }, WIDE = { width: 1280, height: 900 };

/** Which part of a filter panel, of the applied filters or of a results view has focus, in words that no language changes. */
export function focusedPart(page: Page): Promise<string> {
  return page.evaluate(() => {
    const node = document.activeElement as HTMLElement, place = (selector: string) => [...document.querySelectorAll(selector)].indexOf(node) + 1;
    if (node === document.body) return 'body';
    if (node.matches('.hw-filter-panel-toggle')) return 'toggle';
    if (node.matches('.hw-filter-group-summary')) return `group ${place('.hw-filter-group-summary')}`;
    if (node.matches('.hw-chip > button')) return `chip ${place('.hw-chip > button')}`;
    if (node.matches('.hw-filter-panel [type="submit"]')) return 'apply';
    if (node.matches('.hw-filter-panel-actions button')) return 'clear';
    if (node.matches('.hw-results-title')) return 'title';
    if (node.matches('.hw-results-controls select')) return ['sort', 'page size'][place('.hw-results-controls select') - 1]!;
    if (node.matches('.hw-results-controls button')) return 'toolbar';
    if (node.matches('.hw-results > .hw-alert button')) return 'retry';
    if (node.matches('.hw-results-more button')) return 'more';
    if (node.matches('.hw-results-content a')) return `link ${place('.hw-results-content a')}`;
    if (node.matches('.hw-empty button')) return 'empty action';
    if (node.matches('.hw-table-wrap')) return 'table';
    if (node.matches('.hw-pagination *')) return `page ${node.dataset.hwPage ?? (node.matches('[data-hw-previous]') ? 'previous' : node.matches('[data-hw-next]') ? 'next' : node.textContent)}`;
    const control = node as HTMLInputElement;
    return control.type === 'checkbox' ? control.value : control.name || node.outerHTML.slice(0, 120);
  });
}

/** Waits for the focus: a framework may render, and so move it, after the key press has been handled. */
export async function expectFocus(page: Page, part: string, message?: string): Promise<void> {
  await expect.poll(() => focusedPart(page), message).toBe(part);
}

/** The parts that Tab reaches, from the start of the page to its end. Behind the last one Firefox leaves the page and
 * keeps that part as the active element. */
export async function tabOrder(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    // The one of an earlier call may still be there: Chrome can put off the timer that removes it, and Tab would stop at it.
    document.getElementById('focus-start')?.remove();
    const start = document.createElement('button');
    start.id = 'focus-start';
    document.body.prepend(start);
    start.focus();
  });
  const total = await page.locator('button, input, select, summary, [tabindex="0"]').count(), order: string[] = [];
  let last = await page.evaluateHandle(() => document.activeElement);
  for (let step = 0; step < total; step++) {
    await page.keyboard.press('Tab');
    const next = await page.evaluateHandle(() => document.activeElement), part = await focusedPart(page);
    if (part === 'body' || part.includes('focus-start') || await next.evaluate((node, before) => node === before, last)) break;
    order.push(part); last = next;
  }
  // Ends where it began, so that the next Tab enters the page again: Firefox does not come back by itself.
  await page.evaluate(() => {
    const start = document.getElementById('focus-start')!;
    start.addEventListener('blur', () => setTimeout(() => start.remove()), { once: true });
    start.focus();
  });
  return order;
}

/** What the components of one adapter have reported to the application so far. */
export function reported(page: Page, adapter: Adapter): Promise<unknown[]> {
  return section(page, adapter).evaluate((node) => JSON.parse((node as HTMLElement).dataset.log!) as unknown[]);
}

/** Only Chromium hands out its accessibility tree and the setting of its text size (DevTools protocol). */
export const inChromium = (page: Page): boolean => page.context().browser()!.browserType().name() === 'chromium';

export interface TreeNode { role: string; name: string; children: TreeNode[] }
/** The accessibility tree of the page without its ignored nodes, in Chromium. */
export async function accessibilityTree(page: Page): Promise<TreeNode[]> {
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  await session.detach();
  const known = new Map(nodes.map((node) => [node.nodeId, node]));
  const read = (ids: readonly string[] = []): TreeNode[] => ids.flatMap((id) => {
    const node = known.get(id);
    if (!node) return [];
    const children = read(node.childIds);
    return node.ignored ? children : [{ role: String(node.role?.value ?? ''), name: String(node.name?.value ?? ''), children }];
  });
  return read([nodes[0]!.nodeId]);
}
export function findRoles(tree: readonly TreeNode[], ...roles: string[]): TreeNode[] {
  return tree.flatMap((node) => [...(roles.includes(node.role) ? [node] : []), ...findRoles(node.children, ...roles)]);
}

/** Doubles the text size a reader has set in the browser, which every rem length and every rem breakpoint follows. In the
 * other engines the page gets the size, which the lengths follow and the breakpoints do not. */
export async function doubleTextSize(page: Page): Promise<void> {
  if (inChromium(page)) await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
  else await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
}

/** Elements of one adapter whose text is cut off, or that stand out of the page sideways. */
export function clipped(page: Page, adapter: Adapter): Promise<string[]> {
  return section(page, adapter).evaluate((root) => {
    const width = document.documentElement.clientWidth, found: string[] = [];
    if (document.documentElement.scrollWidth > width) found.push(`page scrolls sideways: ${document.documentElement.scrollWidth} of ${width}`);
    for (const node of root.querySelectorAll<HTMLElement>('.fixture-root *')) {
      if (!node.checkVisibility() || node.closest('.hw-table-wrap, .hw-icon') || node.matches('option') || getComputedStyle(node).position === 'absolute') continue;
      const { left, right } = node.getBoundingClientRect(), name = `${node.localName}.${node.className} ${(node.textContent ?? '').trim().slice(0, 30)}`;
      if (left < -0.5 || right > width + 0.5) found.push(`outside: ${name} ${left}..${right}`);
      if (node.matches('button, summary, label, p, h2, h3, li, span') && (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1) && getComputedStyle(node).display !== 'inline') found.push(`cut off: ${name} ${node.scrollWidth}x${node.scrollHeight} in ${node.clientWidth}x${node.clientHeight}`);
    }
    return found;
  });
}
