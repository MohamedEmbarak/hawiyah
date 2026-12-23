import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { accessibilityTree, clipped, doubleTextSize, findRoles, inChromium, NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

/** One question of the case. The application keeps the status of the first, and `arrive` says where its answer is. */
const question = (page: Page, adapter: Adapter, index = 0) => {
  const root = section(page, adapter).locator('.hw-rating-feedback').nth(index), step = root.locator('.hw-rating-feedback-comment');
  return { root, step, heading: root.locator('h2'), summary: root.locator('.hw-rating-feedback-summary'), group: root.locator('.hw-rating'), stars: root.getByRole('radio'), reasons: step.locator('.hw-feedback-reasons:not([hidden]) input'), comment: root.locator('textarea'), send: step.locator('> button'), alert: root.locator('.hw-error'), thanks: root.locator('.hw-feedback-success'), live: root.locator('[role="status"]') };
};
const arrive = (page: Page, adapter: Adapter, status: 'idle' | 'loading' | 'error' | 'success') => section(page, adapter).evaluate((node, next) => (node as HTMLElement & { answer(status: string): void }).answer(next), status);
/** What is cut off. The glyph of a star is higher than its line in the font of Firefox, and nothing hides that part of it. */
const cutOff = async (page: Page, adapter: Adapter) => (await clipped(page, adapter)).filter((part) => !part.includes('★'));
/** The radios are out of sight, and the reader presses the star around them. */
const rate = async (page: Page, adapter: Adapter, rating: number, index = 0) => { const { group, send } = question(page, adapter, index); await group.locator('label').nth(rating - 1).click(); await expect(send).toBeVisible(); };

// The step with its reasons, after an answer that did not arrive, and a second question with its step open.
qualityCases('rating-feedback', {
  prepare: async (page, adapter) => {
    const { reasons, send, alert } = question(page, adapter);
    await rate(page, adapter, 2); await reasons.first().check(); await send.click(); await expect(send).toHaveAttribute('aria-busy', 'true');
    await arrive(page, adapter, 'error'); await expect(alert).toBeVisible(); await rate(page, adapter, 4, 1);
  },
  // Angular gives the comment field a name of its own, and Vue writes the state of a box as an attribute too.
  ignoreAttributes: ['name', 'value', 'checked'],
  // The stars and the numbers of others are the components Rating and RatingDisplay, whose adapters differ in their parts.
  // HTML holds the reasons for both kinds of rating and hides the ones that do not count.
  leaveOut: '.hw-rating, .hw-rating-display, .hw-feedback-reasons[hidden]',
});

for (const adapter of ADAPTERS) {
  test(`rating-feedback ${adapter} [RATINGFEEDBACK-02] [RATINGFEEDBACK-03] the whole way with the keyboard: rated, rated again, slow, failed, sent again, thanked for`, async ({ page }) => {
    await openCase(page, 'rating-feedback', { adapters: [adapter] });
    const { root, step, heading, summary, stars, reasons, comment, send, alert, thanks, live } = question(page, adapter), heard = page.locator('[data-hw-announcer][role="status"]');
    await expect(step).toBeHidden(); await stars.first().focus(); await page.keyboard.press('Space'); await expect(send).toBeVisible(); await expect(stars.first()).toBeFocused();
    await page.keyboard.press('ArrowDown'); await expect(stars.nth(1)).toBeChecked(); await expect(stars.nth(1)).toBeFocused(); await expect(reasons).toHaveCount(3);
    await page.keyboard.press('Tab'); await expect(reasons.first()).toBeFocused(); await page.keyboard.press('Space'); await expect(reasons.first()).toBeChecked();
    for (let stop = 0; stop < 3; stop++) await page.keyboard.press('Tab');
    await expect(comment).toBeFocused(); await page.keyboard.type('Two days'); await page.keyboard.press('Tab'); await expect(send).toBeFocused();
    // Back to the stars: another one has other reasons, and the comment stays.
    for (let stop = 0; stop < 5; stop++) await page.keyboard.press('Shift+Tab');
    await expect(stars.nth(1)).toBeFocused(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await expect(stars.nth(3)).toBeFocused(); await expect(reasons).toHaveCount(2); await expect(reasons.first()).not.toBeChecked(); await expect(comment).toHaveValue('Two days');
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Space'); await expect(reasons.nth(1)).toBeChecked(); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await expect(send).toBeFocused(); expect(await reported(page, adapter)).toEqual([]);
    await page.keyboard.press('Enter'); const value = { rating: 4, comment: 'Two days', reasons: ['clear'] };
    await expect(send).toHaveAttribute('aria-busy', 'true'); await expect(send).toBeFocused(); await expect(heard).toHaveText('Sending your answer');
    // Nothing counts while the answer is on its way: no second report, no other star, no other comment.
    await page.keyboard.press('Enter'); await question(page, adapter).group.locator('label').first().click({ force: true }); await stars.nth(3).focus(); await page.keyboard.press('ArrowUp'); await comment.focus(); await page.keyboard.type(' at all');
    expect(await reported(page, adapter)).toEqual([value]); await expect(stars.nth(3)).toBeChecked(); await expect(comment).toHaveValue('Two days');
    await page.keyboard.press('Tab'); await expect(send).toBeFocused(); await arrive(page, adapter, 'error'); await expect(root.getByRole('alert')).toHaveText('Your answer did not arrive. Send it again.'); await expect(send).toBeFocused(); expect((await box(alert)).top).toBeGreaterThanOrEqual((await box(send)).bottom);
    await page.keyboard.press('Enter'); await expect(send).toHaveAttribute('aria-busy', 'true'); await expect(alert).toHaveCount(0); expect(await reported(page, adapter)).toEqual([value, value]); await arrive(page, adapter, 'success');
    await expect(thanks).toBeFocused(); await expect(thanks).toContainText('Thank you. Your answer helps us improve this service.'); await expect(live).toHaveText(''); for (const part of [heading, stars.first(), step]) await expect(part).toBeHidden();
    // What others have said stays below the thanks, and the next stop is the question after this one.
    await expect(summary).toBeVisible(); expect((await box(summary)).top).toBeGreaterThanOrEqual((await box(thanks)).bottom);
    await page.keyboard.press('Tab'); await expect(question(page, adapter, 1).stars.first()).toBeFocused();
    await thanks.focus(); await arrive(page, adapter, 'idle'); await expect(stars.nth(3)).toBeFocused(); await expect(stars.nth(3)).toBeChecked(); await expect(thanks).toHaveCount(0);
  });

  test(`rating-feedback ${adapter} [RATINGFEEDBACK-04] the reset of a form empties the stars and the comment, reports it once and takes the thanks away`, async ({ page }) => {
    await openCase(page, 'rating-feedback', { adapters: [adapter], lang: 'ar' });
    const { step, stars, comment, send, thanks } = question(page, adapter, 1), clear = section(page, adapter).getByTestId('reset'), empty = { form: { rating: 0, comment: '' } };
    await rate(page, adapter, 4, 1); await comment.fill('سهل'); await clear.click();
    await expect(step).toBeHidden(); await expect(stars.nth(3)).not.toBeChecked(); expect(await reported(page, adapter)).toEqual([{ form: { rating: 4, comment: '' } }, { form: { rating: 4, comment: 'سهل' } }, empty]);
    await rate(page, adapter, 5, 1); await expect(comment).toHaveValue(''); await send.click(); await expect(thanks).toBeFocused(); await expect(step).toBeHidden();
    await clear.click(); await expect(thanks).toHaveCount(0); await expect(stars.nth(4)).toBeVisible(); await expect(stars.nth(4)).not.toBeChecked(); expect((await reported(page, adapter)).slice(3)).toEqual([{ form: { rating: 5, comment: '' } }, empty]);
  });

  test(`rating-feedback ${adapter} [RATINGFEEDBACK-07] on a wide screen the stars stand at the end beside the question, on a small one below it with a button of the full width`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'rating-feedback', { adapters: [adapter], lang, viewport: WIDE }); const rtl = lang === 'ar';
      for (const index of [0, 1]) {
        const { root, heading, group, summary, step, send } = question(page, adapter, index); await rate(page, adapter, 2, index);
        const [title, stars, whole, opened] = [await box(heading), await box(group), await box(root), await box(step)], { 'padding-inline-end': padding } = await computed(root, ['padding-inline-end']), edge = parseFloat(padding!) + 1;
        expect(rtl ? title.left - stars.right : stars.left - title.right, `${lang} ${index}: beside the question`).toBeGreaterThanOrEqual(0); expect(Math.abs(rtl ? stars.left - whole.left - edge : whole.right - edge - stars.right), `${lang} ${index}: at the end`).toBeLessThanOrEqual(1);
        // A question alone stands in the middle of the stars; with the numbers of others the stars stand in the middle of both.
        const above = index ? title : { top: title.top, bottom: (await box(summary)).bottom }; expect(Math.abs((above.top + above.bottom) / 2 - (stars.top + stars.bottom) / 2), `${lang} ${index}: one line`).toBeLessThanOrEqual(2);
        expect(opened.top, `${lang} ${index}: the step below both`).toBeGreaterThanOrEqual(Math.max(stars.bottom, above.bottom)); expect(Math.abs(opened.width - (whole.width - 2 * edge)), `${lang} ${index}: over the whole width`).toBeLessThanOrEqual(1);
        const button = await box(send); expect(button.width, `${lang} ${index}`).toBeLessThan(opened.width / 2); expect(Math.abs(rtl ? button.right - opened.right : button.left - opened.left), `${lang} ${index}: button at the start`).toBeLessThanOrEqual(1);
      }
      await page.setViewportSize(NARROW);
      for (const index of [0, 1]) {
        const { heading, group, summary, step, send } = question(page, adapter, index), above = await box(index ? heading : summary), stars = await box(group);
        expect(stars.top, `${lang} ${index}: below the question`).toBeGreaterThanOrEqual(above.bottom); expect(Math.abs((await box(send)).width - (await box(step)).width), `${lang} ${index}: full width`).toBeLessThanOrEqual(1);
        const [one, five] = [await box(group.locator('label').first()), await box(group.locator('label').nth(4))]; expect(Math.abs(one.top - five.top), `${lang} ${index}: five stars in one row`).toBeLessThanOrEqual(1); expect(rtl ? one.left > five.left : one.left < five.left, `${lang} ${index}: the first star at the start`).toBe(true);
      }
      expect(await cutOff(page, adapter), lang).toEqual([]);
    }
  });

  test(`rating-feedback ${adapter} [RATINGFEEDBACK-08] text of twice the size stays whole at 320px in every state`, async ({ page }) => {
    await openCase(page, 'rating-feedback', { adapters: [adapter], lang: 'ar', viewport: NARROW }); await doubleTextSize(page);
    const { send, thanks } = question(page, adapter); await rate(page, adapter, 2); expect(await cutOff(page, adapter)).toEqual([]);
    await send.click(); await expect(send).toHaveAttribute('aria-busy', 'true'); await arrive(page, adapter, 'error'); expect(await cutOff(page, adapter)).toEqual([]);
    await arrive(page, adapter, 'success'); await expect(thanks).toBeVisible(); expect(await cutOff(page, adapter)).toEqual([]);
  });

  test(`rating-feedback ${adapter} [RATINGFEEDBACK-09] what a screen reader finds: a region, a heading and a group with the question, stars with names of their own, and the numbers of others outside the group`, async ({ page }) => {
    test.skip(!inChromium(page), 'only Chromium hands out its accessibility tree');
    await openCase(page, 'rating-feedback', { adapters: [adapter] }); await rate(page, adapter, 2);
    const asked = 'How would you rate this service?', regions = () => accessibilityTree(page).then((tree) => findRoles(tree, 'region')), region = (await regions()).find(({ name }) => name === asked);
    expect(region).toBeDefined(); expect(findRoles([region!], 'heading').map(({ name }) => name)).toEqual([asked]);
    const [stars, reasons] = findRoles([region!], 'group'); expect([stars!.name, reasons!.name]).toEqual([asked, 'What was the reason?']); expect(findRoles([stars!], 'radio').map(({ name }) => name)).toEqual([1, 2, 3, 4, 5].map((star) => `${star} of 5 stars`));
    expect(findRoles([region!], 'image').map(({ name }) => name)).toEqual(['Average rating: 4.2 of 5']); expect(findRoles([stars!], 'image')).toEqual([]); expect(findRoles([region!], 'StaticText').map(({ name }) => name)).toContain('1,284 votes');
    expect(findRoles([reasons!], 'checkbox').map(({ name }) => name)).toEqual(['It took too long', 'A step was not clear', 'I did not find help']); expect(findRoles([region!], 'textbox').map(({ name }) => name)).toEqual(['Tell us more (optional)']); expect(findRoles([region!], 'button').map(({ name }) => name)).toEqual(['Send']);
    // With the question the name of the region goes too, and a section without a name is no landmark. HTML hides the heading,
    // and a hidden heading still names its region.
    await question(page, adapter).send.click(); await arrive(page, adapter, 'success'); await expect(question(page, adapter).thanks).toBeVisible(); const names = (await regions()).map(({ name }) => name); expect(names).toContain('How easy was it to apply?'); expect(names.includes(asked)).toBe(adapter === 'vanilla');
  });
}
