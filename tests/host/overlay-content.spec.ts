import { expect, test, type Locator, type Page } from '@playwright/test';
import { ADAPTERS, computed, openCase, section, type Adapter } from './support';

// The case overlay-content in a browser: when a movement ends, what is in the page meanwhile, and where the first focus goes. The
// durations are tokens, so a test makes them long, looks at the middle of a movement, and ends it.
const SLOW = 5000;
async function start(page: Page, adapter: Adapter, motion: 'slow' | 'none') {
  await page.emulateMedia({ reducedMotion: motion === 'none' ? 'reduce' : 'no-preference' }); await openCase(page, 'overlay-content', { adapters: [adapter], viewport: { width: 1280, height: 720 } });
  const root = section(page, adapter); let heard = '';
  if (motion === 'slow') await root.evaluate((theme, ms) => { for (const name of ['fast', 'normal', 'slow']) theme.style.setProperty(`--hw-duration-${name}`, `${ms}ms`); }, SLOW);
  return { root, button: (name: string) => root.getByRole('button', { name, exact: true }), hears: async (words: string, when?: string) => { heard = `${heard} ${words}`.trim(); await expect(root.locator('output'), when).toHaveText(heard); } };
}
/** The movements of the element itself, and their end. What moves inside it, as the spinner does, goes on. */
const motions = (element: Locator) => element.evaluate(node => node.getAnimations().map(animation => [(animation as CSSAnimation).animationName ?? (animation as CSSTransition).transitionProperty, animation.effect!.getComputedTiming().duration]));
/** How a panel comes in: by a transition where it leaves by one, by an animation elsewhere. */
const fadesIn = (browserName: string, animation: string) => [[browserName === 'chromium' ? 'opacity' : animation, SLOW]];
const finish = (element: Locator) => element.evaluate(node => { for (const animation of node.getAnimations({ subtree: true })) if ((animation.effect as KeyframeEffect).target === node) animation.finish(); });

for (const adapter of ADAPTERS) {
  test(`[POPOVER-MOTION-01] ${adapter}: a popover says that its movement has ended when it has, whatever moves inside it`, async ({ page, browserName }) => {
    const { root, button, hears } = await start(page, adapter, 'slow'), panel = root.locator('.hw-popover-panel'), field = root.getByRole('textbox', { name: 'Search the history' });
    await button('History').click(); await expect(panel).toBeVisible(); await hears('popover:true', 'the panel still fades in'); expect(await motions(panel)).toEqual(fadesIn(browserName, 'hw-panel-in'));
    expect(await panel.locator('.hw-spinner').evaluate(node => [node, ...node.children].some(part => part.getAnimations({ subtree: true }).some(animation => animation.effect!.getComputedTiming().endTime === Infinity)))).toBe(true);
    await finish(panel); await hears('popover:true:complete'); await field.fill('May');
    await button('History').click(); await expect(button('History')).toHaveAttribute('aria-expanded', 'false');
    // Chromium keeps the panel in view on its way out, where it takes no press. The others take it away at once.
    if (browserName === 'chromium') {
      await hears('popover:false', 'the panel still fades out'); expect(await computed(panel, ['display', 'pointer-events'])).toEqual({ display: 'block', 'pointer-events': 'none' }); expect((await motions(panel)).map(([name]) => name).sort()).toEqual(['display', 'opacity']);
      if (adapter !== 'vanilla') await expect(field).toHaveValue('May');
      // What turns back does so from where it is, and says only where it has arrived.
      const [seen, back] = await panel.evaluate(async node => {
        const frame = () => new Promise(resolve => { requestAnimationFrame(resolve); }), fade = node.getAnimations().find(animation => (animation as CSSTransition).transitionProperty === 'opacity')!; fade.currentTime = 2500; await frame();
        const half = Number(getComputedStyle(node).opacity); node.closest('.hw-popover')!.querySelector<HTMLElement>('[aria-expanded]')!.click(); await frame(); return [half, Number(getComputedStyle(node).opacity)];
      });
      expect(seen).toBeGreaterThan(0.05); expect(seen).toBeLessThan(0.95); expect(Math.abs(back! - seen!), `it turned back at ${seen} and stood at ${back}`).toBeLessThan(0.2);
      await hears('popover:true'); await finish(panel); await hears('popover:true:complete'); await expect(field).toHaveValue('May');
      await button('History').click(); await hears('popover:false'); await finish(panel); await hears('popover:false:complete');
    } else await hears('popover:false popover:false:complete');
    await expect(panel).toBeHidden(); if (adapter !== 'vanilla') await expect(field).toHaveCount(0);
  });

  test(`[OVERLAY-MOTION-01] ${adapter}: a dialog with something that moves for ever says that it stands, and both say so at once with reduced motion`, async ({ page }) => {
    const { root, button, hears } = await start(page, adapter, 'none'), dialog = root.locator('dialog[open]'), panel = root.locator('.hw-popover-panel');
    await button('Add a file').click(); await hears('dialog:true dialog:true:complete'); expect(await motions(dialog)).toEqual([]); await expect(dialog.locator('.hw-spinner')).toBeVisible();
    await page.keyboard.press('Escape'); await hears('dialog:false dialog:false:complete');
    await button('History').click(); await hears('popover:true popover:true:complete'); expect(await motions(panel)).toEqual([]); await button('History').click(); await hears('popover:false popover:false:complete'); await expect(panel).toBeHidden();
  });

  if (adapter !== 'vanilla') test(`[OVERLAY-CONTENT-07] ${adapter}: the content comes with the opening and takes the focus; it goes with the movement or stays`, async ({ page, browserName }) => {
    const { root, button, hears } = await start(page, adapter, 'slow'), dialog = root.locator('dialog.hw-dialog:not(.hw-drawer)'), drawer = root.locator('dialog.hw-drawer');
    const leave = async (overlay: Locator, opener: string) => { await page.keyboard.press('Escape'); await expect(button(opener)).toBeFocused(); await finish(overlay); };
    for (const overlay of [dialog, drawer]) { await expect(overlay.locator('input')).toHaveCount(0); await expect(overlay.locator('h2')).toHaveCount(1); }
    await button('Add a file').click(); const name = dialog.getByRole('textbox', { name: 'Name' }); await expect(name).toBeFocused(); await name.fill('Plan'); await finish(dialog); await hears('dialog:true dialog:true:complete');
    await page.keyboard.press('Escape'); await expect(button('Add a file')).toBeFocused();
    if (browserName === 'chromium') { await hears('dialog:false'); await expect(dialog.locator('input'), 'it leaves with its content').toHaveValue('Plan'); await finish(dialog); await hears('dialog:false:complete'); } else await hears('dialog:false dialog:false:complete');
    await expect(dialog.locator('input')).toHaveCount(0); await button('Add a file').click(); await expect(name).toBeFocused(); await expect(name).toHaveValue(''); await finish(dialog); await leave(dialog, 'Add a file'); await hears('dialog:true dialog:true:complete dialog:false dialog:false:complete');

    await button('Filter').click(); const city = drawer.getByRole('textbox', { name: 'City' }); await expect(city).toBeFocused(); await city.fill('Riyadh'); await finish(drawer); await leave(drawer, 'Filter'); await hears('drawer:true drawer:true:complete drawer:false drawer:false:complete');
    await expect(drawer.locator('input')).toHaveValue('Riyadh'); await button('Filter').click(); await expect(city).toBeFocused(); await expect(city).toHaveValue('Riyadh');
  });
}

test('[PANEL-MOTION-02] a menu and a tooltip fade like a popover, and are out of the way as soon as they close', async ({ page, browserName }) => {
  const { root, button } = await start(page, 'vanilla', 'slow'), menu = root.locator('.hw-menu-content'), hint = root.locator('.hw-tooltip');
  await button('Actions').click(); await expect(menu).toBeVisible(); expect(await motions(menu)).toEqual(fadesIn(browserName, 'hw-panel-in')); await finish(menu); await page.keyboard.press('Escape'); await expect(button('Actions')).toBeFocused();
  await button('Help').focus(); await expect(hint).toBeVisible(); expect(await motions(hint)).toEqual(fadesIn(browserName, 'hw-tooltip-in')); await finish(hint); await page.keyboard.press('Escape');
  for (const panel of [menu, hint]) {
    if (browserName === 'chromium') { expect((await motions(panel)).map(([name]) => name).sort()).toEqual(['display', 'opacity']); expect(await computed(panel, ['display', 'pointer-events'])).toEqual({ display: 'block', 'pointer-events': 'none' }); await finish(panel); }
    await expect(panel).toBeHidden();
  }
});
