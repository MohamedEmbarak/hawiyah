import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ADAPTERS, openCase, section, type Adapter, type OpenOptions } from './support';

export interface QualityOptions {
  /** Brings one adapter's rendering into the state to check, for example by opening a panel. */
  prepare?: (page: Page, adapter: Adapter) => Promise<void>;
  /** Attributes that may differ between the adapters, each with its reason at the call. */
  ignoreAttributes?: readonly string[];
  /** Selectors of controls smaller than 24 by 24 px that WCAG 2.5.8 exempts, each with its reason at the call. */
  smallTargets?: readonly string[];
  /** Gives each adapter a page of its own, because `prepare` opens a modal dialog, which makes everything beside it inert. */
  modal?: boolean;
}

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * What one adapter renders, one line per element: tag, Hawiyah classes, state and ARIA attributes and own text.
 * References are resolved to the text or class they point at, because every adapter generates its own ids. The wrapper
 * elements of Angular and of the fixtures, and empty regions that the stylesheet hides, are left out.
 */
export async function markup(page: Page, adapter: Adapter, ignore: readonly string[] = []): Promise<string[]> {
  return section(page, adapter).locator('.fixture-root').evaluate((root, ignored) => {
    const generic = new Set(['div', 'span']);
    const quietWhenFalse = new Set(['aria-invalid', 'aria-disabled', 'aria-current', 'aria-readonly', 'aria-required', 'aria-busy', 'aria-hidden', 'aria-haspopup']);
    const references = new Set(['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-errormessage', 'aria-owns', 'aria-details', 'for', 'list', 'headers']);
    const kept = /^(role|type|href|name|value|dir|lang|open|hidden|inert|checked|disabled|required|readonly|multiple|tabindex|scope|colspan|for|min|max|step|pattern|inputmode|autocomplete|placeholder|maxlength|target|rel|cite|alt|headers|list|aria-.+|data-(?!hw|v-|testid|fixture|reactroot|ng).+)$/;
    const words = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();
    const classes = (node: Element) => [...node.classList].filter((name) => name.startsWith('hw-')).sort();
    const describe = (id: string) => {
      const target = document.getElementById(id);
      return target ? words(target.textContent) || classes(target).join('.') || target.localName : `missing #${id}`;
    };
    const lines: string[] = [];
    const visit = (node: Element, depth: number) => {
      const own = classes(node);
      const box = generic.has(node.localName) || node.localName.includes('-');
      const attributes: string[] = [];
      for (const { name, value } of [...node.attributes].sort((a, b) => a.name.localeCompare(b.name))) {
        if (!kept.test(name) || ignored.includes(name) || (quietWhenFalse.has(name) && value === 'false')) continue;
        if (name === 'tabindex' && value === '0' && node.matches('a[href], button, input, select, textarea, summary')) continue;
        // React writes the empty value of an input that it controls.
        if (node.localName === 'input' && name === 'value' && value === '') continue;
        // The href of an in-page link and the name of a radio group may hold a generated id.
        const shown = references.has(name) ? value.split(/\s+/).filter(Boolean).map(describe).join(' + ')
          : name === 'href' && value.startsWith('#') ? `#${describe(decodeURIComponent(value.slice(1)))}`
          : name === 'name' ? '' : value;
        attributes.push(shown === '' ? name : `${name}="${shown}"`);
      }
      const text = words([...node.childNodes].filter((child) => child.nodeType === Node.TEXT_NODE).map((child) => child.textContent).join(' '));
      const hiddenRegion = !node.childElementCount && !text && getComputedStyle(node).display === 'none' && node.localName !== 'input';
      // What a form submits is tested by its FormData, not by the hidden inputs an adapter uses for it.
      if (hiddenRegion || node.matches('input[type="hidden"]')) return;
      // The element of an Angular component without a class of its own carries the component's inputs, not markup. An Angular
      // control inside a Field keeps a frame of its own, which is a plain box while no text stands around the control.
      const wrapper = !own.length && !text && (node.localName.includes('-') || (box && !attributes.length))
        || node.matches('.hw-field .hw-field:not(fieldset, :has(> .hw-label, > .hw-choice, > .hw-hint, > .hw-error))');
      if (!wrapper) lines.push(`${'  '.repeat(depth)}${box ? 'box' : node.localName}${own.map((name) => `.${name}`).join('')}${attributes.length ? ` [${attributes.join(', ')}]` : ''}${text ? ` ${text}` : ''}`);
      if (node.localName === 'svg') return;
      for (const child of node.children) visit(child, wrapper ? depth : depth + 1);
    };
    for (const child of root.children) visit(child, 0);
    return lines;
  }, [...ignore]);
}

/** Tabs through one adapter's section and returns the controls whose look does not change when they take focus. */
async function withoutFocusIndicator(page: Page, adapter: Adapter): Promise<string[]> {
  const root = section(page, adapter).locator('.fixture-root');
  const look = () => root.evaluate((element) => {
    const node = document.activeElement;
    if (!node || !element.contains(node)) return null;
    // The indicator may be drawn by the control, by its label or by the box around it.
    const chain = [node, node.nextElementSibling, node.parentElement, node.closest('label'), node.closest('.hw-field, .hw-input-group, .hw-tag-input')].filter((part): part is Element => Boolean(part));
    const read = () => chain.map((part) => ['', '::before', '::after'].map((pseudo) => {
      const style = getComputedStyle(part, pseudo || undefined);
      return [style.outlineStyle === 'none' ? '' : `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`, style.boxShadow, style.borderColor, style.borderWidth, style.backgroundColor, style.backgroundSize, style.textDecorationLine].join('|');
    }).join(';')).join('\n');
    const name = `${node.localName}.${[...node.classList].join('.')} ${(node.getAttribute('aria-label') ?? node.textContent ?? '').trim().slice(0, 40)}`;
    const focused = read();
    (node as HTMLElement).blur();
    const rest = read();
    (node as HTMLElement).focus();
    return { name, changed: focused !== rest };
  });
  await root.evaluate((element) => {
    const start = document.createElement('button');
    start.id = 'focus-start';
    // Everything beside a modal dialog is inert, so there the way begins inside.
    const dialog = element.querySelector('dialog[open]');
    if (dialog) dialog.prepend(start); else element.before(start);
    start.focus();
  });
  const plain: string[] = [];
  const total = await root.locator('a[href], button, input, select, textarea, summary, [tabindex="0"]').count();
  for (let step = 0; step < total + 1; step++) {
    await page.keyboard.press('Tab');
    const result = await look();
    if (!result) break;
    if (!result.changed) plain.push(result.name);
  }
  await page.evaluate(() => document.getElementById('focus-start')?.remove());
  return plain;
}

/**
 * The checks that every component passes in every adapter: the WCAG rules of axe in Arabic and English, light and dark;
 * no sideways scrolling and no undersized target at 320 px; the same markup and the same height as the vanilla rendering;
 * a visible focus indicator, in forced colours too; and nothing that keeps moving under reduced motion.
 */
export function qualityCases(id: string, { prepare, ignoreAttributes = [], smallTargets = [], modal = false }: QualityOptions = {}): void {
  /** Opens the case, with one adapter after the other for a modal dialog, and calls `check` with the adapters on the page. */
  const each = async (page: Page, options: OpenOptions, check: (adapters: readonly Adapter[]) => Promise<void>) => {
    for (const adapters of modal ? ADAPTERS.map((adapter) => [adapter]) : [ADAPTERS]) {
      await openCase(page, id, { ...options, adapters });
      for (const adapter of adapters) await prepare?.(page, adapter);
      // A panel that still fades in has the colours of what is behind it as well.
      await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity).map((animation) => animation.finished)).then(() => undefined));
      await check(adapters);
    }
  };

  for (const lang of ['ar', 'en'] as const) for (const mode of ['light', 'dark'] as const)
    test(`${id} quality: no accessibility violation (${lang}, ${mode})`, async ({ page }) => {
      await each(page, { lang, mode }, async (adapters) => {
        const { violations } = await new AxeBuilder({ page }).include('#fixture').withTags(WCAG).analyze();
        expect(violations.map((rule) => ({ rule: rule.id, nodes: rule.nodes.map((node) => `${node.target.join(' ')} ${node.failureSummary}`) })), adapters.join()).toEqual([]);
      });
    });

  for (const lang of ['ar', 'en'] as const)
    test(`${id} quality: fits 320 px with targets of at least 24 px (${lang})`, async ({ page }) => {
      await each(page, { lang, viewport: { width: 320, height: 800 } }, async () => {
        // An open dialog has a frame of its own, which hides from the page what does not fit.
        expect(await page.evaluate(() => Math.max(...[document.documentElement, ...document.querySelectorAll('dialog[open], dialog[open] .hw-dialog-body')].map((frame) => frame.scrollWidth - frame.clientWidth))), 'sideways overflow').toBeLessThanOrEqual(0);
        const small = await page.locator('#fixture').evaluate((root, exempt) => [...root.querySelectorAll<HTMLElement>('a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex="0"]')].flatMap((node) => {
          if (exempt.some((selector) => node.matches(selector)) || !node.checkVisibility({ visibilityProperty: true })) return [];
          // A link inside a sentence is exempt; a checkbox or radio is pressed through its label too.
          if (node.localName === 'a' && getComputedStyle(node).display === 'inline') return [];
          const target = node.matches('input[type="checkbox"], input[type="radio"]') ? node.closest('label') ?? node : node;
          const { width, height } = target.getBoundingClientRect();
          return width < 23.5 || height < 23.5 ? [`${node.closest('section')?.dataset.adapter}: ${node.localName}.${node.className} ${Math.round(width)}x${Math.round(height)}`] : [];
        }), [...smallTargets]);
        expect(small, 'targets under 24 px').toEqual([]);
      });
    });

  for (const lang of ['ar', 'en'] as const)
    test(`${id} quality: the four adapters render the same markup and height (${lang})`, async ({ page }) => {
      const lines: Partial<Record<Adapter, string[]>> = {}, heights: Record<string, number> = {};
      await each(page, { lang }, async (adapters) => {
        for (const adapter of adapters) {
          lines[adapter] = await markup(page, adapter, ignoreAttributes);
          heights[adapter] = (await section(page, adapter).locator('.fixture-root').boundingBox())!.height;
        }
      });
      expect(lines.vanilla!.length).toBeGreaterThan(0);
      for (const adapter of ADAPTERS) expect.soft(lines[adapter], `${adapter} against vanilla`).toEqual(lines.vanilla);
      for (const adapter of ADAPTERS) expect.soft(Math.abs(heights[adapter]! - heights['vanilla']!), `${adapter} height ${heights[adapter]} against ${heights['vanilla']}`).toBeLessThanOrEqual(1);
    });

  for (const forcedColors of ['none', 'active'] as const)
    test(`${id} quality: every control shows its focus (forced colours ${forcedColors})`, async ({ page }) => {
      await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' });
      await each(page, {}, async (adapters) => {
        for (const adapter of adapters) expect.soft(await withoutFocusIndicator(page, adapter), adapter).toEqual([]);
        // A ring that says "busy" stands still and fades (--hw-animation-busy). Nothing else moves without an end, a skeleton neither.
        const endless = await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running' && animation.effect?.getComputedTiming().iterations === Infinity && ((animation as CSSAnimation).animationName !== 'hw-pulse' || (animation.effect as KeyframeEffect).target?.matches('.hw-skeleton'))).length);
        expect(endless, 'endless animations under reduced motion').toBe(0);
      });
    });
}
