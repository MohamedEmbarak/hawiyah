import { expect, test } from '@playwright/test';
import { openFixture } from './style-fixture';

// The documented Drawer markup (docs/components/drawer.md and drawer.ar.md), which is also what
// the React, Vue and Angular adapters render: a header with the dialog header class, the dialog
// body, then the footer. The drawer header ends in a rule, so the body text must not touch it.
const texts = {
  en: { title: 'Request details', close: 'Close', body: 'Your request was received and is waiting for review.', done: 'Done' },
  ar: { title: 'تفاصيل الطلب', close: 'إغلاق', body: 'استُلم طلبك، وهو بانتظار المراجعة.', done: 'تم' },
};
const drawer = (lang: 'en' | 'ar', side: string, header = 'header', classes = 'hw-dialog hw-drawer') => {
  const text = texts[lang];
  return `<dialog class="${classes}" id="drawer" data-hw="drawer" data-side="${side}" aria-labelledby="drawer-title">
  <${header} class="hw-dialog-header">
    <h2 id="drawer-title">${text.title}</h2>
    <button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>
  </${header}>
  <div class="hw-dialog-body">
    <p>${text.body}</p>
  </div>
  <footer class="hw-dialog-footer">
    <button class="hw-button" type="button" data-variant="primary" data-size="md">${text.done}</button>
  </footer>
</dialog>`;
};

for (const lang of ['en', 'ar'] as const) for (const mode of ['light', 'dark'] as const) {
  test(`drawer body text clears the header rule on every side (${lang}, ${mode})`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [1280, 360]) for (const side of ['end', 'start', 'bottom']) {
      await page.setViewportSize({ width, height: 800 });
      await openFixture(page, drawer(lang, side), { lang, mode, name: `drawer-spacing-${lang}-${mode}-${side}-${width}` });
      const dialog = page.locator('#drawer');
      await dialog.evaluate(node => (node as HTMLDialogElement).showModal());
      const header = dialog.locator(':scope > header'), body = dialog.locator(':scope > .hw-dialog-body');
      const rule = await header.evaluate(node => { const style = getComputedStyle(node); return { width: style.borderBlockEndWidth, style: style.borderBlockEndStyle, padding: style.paddingBlockEnd }; });
      expect(rule, `${side} at ${width}px`).toEqual({ width: '1px', style: 'solid', padding: '24px' });
      // The body opens with the same space that the header leaves above its rule.
      await expect(body, `${side} at ${width}px`).toHaveCSS('padding-top', rule.padding);
      const line = (await header.boundingBox())!, text = (await body.locator('p').boundingBox())!;
      expect(text.y - (line.y + line.height), `${side} at ${width}px`).toBeGreaterThanOrEqual(24);
      await dialog.screenshot({ path: testInfo.outputPath(`drawer-${side}-${width}-${lang}-${mode}.png`), animations: 'disabled' });
    }
  });
}

test('the drawer body space follows only the ruled drawer header', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const top = async (markup: string, name: string) => {
    await openFixture(page, markup, { name });
    return page.locator('#drawer > .hw-dialog-body').evaluate(node => getComputedStyle(node).paddingTop);
  };
  // The header of a plain dialog has no rule and ends in its own padding. The body leaves 4px, so that the ring around its
  // first control is not cut off where the body scrolls.
  expect(await top(drawer('en', 'end', 'header', 'hw-dialog'), 'drawer-spacing-dialog')).toBe('4px');
  // A header that is not a header element or .hw-drawer-header carries no rule, so no other space is added.
  expect(await top(drawer('en', 'end', 'div'), 'drawer-spacing-div-header')).toBe('4px');
  // The navigation drawer keeps its own body padding.
  expect(await top(drawer('en', 'start', 'header', 'hw-dialog hw-drawer hw-navigation-drawer'), 'drawer-spacing-navigation')).toBe('0px');
});
