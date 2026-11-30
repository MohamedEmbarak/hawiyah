import type { Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { TEXT, choose, ready } from './support';

// Landing motion (landing.motion): under reduced motion no animation exists after
// load and after each control change; with motion allowed every animation uses the
// duration tokens and finishes within 500 ms. The one exception is the progress line
// of the lead rotation (animation id guide-rotation-progress): it shows the time of a
// rotation step, so it runs linearly over ROTATION_PERIOD while the round runs; the
// checks of transitions leave it out, and its own test below checks it.

/** The id lead.ts gives the animation of the progress line. */
const PROGRESS = 'guide-rotation-progress';

const t = TEXT.en;

/** Changes the controls of the containers and the chooser, one at a time. */
const changes: ((page: Page) => Promise<void>)[] = [
  (page) => choose(page.getByRole('group', { name: t.language }), 'العربية'),
  (page) => choose(page.getByRole('group', { name: t.mode }), 'Dark'),
  (page) => choose(page.getByRole('group', { name: t.density }), 'Compact'),
  (page) => page.getByRole('button', { name: t.reset }).click(),
  (page) => choose(page.locator('#install').getByRole('group', { name: t.framework }), 'React'),
  (page) => choose(page.locator('#install').getByRole('group', { name: t.manager }), 'yarn'),
];

/** Every animation of the document except the progress line of the rotation. */
const animations = (page: Page) =>
  page.evaluate((progress) =>
    document.getAnimations().filter((animation) => animation.id !== progress).map((animation) => ({
      name: (animation as CSSAnimation).animationName ?? (animation as CSSTransition).transitionProperty ?? '',
      duration: Number(animation.effect?.getTiming().duration ?? 0),
      delay: Number(animation.effect?.getTiming().delay ?? 0),
    })),
  PROGRESS);

/** Whether every animation except the progress line has finished. */
const settled = (page: Page, timeout = 2000) =>
  page.waitForFunction((progress) => document.getAnimations().every((a) => a.id === progress || a.playState === 'finished' || a.playState === 'idle'), PROGRESS, { timeout });

const tokens = (page: Page) =>
  page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return ['fast', 'normal', 'slow'].map((name) => {
      const value = style.getPropertyValue(`--hw-duration-${name}`).trim();
      return value.endsWith('ms') ? parseFloat(value) : Math.round(parseFloat(value) * 1000);
    });
  });

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('no animation after load and after each control change', async ({ page }) => {
    await page.goto('en/');
    await ready(page);
    expect(await animations(page)).toEqual([]);
    for (const change of changes) {
      await change(page);
      expect(await animations(page)).toEqual([]);
    }
  });
});

test.describe('motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('every animation uses the duration tokens and finishes within 500 ms', async ({ page }) => {
    await page.addInitScript(() => {
      const starts: string[] = [];
      (window as unknown as { __starts: string[] }).__starts = starts;
      document.addEventListener('animationstart', (event) => starts.push(event.animationName), true);
    });
    await page.goto('en/');
    const durations = await tokens(page);
    expect(durations).toEqual([120, 180, 280]);
    const check = async (expectSome: boolean) => {
      const list = await animations(page);
      if (expectSome) expect(list.length).toBeGreaterThan(0);
      for (const item of list) {
        expect(durations, item.name).toContain(item.duration);
        expect(item.duration + item.delay, item.name).toBeLessThanOrEqual(durations[2]! + durations[0]!);
      }
      const started = Date.now();
      await settled(page);
      expect(Date.now() - started).toBeLessThan(500);
    };
    await check(false);
    await ready(page);
    // Both containers settled once on load.
    const starts = await page.evaluate(() => (window as unknown as { __starts: string[] }).__starts);
    expect(starts.filter((name) => name.includes('guide-pane-settle'))).toHaveLength(2);
    for (const change of changes) {
      await change(page);
      await check(false);
    }
  });

  test('each step of the lead rotation dissolves only the text, on the duration tokens within 500 ms', async ({ page }) => {
    await page.addInitScript(() => {
      const starts: { name: string; target: string }[] = [];
      (window as unknown as { __fades: typeof starts }).__fades = starts;
      document.addEventListener('animationstart', (event) => starts.push({ name: event.animationName, target: (event.target as Element).className }), true);
    });
    // Real time: CSS animations run on real time, so the clock is not faked.
    await page.goto('en/');
    await ready(page);
    const durations = await tokens(page);
    const lead = page.locator('guide-landing-lead');
    await lead.locator('.rotator').scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect(lead.getByRole('button', { name: t.pause })).toBeVisible();
    await settled(page, 5000);
    await page.evaluate(() => (window as unknown as { __fades: unknown[] }).__fades.splice(0));
    for (let i = 0; i < 4; i += 1) {
      await page.waitForFunction(() => document.getAnimations().some((a) => /command-ghost-out$/.test((a as CSSAnimation).animationName ?? '')), null, { timeout: 5000 });
      // During the fade: one copy above the listing, which stays fully opaque.
      expect(await lead.locator('.ghost').count()).toBe(1);
      expect(await lead.locator('.cell').evaluate((cell) => getComputedStyle(cell).opacity)).toBe('1');
      const list = await animations(page);
      expect(list.length).toBeGreaterThan(0);
      for (const item of list) {
        expect(durations, item.name).toContain(item.duration);
        expect(item.duration + item.delay, item.name).toBeLessThanOrEqual(durations[2]! + durations[0]!);
      }
      const started = Date.now();
      await settled(page);
      expect(Date.now() - started).toBeLessThan(500);
      // The copy is gone once its fade ended.
      await expect(lead.locator('.ghost')).toHaveCount(0);
      // Each step faded the one copy of the previous command, and nothing else.
      // Keyframe names carry the component's scope prefix.
      const fades = await page.evaluate(() => (window as unknown as { __fades: { name: string; target: string }[] }).__fades.splice(0));
      expect(fades.filter((fade) => !fade.name.includes('guide-pane-settle')).map((fade) => [fade.name.replace(/^.*(command-ghost-out)$/, '$1'), fade.target])).toEqual([
        ['command-ghost-out', 'ghost'],
      ]);
    }
  });

  test('the progress line fills linearly over one step and restarts at each step', async ({ page }) => {
    await page.goto('en/');
    await ready(page);
    const lead = page.locator('guide-landing-lead');
    await lead.locator('.rotator').scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect(lead.getByRole('button', { name: t.pause })).toBeVisible();
    const progress = () =>
      page.evaluate((id) => {
        const animation = document.getAnimations().find((a) => a.id === id);
        const timing = animation?.effect?.getTiming();
        return animation ? { state: animation.playState, duration: Number(timing?.duration), easing: timing?.easing, time: Number(animation.currentTime) } : null;
      }, PROGRESS);
    const first = await progress();
    expect(first).toMatchObject({ state: 'running', duration: 3000, easing: 'linear' });
    // The line is aria-hidden and lies in the selector's bar.
    await expect(lead.locator('.bar .progress')).toHaveAttribute('aria-hidden', 'true');
    // The next step starts the line again from zero.
    const before = await lead.locator('.cell pre').textContent();
    await expect(lead.locator('.cell pre')).not.toHaveText(before ?? '', { timeout: 4000 });
    expect((await progress())!.time).toBeLessThan(1000);
    // Hover holds the step: the line stands still. (The hold starts well into the step,
    // so a restart from zero on release would show.)
    await expect.poll(async () => (await progress())?.time ?? 0).toBeGreaterThan(1200);
    await lead.locator('.cell pre').hover();
    await expect.poll(async () => (await progress())?.state).toBe('paused');
    const held = await progress();
    await page.waitForTimeout(400);
    expect((await progress())!.time).toBe(held!.time);
    // Leaving continues the step from the time it had spent, as the step timer does.
    await page.mouse.move(0, 0);
    await expect.poll(async () => (await progress())?.state).toBe('running');
    const resumed = (await progress())!.time;
    expect(resumed).toBeGreaterThan(held!.time - 100);
    expect(resumed).toBeLessThan(held!.time + 400);
  });

  test('the copy of the previous command keeps the scroll position and leaves the title bar uncovered', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('en/');
    await ready(page);
    const lead = page.locator('guide-landing-lead');
    const selector = lead.getByRole('group', { name: t.leadFramework });
    // A reader's choice ends the round; then the reader scrolls the listing to its end.
    await choose(selector, 'JavaScript');
    await settled(page);
    const scrolled = await lead.locator('.cell pre').evaluate((pre) => {
      pre.scrollLeft = pre.scrollWidth;
      return pre.scrollLeft;
    });
    expect(scrolled).toBeGreaterThan(0);
    await choose(selector, 'React');
    await page.waitForFunction(() => document.querySelector('guide-landing-lead .ghost pre') !== null, null, { timeout: 2000 });
    const copy = await lead.locator('.ghost').evaluate((ghost) => {
      const pre = ghost.querySelector('pre')!;
      return {
        scroll: pre.scrollLeft,
        top: pre.getBoundingClientRect().top - ghost.getBoundingClientRect().top,
        clip: getComputedStyle(ghost).clipPath,
      };
    });
    expect(copy.scroll).toBe(scrolled);
    expect(copy.top).toBeGreaterThan(0);
    // The clip starts where the copy's listing body starts, below its title bar.
    expect(Math.abs(parseFloat(copy.clip.replace(/^inset\(/, '')) - copy.top)).toBeLessThanOrEqual(0.5);
  });

  test('the stage, the command copy and the install panel move on the one landing curve', async ({ page }) => {
    // The copy of the previous command exists only during its fade: its curve is read
    // when its animation starts.
    await page.addInitScript(() => {
      document.addEventListener(
        'animationstart',
        (event) => {
          const target = event.target as Element;
          if (target.closest('#install') && target.classList.contains('ghost')) (window as unknown as { __ghostCurve?: string }).__ghostCurve = getComputedStyle(target).animationTimingFunction;
        },
        true,
      );
    });
    await page.goto('en/');
    await ready(page);
    // Declared once the reader changed something: the chooser's listings and the copy of its command.
    await choose(page.locator('#install').getByRole('group', { name: t.framework }), 'React');
    // The copy's animation starts a few milliseconds after the click.
    await page.waitForFunction(() => (window as unknown as { __ghostCurve?: string }).__ghostCurve !== undefined, null, { timeout: 2000 });
    const curve = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const timing = await page.evaluate(() => {
      const style = (selector: string) => {
        const element = document.querySelector(selector);
        return element ? getComputedStyle(element) : null;
      };
      return {
        stage: style('guide-landing-pane .stage')?.animationTimingFunction,
        command: (window as unknown as { __ghostCurve?: string }).__ghostCurve,
        panel: style('#install .stack.live > .cell')?.transitionTimingFunction,
      };
    });
    expect(timing).toEqual({ stage: curve, command: curve, panel: `${curve}, ${curve}` });
  });

  test('a container change replays only that container', async ({ page }) => {
    await page.addInitScript(() => {
      const starts: { name: string; lang: string | null }[] = [];
      (window as unknown as { __paneStarts: typeof starts }).__paneStarts = starts;
      document.addEventListener(
        'animationstart',
        (event) => starts.push({ name: event.animationName, lang: (event.target as Element).getAttribute('lang') }),
        true,
      );
    });
    await page.goto('en/');
    await ready(page);
    await settled(page, 5000);
    await page.evaluate(() => (window as unknown as { __paneStarts: unknown[] }).__paneStarts.splice(0));
    await choose(page.getByRole('group', { name: t.density }), 'Compact');
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __paneStarts: { name: string; lang: string | null }[] }).__paneStarts.filter((s) => s.name.includes('guide-pane-change'))))
      // On the English page the controls start on container A (Arabic).
      .toEqual([{ name: expect.stringContaining('guide-pane-change'), lang: 'ar' }]);
  });
});
