// The page of the archive for teams without npm: two tags, one stylesheet and one script, and nothing of its own. It is
// served from the built packages, with and without a content policy.
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { CONTENT_POLICY, POLICY_WITHOUT_ATTRIBUTES, serve, watch } from './serve';

const packages = new URL('../../packages/', import.meta.url);
const example = readFileSync(new URL('vanilla/browser/example.html', packages), 'utf8');
const policies: Record<string, string | undefined> = { plain: undefined, guide: CONTENT_POLICY, strict: POLICY_WITHOUT_ATTRIBUTES };
const tag = /<script src="hawiyah\.min\.js"[^>]*><\/script>/u;
/** Pages beside the example: the script twice, and both stylesheets. */
const pages: Record<string, string> = {
  'example.html': example,
  'twice.html': example.replace(tag, (script) => script + script),
  'sheets.html': '<!doctype html><link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="styles.min.css">',
};
let server: Awaited<ReturnType<typeof serve>>;
test.beforeAll(async () => {
  server = await serve((path) => {
    const file = path.replace(/^\/[^/]*\//u, '');
    if (pages[file]) return pages[file];
    const place = new URL(file === 'hawiyah.min.js' ? `vanilla/dist/browser/${file}` : `styles/dist/${file}`, packages);
    return existsSync(place) ? readFileSync(place) : undefined;
  }, (path): Record<string, string> => {
    const policy = policies[path.split('/')[1]!];
    return policy ? { 'content-security-policy': policy } : {};
  });
});
test.afterAll(() => server.close());

/** Opens a page of the server under one of the policies. The function that it returns gives what the page reported. */
async function open(page: Page, policy: string, file = 'example.html'): Promise<() => Promise<string[]>> {
  const problems = await watch(page);
  await page.goto(`${server.address}/${policy}/${file}`);
  return problems;
}

for (const policy of Object.keys(policies)) {
  test(`BROWSER-FILE-07 ${policy}: a page with two tags has tabs, a dialog, a table, a combobox and a date picker`, async ({ page }) => {
    expect(example.match(/<script|<style| style=| on\w+=/gu), 'the page has one script and no code of its own').toEqual(['<script']);
    const problems = await open(page, policy);
    expect(await page.evaluate(() => { const icon = getComputedStyle(document.querySelector('.hw-icon')!); return icon.maskImage || icon.webkitMaskImage; })).toContain('/assets/icons/');

    const rows = page.locator('.hw-data-table tbody tr > :nth-child(2)'), sort = page.getByRole('button', { name: 'الخدمة' });
    await sort.click();
    await expect(page.locator('th[data-hw-key="service"]')).toHaveAttribute('aria-sort', 'ascending');
    await expect(rows).toHaveText(['تحديث الملف الشخصي', 'تغيير العنوان', 'نسخة من مستند']);

    const opener = page.getByRole('button', { name: 'طلب جديد' }), dialog = page.getByRole('dialog', { name: 'طلب جديد' });
    await opener.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await page.getByRole('tab', { name: 'الطلبات' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'الموعد' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'الموعد' })).toBeVisible();

    const branch = page.getByRole('combobox', { name: 'الفرع' });
    await branch.fill('جد');
    await expect(page.getByRole('option')).toHaveText(['جدة']);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(branch).toHaveValue('جدة');
    await expect(page.locator('input[name="branch"]')).toHaveValue('jeddah');

    const date = page.getByRole('textbox', { name: 'تاريخ الموعد' });
    await date.fill('2026-03-12');
    await page.getByRole('button', { name: 'فتح التقويم' }).click();
    await expect(page.locator('[data-hw-date="2026-03-12"]')).toBeFocused();
    await page.locator('[data-hw-date="2026-03-15"]').click();
    await expect(page.locator('input[name="appointment"]')).toHaveValue('2026-03-15');

    expect(await problems()).toEqual([]);
  });
}

for (const width of [320, 1280]) {
  test(`BROWSER-FILE-10 ${width} px: the example page keeps its margins, and its dialog stands in the middle of the window`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    // The dialog moves while it opens.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'plain');
    const opener = page.getByRole('button', { name: 'طلب جديد' }), heading = page.getByRole('heading', { level: 1 });
    const boxes = [await heading.boundingBox(), await opener.boundingBox()].map((box) => box!);
    expect(Math.min(...boxes.map((box) => box.y)), 'space above the first line').toBeGreaterThanOrEqual(16);
    expect(Math.max(...boxes.map((box) => box.x + box.width)), 'space at the start of the line').toBeLessThanOrEqual(width - 16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await opener.click();
    const box = (await page.getByRole('dialog', { name: 'طلب جديد' }).boundingBox())!;
    expect(Math.abs(box.y - (800 - box.y - box.height)), `the dialog stands at ${box.y} px and is ${box.height} px high`).toBeLessThanOrEqual(2);
  });
}

test('BROWSER-FILE-08: a page that has the script twice starts each component once', async ({ page }) => {
  expect(pages['twice.html']!.match(/<script/gu)).toHaveLength(2);
  const problems = await open(page, 'guide', 'twice.html');
  await page.evaluate(() => { const changes: unknown[] = []; Object.assign(window, { changes }); document.addEventListener('hw:change', (event) => changes.push((event as CustomEvent).detail)); });
  await page.getByRole('tab', { name: 'الموعد' }).click();
  expect(await page.evaluate(() => (window as unknown as { changes: unknown[] }).changes)).toEqual([{ value: 'appointment' }]);
  expect(await problems()).toEqual([]);
});

test('BROWSER-FILE-09: content that another script adds starts as well', async ({ page }) => {
  const problems = await open(page, 'guide');
  await page.evaluate(() => { document.querySelector('main')!.insertAdjacentHTML('beforeend', '<div class="hw-tabs" id="added" data-hw="tabs" data-hw-overflow-label="More"><div class="hw-tab-list" role="tablist" aria-label="Added"><button class="hw-tab" type="button" role="tab" id="added-one" aria-controls="added-first" aria-selected="true" data-hw-value="one">One</button><button class="hw-tab" type="button" role="tab" id="added-two" aria-controls="added-second" aria-selected="false" data-hw-value="two">Two</button></div><div class="hw-tab-panel" role="tabpanel" id="added-first" aria-labelledby="added-one">First</div><div class="hw-tab-panel" role="tabpanel" id="added-second" aria-labelledby="added-two" hidden>Second</div></div>'); });
  await page.getByRole('tab', { name: 'Two' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Two' })).toBeVisible();
  expect(await problems()).toEqual([]);
});

test('MIN-CSS-03: a browser reads the same rules in styles.min.css as in styles.css', async ({ page }) => {
  await open(page, 'plain', 'sheets.html');
  const [full, short] = await page.evaluate(() => {
    // A browser keeps a condition and a value with var() as they are written, also the spaces that mean nothing in them.
    const plain = (text: string) => text.replace(/\s+/gu, ' ').replace(/ ?, ?/gu, ',').replace(/([(:]) /gu, '$1').replace(/ \)/gu, ')').trim();
    const read = (rules: CSSRuleList): string[] => [...rules].flatMap((rule) => {
      const { selectorText, style, conditionText, cssRules } = rule as CSSStyleRule & CSSMediaRule;
      const own = style ? [...style].map((name) => `${name}: ${plain(style.getPropertyValue(name))} ${style.getPropertyPriority(name)}`) : [];
      return [`${rule.constructor.name} ${selectorText ?? plain(conditionText ?? '')} { ${own.join('; ')} }`, ...(cssRules ? read(cssRules) : [])];
    });
    return [...document.styleSheets].map((sheet) => read(sheet.cssRules));
  });
  expect(full!.length).toBeGreaterThan(1000);
  // Rule by rule, so that a failure names the rule instead of both sheets.
  expect(short!.filter((rule, index) => rule !== full![index]).slice(0, 5)).toEqual([]);
  expect(short!.length).toBe(full!.length);
});
