// Pages on paper (packages/styles/src/components/print.css and the light values of tokens.css). Chromium writes the PDF of a
// confirmation, the page of a service, a table of one hundred rows and an article; the three browsers show the same rules
// in print emulation at the width of a sheet of A4 with its margins.
import { existsSync, readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { notOnPaper, onPaper } from '../../apps/fixture-host/src/shared/print';
import { pdfPages } from './pdf';
import { ADAPTERS, openCase, section, type Adapter, type OpenOptions } from './support';

const SHEET = { width: 718, height: 1047 };
const margin = { top: '1cm', right: '1cm', bottom: '1cm', left: '1cm' };
const rows = Array.from({ length: 100 }, (_, index) => `REQ-${String(index + 1).padStart(3, '0')}`);

interface Paper { case: string; pages: readonly [number, number]; on: Record<'en' | 'ar', readonly string[]>; off: Record<'en' | 'ar', readonly string[]> }
const same = (list: readonly string[]) => ({ en: list, ar: list });
const papers: Paper[] = [
  {
    case: 'confirmation-panel', pages: [1, 1],
    on: { en: ['HW-2026-004512', 'Your licence request was sent', 'What happens next'], ar: ['HW-2026-004512', 'ماذا بعد الإرسال'] },
    off: { en: ['Print this page', 'Go to my requests'], ar: ['طباعة الصفحة', 'الانتقال إلى طلباتي'] },
  },
  { case: 'print-service', pages: [2, 4], on: { en: [...onPaper, 'Service details'], ar: [...onPaper, 'تفاصيل الخدمة'] }, off: { en: [...notOnPaper, 'Start the service', 'Sign in'], ar: [...notOnPaper, 'بدء الخدمة', 'تسجيل الدخول'] } },
  { case: 'print-table', pages: [5, 6], on: same(rows), off: same([]) },
  {
    case: 'print-article', pages: [2, 3], off: same(['#fees']),
    on: same(['GUIDE-1', 'PART-1', 'PART-2', 'PART-3', 'PART-4', 'FIGURE-1', 'FEE-100', 'FEE-400', 'https://rules.example.test/shops', 'https://forms.example.test/licence', 'https://contact.example.test/offices']),
  },
];

async function pdf(page: Page, id: string, options: OpenOptions): Promise<{ text: string; drawing: string }[]> {
  await openCase(page, id, options);
  return pdfPages(await page.pdf({ format: 'A4', margin }));
}
const missing = (text: string, list: readonly string[]) => list.filter((entry) => !text.includes(entry.replaceAll(/\s/gu, '')));

for (const paper of papers) {
  for (const lang of ['en', 'ar'] as const) {
    for (const adapter of ADAPTERS) {
      test(`[${paper.case}] ${adapter}, ${lang}: the PDF holds the whole page on light paper`, async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'Only Chromium writes a PDF.');
        const light = await pdf(page, paper.case, { lang, adapters: [adapter] });
        expect(light.length).toBeGreaterThanOrEqual(paper.pages[0]);
        expect(light.length).toBeLessThanOrEqual(paper.pages[1]);
        const text = light.map((sheet) => sheet.text).join('');
        expect(missing(text, paper.on[lang]), 'missing on paper').toEqual([]);
        expect(paper.off[lang].filter((entry) => !missing(text, [entry]).length), 'left out on paper').toEqual([]);
        // The name of a column stands on each sheet, also where it is the button that sorts, and no row comes twice.
        if (paper.case === 'print-table') {
          expect(light.map((sheet) => sheet.text.split('HEAD-ROW').length - 1)).toEqual(light.map(() => 1));
          expect(rows.filter((row) => text.split(row).length !== 2)).toEqual([]);
        }
        // From dark the same sheets come out: every colour that is drawn is that of the light page.
        const dark = await pdf(page, paper.case, { lang, mode: 'dark', adapters: [adapter] });
        expect(dark.map((sheet, index) => sheet.drawing === light[index]?.drawing), 'sheets that are the same from dark').toEqual(light.map(() => true));
      });
    }
  }
}

/** What stands on the sheet, read from the layout: the text in view, what is cut off, the text on a coloured fill, and the
 * parts that would stay in view while a page scrolls. */
const sheet = (root: Locator) => root.evaluate((element) => {
  const texts: string[] = [], cut: string[] = [], filled: string[] = [], fixed: string[] = [];
  const name = (node: Element) => `${node.tagName.toLowerCase()}${[...node.classList].map((part) => `.${part}`).join('')}`;
  const shown = (node: Element) => node.checkVisibility({ visibilityProperty: true });
  const edges = element.getBoundingClientRect();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text, range = document.createRange();
    if (!node.data.trim() || !shown(node.parentElement!)) continue;
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    // Text for a screen reader is one pixel wide.
    if (node.parentElement!.getBoundingClientRect().width <= 1 || !box.width) continue;
    texts.push(node.data.trim());
    if (box.left < edges.left - 1 || box.right > edges.right + 1) cut.push(`${name(node.parentElement!)}: ${node.data.trim().slice(0, 60)}`);
    for (let at: Element | null = node.parentElement; at && at !== element; at = at.parentElement) {
      const style = getComputedStyle(at);
      // A part that keeps its colour on paper: here the colour is the content.
      if (style.getPropertyValue('print-color-adjust') === 'exact') break;
      if (style.backgroundImage === 'none' && /^(transparent|rgba\(0, 0, 0, 0\))$/u.test(style.backgroundColor)) continue;
      if (style.backgroundImage !== 'none' || style.backgroundColor !== 'rgb(255, 255, 255)') filled.push(`${name(at)}: ${style.backgroundColor} ${style.backgroundImage.slice(0, 40)}`);
      break;
    }
  }
  for (const node of element.querySelectorAll<HTMLElement>('*')) {
    const { overflowX, overflowY, position } = getComputedStyle(node);
    if (/^(sticky|fixed)$/u.test(position) && shown(node)) fixed.push(name(node));
    if ((overflowX === 'visible' && overflowY === 'visible') || node.clientWidth <= 1 || node.clientHeight <= 1 || !shown(node)) continue;
    if (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1) cut.push(`${name(node)} shows ${node.clientWidth} × ${node.clientHeight} of ${node.scrollWidth} × ${node.scrollHeight}`);
  }
  return { texts: texts.join('\n'), cut: [...new Set(cut)], filled: [...new Set(filled)], fixed };
});
/** The page as paper shows it. On paper no transition runs, and in the emulation one that has begun goes on. */
async function onSheet(page: Page, id: string, options: OpenOptions = {}): Promise<void> {
  await page.emulateMedia({ media: null, reducedMotion: 'reduce' });
  await openCase(page, id, { viewport: SHEET, ...options });
  await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
}

const shown = ['confirmation-panel', 'print-service', 'print-table', 'print-article', 'step-progress', 'summary-list', 'results-view', 'request-list', 'shared-rules', 'LOOK-01', 'LOOK-02', 'LOOK-03', 'icon'];
for (const id of shown) {
  test(`[${id}] on paper nothing is cut off or fixed, and no text stands on a fill`, async ({ page }) => {
    await onSheet(page, id, { lang: 'ar', mode: 'dark' });
    for (const adapter of ADAPTERS) {
      if (!(await section(page, adapter).count())) continue;
      const { cut, filled, fixed } = await sheet(section(page, adapter));
      expect({ cut, filled, fixed }, adapter).toEqual({ cut: [], filled: [], fixed: [] });
    }
  });
}

test('[print-service] paper leaves out the controls of the page and opens what is closed', async ({ page }) => {
  await openCase(page, 'print-service', { viewport: SHEET });
  for (const adapter of ADAPTERS) await expect(section(page, adapter).locator('.hw-portal-masthead'), adapter).toHaveCSS('position', 'sticky');
  await onSheet(page, 'print-service');
  for (const adapter of ADAPTERS) {
    const { texts } = await sheet(section(page, adapter));
    // The text of a field is no text of the page; the PDF holds it.
    expect(missing(texts.replaceAll(/\s/gu, ''), onPaper.filter((entry) => entry !== 'REMARKS-END')), adapter).toEqual([]);
    expect(notOnPaper.filter((entry) => texts.includes(entry)), adapter).toEqual([]);
    await expect(section(page, adapter).locator('.hw-portal-masthead'), adapter).toHaveCSS('position', 'static');
    await expect(section(page, adapter).locator('button.hw-button:visible'), adapter).toHaveCount(0);
  }
});

// The guide moves from docs/unreleased to docs with the release.
const guide = ['unreleased/guides', 'guides'].map((folder) => new URL(`../../docs/${folder}/printing.md`, import.meta.url)).find((file) => existsSync(file))!;
const recipe = /title="print-page\.js"\n([^]*?)```/u.exec(readFileSync(guide, 'utf8'))![1]!.replace('export ', '');
test('[print-service] the function of the guide opens what an older browser prints closed, and the page is as before', async ({ page }) => {
  await openCase(page, 'print-service');
  for (const adapter of ADAPTERS) {
    const parts = section(page, adapter).locator('.hw-accordion-item, .hw-collapsible');
    const open = () => parts.evaluateAll((list) => list.map((part) => (part as HTMLDetailsElement).open));
    await section(page, adapter).locator('.hw-accordion-trigger').first().click();
    await expect.poll(open, adapter).toEqual([true, false, false]);
    const printed = await parts.evaluateAll(async (list, code) => {
      const { supports } = CSS, { print } = window;
      let state: boolean[] = [];
      CSS.supports = () => false;
      // As on a phone, where the page goes on while it is printed: the parts report that they opened.
      window.print = () => { setTimeout(() => { state = list.map((part) => (part as HTMLDetailsElement).open); dispatchEvent(new Event('afterprint')); }, 200); };
      new Function(`${code} printPage();`)();
      await new Promise((done) => { setTimeout(done, 500); });
      Object.assign(CSS, { supports }); Object.assign(window, { print });
      return state;
    }, recipe);
    expect(printed, adapter).toEqual([true, true, true]);
    expect(await open(), adapter).toEqual([true, false, false]);
    // The parts still answer the reader.
    await section(page, adapter).locator('.hw-accordion-trigger').nth(1).click();
    await expect.poll(open, adapter).toEqual([true, true, false]);
  }
});

test('[print-service] data-hw-print="show" prints a side navigation, after the main column', async ({ page }) => {
  await onSheet(page, 'print-service');
  for (const adapter of ADAPTERS) {
    const navigation = section(page, adapter).locator('.hw-side-navigation'), column = section(page, adapter).locator('.hw-sidebar');
    await navigation.evaluate((node) => { node.setAttribute('data-hw-print', 'show'); });
    await expect(navigation, adapter).toBeVisible();
    const boxes = await column.evaluate((node) => [node, ...node.children].map((part) => { const { top, bottom, width } = part.getBoundingClientRect(); return { top, bottom, width: Math.round(width) }; }));
    expect(boxes[1]!.top, adapter).toBeGreaterThanOrEqual(boxes[2]!.bottom);
    expect([boxes[1]!.width, boxes[2]!.width], adapter).toEqual([boxes[0]!.width, boxes[0]!.width]);
    // The buttons inside a part that is shown stay out.
    await section(page, adapter).locator('.hw-service-details').evaluate((node) => { node.setAttribute('data-hw-print', 'show'); });
    await expect(section(page, adapter).locator('.hw-service-details button'), adapter).toBeHidden();
  }
});

const openDialog = async (page: Page, adapter: Adapter) => {
  await section(page, adapter).getByRole('button', { name: 'Read the conditions' }).click();
  await expect(page.locator('dialog:modal')).toBeVisible();
};
test('[print-service] an open dialog is the whole paper, in full length', async ({ page, browserName }) => {
  for (const adapter of ADAPTERS) {
    await page.emulateMedia({ media: null });
    await openCase(page, 'print-service', { adapters: [adapter], viewport: SHEET });
    await openDialog(page, adapter);
    if (browserName === 'chromium') {
      const text = pdfPages(await page.pdf({ format: 'A4', margin })).map((part) => part.text);
      expect(text.length, adapter).toBeGreaterThan(1);
      expect(missing(text.join(''), Array.from({ length: 60 }, (_, index) => `RULE-${index + 1}.`)), adapter).toEqual([]);
      expect(text.join(''), adapter).not.toContain('TAB-OPEN');
    }
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
    const dialog = await page.locator('dialog:modal').evaluate((node) => ({ width: Math.round(node.getBoundingClientRect().width), page: document.documentElement.clientWidth, whole: node.scrollHeight <= node.clientHeight + 1 }));
    expect(dialog, adapter).toEqual({ width: dialog.page, page: dialog.page, whole: true });
    await expect(section(page, adapter).locator('.hw-service-details'), adapter).toBeHidden();
    // Whoever leaves the dialog out gets the page behind it.
    await page.locator('dialog:modal').evaluate((node) => { node.setAttribute('data-hw-print', 'hide'); });
    await expect(section(page, adapter).locator('.hw-service-details'), adapter).toBeVisible();
  }
});
test('[print-service] an open navigation drawer does not take the place of the page', async ({ page }) => {
  await openCase(page, 'print-service', { adapters: ['vanilla'], viewport: SHEET });
  for (const markup of ['<dialog class="hw-dialog hw-drawer hw-navigation-drawer">Menu</dialog>', '<hw-navigation-drawer class="hw-navigation-drawer-host"><hw-drawer><dialog class="hw-dialog hw-drawer">Menu</dialog></hw-drawer></hw-navigation-drawer>']) {
    await page.emulateMedia({ media: null });
    await page.evaluate((html) => {
      document.getElementById('drawer')?.remove();
      const holder = Object.assign(document.createElement('div'), { id: 'drawer', innerHTML: html });
      document.body.append(holder); holder.querySelector('dialog')!.showModal();
    }, markup);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#drawer dialog')).toBeHidden();
    await expect(section(page, 'vanilla').locator('.hw-service-details')).toBeVisible();
  }
});

test('[print-table] a height that the application gives a table does not cut it off on paper', async ({ page }) => {
  await openCase(page, 'print-table', { viewport: SHEET });
  await page.addStyleTag({ content: 'body .hw-table-wrap { block-size: 20rem; max-block-size: 20rem; overflow: auto; }' });
  await page.emulateMedia({ media: 'print' });
  for (const adapter of ADAPTERS) expect((await sheet(section(page, adapter))).cut, adapter).toEqual([]);
});

test('[print-article] the address stands behind a link that leads to another site, in its own direction', async ({ page }) => {
  for (const lang of ['en', 'ar'] as const) {
    await page.emulateMedia({ media: null });
    await openCase(page, 'print-article', { lang, viewport: SHEET });
    const links = section(page, 'react').locator('.hw-prose a');
    const behind = () => links.evaluateAll((list) => list.map((link) => getComputedStyle(link, '::after').content));
    // The link that opens a new window has its arrow on the screen.
    expect((await behind()).map((content) => content !== 'none'), 'on the screen').toEqual([false, true, false, false]);
    await page.emulateMedia({ media: 'print' });
    // A browser gives the address or the attribute that holds it.
    expect((await behind()).map((content) => /attr\(href\)|https:/u.test(content)), 'on paper').toEqual([true, true, false, true]);
  }
});
