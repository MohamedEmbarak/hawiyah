import { expect, test, type Page } from '@playwright/test';
import { qualityCases } from './quality';
import { clipped, doubleTextSize, NARROW, reported, WIDE } from './request-parts';
import { ADAPTERS, box, computed, openCase, section, type Adapter } from './support';

/** The first question of the case: the application keeps its status, and `arrive` says where the answer is. */
const first = (page: Page, adapter: Adapter) => {
  const root = section(page, adapter).locator('.hw-feedback').first();
  return { root, answers: root.locator('.hw-feedback-actions > button'), send: root.locator('.hw-feedback-comment > button'), comment: root.getByRole('textbox'), alert: root.locator('.hw-error'), thanks: root.locator('.hw-feedback-success'), live: root.locator('[role="status"]') };
};
const arrive = (page: Page, adapter: Adapter, status: 'idle' | 'loading' | 'error' | 'success') => section(page, adapter).evaluate((node, next) => (node as HTMLElement & { answer(status: string): void }).answer(next), status);

// The step with its reasons, after an answer that did not arrive, and a second question with its step open.
qualityCases('feedback', {
  prepare: async (page, adapter) => {
    const { answers, send, alert } = first(page, adapter);
    await answers.nth(1).click(); await send.click(); await expect(send).toHaveAttribute('aria-busy', 'true');
    await arrive(page, adapter, 'error'); await expect(alert).toBeVisible();
    const second = section(page, adapter).locator('.hw-feedback').nth(1); await second.locator('.hw-feedback-actions > button').first().click(); await expect(second.locator('.hw-feedback-comment > button')).toBeVisible();
  },
  // Vue writes an empty value on the comment field, and Angular gives the field a name of its own.
  ignoreAttributes: ['name', 'value'],
});

for (const adapter of ADAPTERS) {
  test(`feedback ${adapter} [FEEDBACK-08] [FEEDBACK-09] [FEEDBACK-10] the whole way with the keyboard: slow, failed, sent again, thanked for`, async ({ page }) => {
    await openCase(page, 'feedback', { adapters: [adapter] });
    const { root, answers, send, comment, alert, thanks, live } = first(page, adapter), heard = page.locator('[data-hw-announcer][role="status"]');
    await answers.first().focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Space');
    await expect(answers.nth(1)).toHaveAttribute('aria-pressed', 'true'); await expect(answers.nth(1)).toBeFocused(); await expect(send).toBeVisible();
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Space'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    await expect(comment).toBeFocused(); await page.keyboard.type('No example'); await page.keyboard.press('Tab'); await expect(send).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(send).toHaveAttribute('aria-busy', 'true'); await expect(send).toBeFocused(); await expect(heard).toHaveText('Sending your answer');
    // Nothing counts while the answer is on its way: no second report, no other answer, no other comment.
    await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await answers.first().click({ force: true }); await comment.focus(); await page.keyboard.type(' at all');
    const value = { helpful: false, comment: 'No example', reasons: ['missing'] };
    expect(await reported(page, adapter)).toEqual([value]); await expect(answers.nth(1)).toHaveAttribute('aria-pressed', 'true'); await expect(comment).toHaveValue('No example');
    // Back to the button with the keyboard: Firefox shows the ring of a focus that a script moves only after a key.
    await page.keyboard.press('Tab'); await expect(send).toBeFocused(); await arrive(page, adapter, 'error');
    await expect(root.getByRole('alert')).toHaveText('Your answer did not arrive. Send it again.'); await expect(send).toBeFocused(); await expect(send).not.toHaveAttribute('aria-busy', 'true');
    expect((await box(alert)).top).toBeGreaterThanOrEqual((await box(send)).bottom);
    await page.keyboard.press('Enter'); await expect(send).toHaveAttribute('aria-busy', 'true'); await expect(alert).toHaveCount(0); expect(await reported(page, adapter)).toEqual([value, value]);
    await arrive(page, adapter, 'success');
    await expect(thanks).toBeFocused(); await expect(thanks).toContainText('Thank you. Your answer helps us improve this page.'); await expect(live).toHaveText(''); await expect(send).toBeHidden(); await expect(answers.first()).toBeHidden();
    await expect(root.getByText('Was this page helpful?')).toBeHidden(); expect(await computed(thanks, ['outline-style', 'outline-width'])).toEqual({ 'outline-style': 'solid', 'outline-width': '2px' });
    // The next stop is the question after this one, and an answer that the application asks for again starts at the question.
    await page.keyboard.press('Tab'); await expect(section(page, adapter).locator('.hw-feedback').nth(1).locator('button').first()).toBeFocused();
    await page.keyboard.press('Shift+Tab'); await thanks.focus(); await arrive(page, adapter, 'idle'); await expect(answers.first()).toBeFocused(); await expect(thanks).toHaveCount(0);
  });

  test(`feedback ${adapter} [FEEDBACK-10] a reader who has gone on hears the thanks from the status element and keeps the focus`, async ({ page }) => {
    await openCase(page, 'feedback', { adapters: [adapter], lang: 'ar' });
    const { answers, send, thanks, live } = first(page, adapter), after = section(page, adapter).getByTestId('after');
    await answers.nth(1).click(); await send.click(); await expect(send).toHaveAttribute('aria-busy', 'true');
    await after.focus(); await arrive(page, adapter, 'success');
    await expect(live).toHaveText('شكرًا لك. تساعدنا إجابتك على تحسين هذه الصفحة.'); await expect(thanks).toHaveCount(1); await expect(after).toBeFocused();
  });

  test(`feedback ${adapter} [FEEDBACK-13] on a small screen the answers stand below the question, short ones in one row and long ones over the full width`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'feedback', { adapters: [adapter], lang, viewport: NARROW });
      for (const [index, inOneRow] of [[0, true], [1, false]] as const) {
        const root = section(page, adapter).locator('.hw-feedback').nth(index), row = await box(root.locator('.hw-feedback-actions')), question = await box(root.locator('p').first());
        const [yes, no] = [await box(root.locator('.hw-feedback-actions > button').first()), await box(root.locator('.hw-feedback-actions > button').nth(1))];
        expect(row.top, `${lang} ${index}`).toBeGreaterThanOrEqual(question.bottom); expect(Math.abs(yes.top - no.top) < 1, `${lang} ${index}: one row`).toBe(inOneRow);
        if (inOneRow) expect(yes.width + no.width, lang).toBeGreaterThan(row.width - 12); else for (const answer of [yes, no]) expect(Math.abs(answer.width - row.width), lang).toBeLessThanOrEqual(1);
      }
      expect(await clipped(page, adapter), lang).toEqual([]);
      await page.setViewportSize(WIDE);
      const root = section(page, adapter).locator('.hw-feedback').first(); expect((await box(root.locator('.hw-feedback-actions'))).top, lang).toBeLessThan((await box(root.locator('p').first())).bottom);
    }
  });

  test(`feedback ${adapter} [FEEDBACK-13] text of twice the size stays whole at 320px in every state`, async ({ page }) => {
    await openCase(page, 'feedback', { adapters: [adapter], lang: 'ar', viewport: NARROW }); await doubleTextSize(page);
    const { answers, send, thanks } = first(page, adapter); await answers.nth(1).click(); await send.click(); await expect(send).toHaveAttribute('aria-busy', 'true');
    await arrive(page, adapter, 'error'); expect(await clipped(page, adapter)).toEqual([]);
    await arrive(page, adapter, 'success'); await expect(thanks).toBeVisible(); expect(await clipped(page, adapter)).toEqual([]);
  });

  test(`feedback ${adapter} [FEEDBACK-14] the chosen answer looks pressed without a ring, and the button that sends stands at the start edge`, async ({ page }) => {
    for (const lang of ['en', 'ar'] as const) {
      await openCase(page, 'feedback', { adapters: [adapter], lang, viewport: WIDE });
      const { root, answers, send, live } = first(page, adapter), after = section(page, adapter).getByTestId('after'), look = ['background-color', 'border-top-color', 'outline-style'];
      await answers.nth(1).click(); await expect(send).toBeVisible(); await after.focus(); await page.mouse.move(0, 0);
      const [other, chosen] = [await computed(answers.first(), look), await computed(answers.nth(1), look)];
      expect(chosen['outline-style'], lang).toBe('none'); expect(chosen['background-color'], lang).not.toBe(other['background-color']); expect(chosen['border-top-color'], lang).not.toBe(other['border-top-color']);
      const step = await box(root.locator('.hw-feedback-comment')), button = await box(send), whole = await box(root);
      expect(Math.abs(lang === 'ar' ? button.right - step.right : button.left - step.left), lang).toBeLessThanOrEqual(1); expect(button.width, lang).toBeLessThan(step.width / 2);
      // The status is there and silent: below the step is only the padding, as above the question.
      await expect(live).toHaveCount(1); const { 'padding-bottom': padding } = await computed(root, ['padding-bottom']); expect(whole.bottom - step.bottom, lang).toBeLessThanOrEqual(parseFloat(padding!) + 2);
      await page.setViewportSize(NARROW); expect((await box(send)).width, lang).toBe((await box(root.locator('.hw-feedback-comment'))).width);
    }
  });
}

// FEEDBACK-06: the choices stay in one row and the comment step takes the full
// width below them, for the text, icon and icon-text choices, LTR and RTL, at
// 320px and on a desktop width; the chosen answer is filled in forced colours.
for (const lang of ['en', 'ar'] as const) {
  for (const width of [320, 1280]) {
    test(`FEEDBACK-06 vanilla: choices in one row and the comment step full width below them (${lang}, ${width}px)`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openCase(page, 'FEEDBACK-06', { lang, adapters: ['vanilla'], viewport: { width, height: 1600 } });
      for (const variant of ['text', 'icon', 'icon-text']) {
        const feedback = section(page, 'vanilla').locator(`.hw-feedback[data-choice-variant="${variant}"]`);
        const choices = feedback.locator('.hw-feedback-actions > button');
        await expect(choices).toHaveCount(2);
        await choices.first().click();
        await expect(choices.first()).toHaveAttribute('aria-pressed', 'true');
        const comment = feedback.locator('[data-hw-feedback-comment]');
        await expect(comment).toBeVisible();
        const [a, b] = [await box(choices.nth(0)), await box(choices.nth(1))];
        expect(Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)), `${variant}: one row`).toBeLessThan(2);
        expect(a.right <= b.left + 1 || b.right <= a.left + 1, `${variant}: side by side`).toBe(true);
        const step = await box(comment);
        expect(step.top, `${variant}: comment below the choices`).toBeGreaterThanOrEqual(Math.max(a.bottom, b.bottom));
        const content = await feedback.evaluate((node) => {
          const style = getComputedStyle(node);
          const rect = node.getBoundingClientRect();
          return { left: rect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft), right: rect.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight) };
        });
        expect(Math.abs(step.left - content.left), `${variant}: comment from the start edge`).toBeLessThanOrEqual(1);
        expect(Math.abs(step.right - content.right), `${variant}: comment to the end edge`).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
    });
  }
}

test('FEEDBACK-06 vanilla: the comment step takes no room before the answer', async ({ page }) => {
  await openCase(page, 'FEEDBACK-06', { adapters: ['vanilla'], viewport: { width: 1280, height: 900 } });
  for (const variant of ['text', 'icon', 'icon-text']) {
    const feedback = section(page, 'vanilla').locator(`.hw-feedback[data-choice-variant="${variant}"]`), step = feedback.locator('.hw-feedback-comment');
    expect((await computed(step, ['display'])).display, variant).toBe('none');
    // One row with its padding: the question and the two answers.
    expect((await box(feedback)).height, variant).toBeLessThan(120);
    await feedback.locator('.hw-feedback-actions > button').first().click();
    expect((await computed(step, ['display'])).display, variant).toBe('grid');
  }
});

test('FEEDBACK-06 vanilla: the chosen answer has the system selection colours in forced colours', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await openCase(page, 'FEEDBACK-06', { adapters: ['vanilla'] });
  for (const variant of ['text', 'icon', 'icon-text']) {
    const feedback = section(page, 'vanilla').locator(`.hw-feedback[data-choice-variant="${variant}"]`);
    const pressed = feedback.locator('.hw-feedback-actions > button').first();
    await pressed.click();
    await expect(pressed).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    const look = ['background-color', 'color'], chosen = await computed(pressed, look), system = await feedback.evaluate((node) => { const probe = document.createElement('i'); probe.style.cssText = 'forced-color-adjust: none; background: Highlight; color: HighlightText'; node.append(probe); const { backgroundColor, color } = getComputedStyle(probe); probe.remove(); return { 'background-color': backgroundColor, color }; });
    expect(chosen, variant).toEqual(system);
    expect((await computed(feedback.locator('.hw-feedback-actions > button').nth(1), look))['background-color'], `${variant}: only the chosen answer`).not.toBe(system['background-color']);
  }
});
