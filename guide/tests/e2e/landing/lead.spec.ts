import type { Locator, Page } from '@playwright/test';
import { test, expect, axe, presetMode } from '../support/fixtures';
import { FRAMEWORKS, TEXT, choose, ready, type Lang } from './support';

// The lead install block (landing.lead rotation): a selector of the four frameworks,
// one listing, and one round of the four commands every 3 s once the block is in view;
// a pause button, holds on hover and focus, a stop on every reader action, no rotation
// under reduced motion, one height for all four commands, and the list of all four
// commands without JavaScript. Time is driven by Playwright's clock: it is paused once
// the round runs, so each runFor(PERIOD) is exactly one step.

const PERIOD = 3000;
const command = (id: string, verb = 'npm install') => `${verb} @hawiyah/styles@0.3.0 @hawiyah/${id}@0.3.0`;
const ORDER = ['vanilla', 'react', 'vue', 'angular'] as const;

function parts(page: Page, lang: Lang) {
  const t = TEXT[lang];
  const lead = page.locator('guide-landing-lead');
  return {
    lead,
    /** The primary action, the last focusable element before the block. */
    primary: lead.locator('a[data-variant="primary"]'),
    rotator: lead.locator('.rotator'),
    selector: lead.getByRole('group', { name: t.leadFramework }),
    shown: lead.locator('.rotator .cell pre'),
    pause: lead.getByRole('button', { name: t.pause }),
    resume: lead.getByRole('button', { name: t.resume }),
    control: lead.locator('.rotator .pause'),
    install: page.locator('#install'),
  };
}

/** Lets the application render after an action while the clock is paused. */
const settle = (page: Page) => page.clock.runFor(100);

/** One step of the rotation. */
async function step(page: Page): Promise<void> {
  await page.clock.runFor(PERIOD);
  await settle(page);
}

/**
 * Opens the page with motion allowed and a controllable clock, waits until the round
 * runs, then pauses the clock. The pointer rests outside the block.
 */
async function rotating(page: Page, lang: Lang): Promise<ReturnType<typeof parts>> {
  await page.clock.install();
  await page.goto(`${lang}/`);
  await ready(page);
  const p = parts(page, lang);
  await p.rotator.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(p.pause).toBeVisible();
  await pauseClock(page);
  await expect(p.shown).toHaveText(command('angular'));
  return p;
}

/**
 * Pauses the installed clock 20 ms after the page's current time. The clock runs on
 * between reading the time and pausing; on a busy machine that can be more than
 * 20 ms, and pauseAt refuses a time in the past. The time is then read again: the
 * pause never depends on how long the two calls take.
 */
async function pauseClock(page: Page): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    const now = await page.evaluate(() => Date.now());
    try {
      await page.clock.pauseAt(now + 20);
      return;
    } catch (error) {
      if (attempt >= 10 || !/to the past/.test(String(error))) throw error;
    }
  }
}

/** The text of every live region of the page that has any (a new listing brings an empty one). */
const liveTexts = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('[aria-live], [role="status"], [role="alert"]'), (node) => node.textContent ?? '').filter((text) => text.trim() !== ''),
  );

async function checked(group: Locator): Promise<string> {
  return group.locator('label:has(input:checked)').innerText();
}

for (const lang of ['ar', 'en'] as const) {
  const t = TEXT[lang];

  test.describe(`lead rotation ${lang}`, () => {
    test.use({ reducedMotion: 'no-preference' });

    test('shows each command in turn, one round, and ends on the first; the Install section keeps its framework', async ({ page }) => {
      const p = await rotating(page, lang);
      await expect(p.selector.locator('label')).toHaveText(FRAMEWORKS.map((fw) => fw.label));
      const live = await liveTexts(page);
      for (const id of ORDER) {
        await step(page);
        await expect(p.shown).toHaveText(command(id));
        expect(await checked(p.selector)).toBe(FRAMEWORKS.find((fw) => fw.id === id)!.label);
        // The Install section keeps the reader's framework (the default).
        await expect(p.install.getByRole('radio', { name: 'Angular' })).toBeChecked();
        await expect(p.install.locator('ol.steps > li').first().locator('.cell pre')).toHaveText(command('angular'));
        // Automatic changes are not announced.
        expect(await liveTexts(page)).toEqual(live);
      }
      // The round is complete: the button goes and nothing changes any more.
      await expect(p.control).toHaveClass(/\boff\b/);
      await expect(p.pause).toHaveCount(0);
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('angular'));
    });

    test('the pause button stops and resumes the round, by keyboard', async ({ page }) => {
      const p = await rotating(page, lang);
      await step(page);
      await expect(p.shown).toHaveText(command('vanilla'));
      // From the primary action before the block, Tab reaches the selector, then the button.
      await p.primary.focus();
      await page.keyboard.press('Tab');
      await expect(p.selector.locator('input:checked')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(p.pause).toBeFocused();
      await page.keyboard.press('Enter');
      await settle(page);
      await expect(p.resume).toBeFocused();
      // Keyboard focus in the block holds the round anyway; move it out to see that the pause holds.
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(p.rotator.locator(':focus')).toHaveCount(0);
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('vanilla'));
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await expect(p.resume).toBeFocused();
      await page.keyboard.press('Space');
      await settle(page);
      await expect(p.pause).toBeFocused();
      // The round continues once the focus leaves the block.
      await step(page);
      await expect(p.shown).toHaveText(command('vanilla'));
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(p.rotator.locator(':focus')).toHaveCount(0);
      await step(page);
      await expect(p.shown).toHaveText(command('react'));
    });

    test('the pause button works with the pointer; hover and focus hold the round', async ({ page }) => {
      const p = await rotating(page, lang);
      await p.pause.click();
      await settle(page);
      await expect(p.resume).toBeVisible();
      await page.mouse.move(0, 0);
      await step(page);
      await expect(p.shown).toHaveText(command('angular'));
      await p.resume.click();
      await settle(page);
      // The pointer is still over the block.
      await step(page);
      await expect(p.shown).toHaveText(command('angular'));
      await page.mouse.move(0, 0);
      await step(page);
      await expect(p.shown).toHaveText(command('vanilla'));
      // Hover holds, leaving continues.
      await p.shown.hover();
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('vanilla'));
      await page.mouse.move(0, 0);
      await step(page);
      await expect(p.shown).toHaveText(command('react'));
      // Keyboard focus holds, leaving continues.
      await p.primary.focus();
      await page.keyboard.press('Tab');
      await expect(p.selector.locator('input:checked')).toBeFocused();
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('react'));
      await page.keyboard.press('Shift+Tab');
      await expect(p.rotator.locator(':focus')).toHaveCount(0);
      await step(page);
      await expect(p.shown).toHaveText(command('vue'));
    });

    test('the listing stays one element during the round: only its text changes', async ({ page }) => {
      const p = await rotating(page, lang);
      const listing = await p.rotator.locator('.cell pre').elementHandle();
      for (const id of ORDER) {
        await step(page);
        await expect(p.shown).toHaveText(command(id));
        await expect(p.rotator.locator('.cell pre')).toHaveCount(1);
        expect(await listing!.evaluate((pre) => pre.isConnected && pre === pre.ownerDocument.querySelector('guide-landing-lead .rotator .cell pre'))).toBe(true);
      }
    });

    test('when the round ends while a pointer left focus on the pause button, focus moves to the checked framework', async ({ page }) => {
      const p = await rotating(page, lang);
      await p.pause.click();
      await settle(page);
      await p.resume.click();
      await settle(page);
      await page.mouse.move(0, 0);
      await expect(p.pause).toBeFocused();
      for (const id of ORDER) {
        await step(page);
        await expect(p.shown).toHaveText(command(id));
      }
      await expect(p.control).toHaveClass(/\boff\b/);
      await expect(p.selector.locator('input:checked')).toBeFocused();
      expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
    });

    test('a framework chosen in the lead stops the round and the Install section shows it', async ({ page }) => {
      const p = await rotating(page, lang);
      await step(page);
      await expect(p.shown).toHaveText(command('vanilla'));
      await choose(p.selector, 'Vue');
      await settle(page);
      await expect(p.shown).toHaveText(command('vue'));
      await expect(p.control).toHaveClass(/\boff\b/);
      // The progress line goes with the round.
      await expect(p.lead.locator('.progress')).toHaveClass(/\boff\b/);
      expect(await page.evaluate(() => document.getAnimations().some((a) => a.id === 'guide-rotation-progress'))).toBe(false);
      await expect(p.install.getByRole('radio', { name: 'Vue' })).toBeChecked();
      await expect(p.install.locator('ol.steps > li').first().locator('.cell pre')).toHaveText(command('vue'));
      await page.mouse.move(0, 0);
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('vue'));
    });

    test('a framework chosen in the Install section stops the round and the lead shows it', async ({ page }) => {
      const p = await rotating(page, lang);
      await step(page);
      await choose(p.install.getByRole('group', { name: t.framework }), 'React');
      await settle(page);
      await expect(p.shown).toHaveText(command('react'));
      expect(await checked(p.selector)).toBe('React');
      await page.mouse.move(0, 0);
      await page.locator('#lead-title').scrollIntoViewIfNeeded();
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('react'));
      await expect(p.control).toHaveClass(/\boff\b/);
    });

    test('a package manager change stops the round and keeps the shown framework', async ({ page }) => {
      const p = await rotating(page, lang);
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('react'));
      await choose(p.install.getByRole('group', { name: t.manager }), 'pnpm');
      await settle(page);
      await expect(p.shown).toHaveText(command('react', 'pnpm add'));
      await page.mouse.move(0, 0);
      await step(page);
      await expect(p.shown).toHaveText(command('react', 'pnpm add'));
      await expect(p.control).toHaveClass(/\boff\b/);
    });

    test('copy copies the visible command and stops the round', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const p = await rotating(page, lang);
      await step(page);
      await step(page);
      await expect(p.shown).toHaveText(command('react'));
      await p.rotator.locator('.cell').getByRole('button', { name: t.copy }).click();
      await settle(page);
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(command('react'));
      await expect(p.control).toHaveClass(/\boff\b/);
      await page.mouse.move(0, 0);
      await step(page);
      await expect(p.shown).toHaveText(command('react'));
    });

    for (const width of [1280, 390, 320]) {
      test(`one height for all four commands and no horizontal scroll at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const p = await rotating(page, lang);
        const box = async () => {
          const block = await p.rotator.boundingBox();
          const notes = await p.lead.locator('.notes').boundingBox();
          return { height: block?.height ?? 0, notes: notes?.y ?? 0 };
        };
        const first = await box();
        expect(first.height).toBeGreaterThan(0);
        for (const id of ORDER) {
          await step(page);
          await expect(p.shown).toHaveText(command(id));
          // One height at every width through and after the round: the row of the pause
          // button stays reserved when the button goes (decision E-D).
          expect(await box()).toEqual(first);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        }
        // The command scrolls inside its listing; the segments, the copy button, the
        // visible label of the pause button and the listing stay inside the block. (The
        // boxes of the segment group and of the pause button are wider: the guide
        // wrappers take back their transparent inline padding, so that the first segment
        // starts at the start edge of the listing and the pause label ends at its end.)
        const fits = await p.rotator.evaluate((block) => {
          const outer = block.getBoundingClientRect();
          return Array.from(block.querySelectorAll('.hw-toggle-group > label, figure button, figure, .pause .labels > span'), (node) => {
            const r = node.getBoundingClientRect();
            return r.left >= outer.left - 0.5 && r.right <= outer.right + 0.5;
          }).every(Boolean);
        });
        expect(fits).toBe(true);
      });
    }

    test('one start edge: statement, primary action, segments, listing and notes; the timing ends at the listing end; one rhythm', async ({ page }) => {
      for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        if (width === 320) {
          await page.goto(`${lang}/`);
          await ready(page);
          await page.mouse.move(0, 0);
          await expect(parts(page, lang).pause).toBeVisible();
        }
        const g = await page.evaluate((rtl) => {
          const lead = document.querySelector('guide-landing-lead')!;
          const box = (el: Element | null) => el!.getBoundingClientRect();
          const start = (r: DOMRect) => (rtl ? r.right : r.left);
          const end = (r: DOMRect) => (rtl ? r.left : r.right);
          const segments = Array.from(lead.querySelectorAll('.rotator .hw-toggle-group > label'), (el) => el.getBoundingClientRect());
          const first = segments[0]!;
          const last = segments[segments.length - 1]!;
          const terminal = box(lead.querySelector('.rotator .cell figure'));
          const pause = box(lead.querySelector('.pause button'));
          const label = box(lead.querySelector('.pause .labels > span:not(.off)'));
          const progress = box(lead.querySelector('.progress'));
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          return {
            starts: [start(box(lead.querySelector('.say'))), start(box(lead.querySelector('.action a'))), start(first), start(terminal), start(box(lead.querySelector('.notes p')))],
            segmentRows: new Set(segments.map((r) => Math.round(r.top))).size,
            segmentsEnd: end(last),
            fullWidthGroup: window.matchMedia('(max-width: 576px)').matches,
            terminalEnd: end(terminal),
            labelEnd: end(label),
            // The progress line and the pause button share one row.
            rowDelta: Math.abs(progress.top + progress.height / 2 - (pause.top + pause.height / 2)),
            // Below 32rem of block width the timing lies between the selector and the listing.
            stacked: box(lead.querySelector('.rotator')).width < 32 * rem,
            pauseBelowSegments: pause.top >= first.bottom - 0.5,
            pauseAboveTerminal: pause.bottom <= terminal.top + 0.5,
            // The vertical rhythm: primary action to selector, selector to listing, listing to notes.
            gaps: [first.top - box(lead.querySelector('.action a')).bottom, terminal.top - first.bottom, box(lead.querySelector('.notes')).top - box(lead.querySelector('.rotator')).bottom],
            space4: rem,
            scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        }, lang === 'ar');
        const label = `${width} px`;
        for (const edge of g.starts) expect(Math.abs(edge - g.starts[0]!), label).toBeLessThanOrEqual(1);
        expect(g.segmentRows, label).toBe(1);
        if (g.fullWidthGroup) expect(Math.abs(g.segmentsEnd - g.terminalEnd), label).toBeLessThanOrEqual(1);
        // The visible label of the pause button ends at the end edge of the listing.
        expect(Math.abs(g.labelEnd - g.terminalEnd), label).toBeLessThanOrEqual(1);
        expect(g.rowDelta, label).toBeLessThanOrEqual(1);
        expect(g.stacked, label).toBe(width <= 1024);
        expect(g.pauseBelowSegments && g.pauseAboveTerminal, label).toBe(g.stacked);
        // space-8 above the selector; between selector and listing space-8 when the timing
        // lies there, otherwise space-4; space-4 above the notes.
        const [above, between, below] = g.gaps.map((gap) => Math.round(gap));
        expect([above, between, below], label).toEqual([g.space4 * 2, g.stacked ? g.space4 * 2 : g.space4, g.space4]);
        expect(g.scroll, label).toBe(0);
      }
      // Once the round has ended (a reader's choice), the selector and the listing keep
      // the same distance: the space of the timing is the space between them.
      await page.setViewportSize({ width: 390, height: 900 });
      const before = await page.evaluate(() => {
        const lead = document.querySelector('guide-landing-lead')!;
        return lead.querySelector('.rotator .cell figure')!.getBoundingClientRect().top - lead.querySelector('.rotator .hw-toggle-group > label')!.getBoundingClientRect().bottom;
      });
      await choose(parts(page, lang).selector, 'React');
      await expect(parts(page, lang).control).toHaveClass(/\boff\b/);
      const after = await page.evaluate(() => {
        const lead = document.querySelector('guide-landing-lead')!;
        return lead.querySelector('.rotator .cell figure')!.getBoundingClientRect().top - lead.querySelector('.rotator .hw-toggle-group > label')!.getBoundingClientRect().bottom;
      });
      expect(after).toBe(before);
    });

    for (const mode of ['light', 'dark'] as const) {
      test(`axe while rotating and when stopped (${mode})`, async ({ page }) => {
        await presetMode(page, mode);
        const p = await rotating(page, lang);
        await step(page);
        await expect(p.shown).toHaveText(command('vanilla'));
        // Let the fade end (CSS animations run on real time; the progress line of the
        // step is left out), hold the round with the pointer and let the clock run
        // again: axe waits on timers.
        await page.waitForFunction(() => document.getAnimations().every((a) => a.id === 'guide-rotation-progress' || a.playState !== 'running'));
        await p.shown.hover();
        await page.clock.resume();
        await expect(p.pause).toBeVisible();
        expect(await axe(page)).toEqual([]);
        await p.pause.click();
        await settle(page);
        expect(await axe(page)).toEqual([]);
        await expect(p.resume).toBeVisible();
        await choose(p.selector, 'React');
        await expect(p.control).toHaveClass(/\boff\b/);
        await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
        await expect(p.lead.locator('.ghost')).toHaveCount(0);
        expect(await axe(page)).toEqual([]);
      });
    }
  });

  test(`the package name and version in the notes stay on one line (${lang})`, async ({ page }) => {
    const chip = page.locator('guide-landing-lead .notes code');
    for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${lang}/`);
      await expect(chip).toHaveText('@hawiyah/angular 0.3.0');
      const tops = await chip.evaluate((el) => new Set([...el.getClientRects()].map((r) => Math.round(r.top))).size);
      expect(tops, `${width}px`).toBe(1);
    }
  });

  test(`the lead selector is not shown as working when the script bundle fails (${lang})`, async ({ browser }) => {
    // The plain page, without the console guard: the aborted bundle is logged on purpose.
    const context = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    const page = await context.newPage();
    await page.route(/\/main-[^/]*\.js$/, (route) => route.abort());
    await page.goto(`${lang}/`);
    const radios = page.locator('guide-landing-lead .rotator input[type="radio"]');
    await expect(radios).toHaveCount(4);
    for (const radio of await radios.all()) await expect(radio).toBeDisabled();
    await context.close();
  });

  test.describe(`lead under reduced motion ${lang}`, () => {
    test.use({ reducedMotion: 'reduce' });

    test('no rotation, no pause button, no animation; the selector works', async ({ page }) => {
      await page.clock.install();
      await page.goto(`${lang}/`);
      await ready(page);
      const p = parts(page, lang);
      await page.clock.runFor(PERIOD * 5);
      await expect(p.shown).toHaveText(command('angular'));
      await expect(p.control).toBeHidden();
      await expect(p.pause).toHaveCount(0);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      await choose(p.selector, 'JavaScript');
      await expect(p.shown).toHaveText(command('vanilla'));
      await expect(p.lead.locator('.cell pre')).toHaveCount(1);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      await expect(p.install.getByRole('radio', { name: 'JavaScript' })).toBeChecked();
    });
  });

  test.describe(`lead without JavaScript ${lang}`, () => {
    test.use({ javaScriptEnabled: false });

    test('lists all four commands with their framework names', async ({ page }) => {
      await page.goto(`${lang}/`);
      const lead = page.locator('guide-landing-lead');
      await expect(lead.locator('.rotator')).toBeHidden();
      const list = lead.getByRole('group', { name: t.allCommands });
      await expect(list).toBeVisible();
      await expect(list.locator('dt')).toHaveText(FRAMEWORKS.map((fw) => fw.label));
      await expect(list.locator('dd')).toHaveText(FRAMEWORKS.map((fw) => command(fw.id)));
      for (const code of await list.locator('dd code').all()) {
        await expect(code).toBeVisible();
        await expect(code).toHaveAttribute('dir', 'ltr');
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  });
}

test.describe('lead with JavaScript', () => {
  test('the list of all commands is not shown once scripting is enabled', async ({ page }) => {
    await page.goto('en/');
    const lead = page.locator('guide-landing-lead');
    await expect(lead.locator('.all')).toBeHidden();
    await expect(lead.locator('.rotator')).toBeVisible();
  });
});
