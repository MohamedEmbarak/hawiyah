import { expect, type Page, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';

const gaps: unknown = JSON.parse(readFileSync(new URL('./gaps.json', import.meta.url), 'utf8'));

export type Adapter = 'vanilla' | 'react' | 'vue' | 'angular';
export const ADAPTERS: readonly Adapter[] = ['vanilla', 'react', 'vue', 'angular'];

export interface OpenOptions {
  lang?: 'ar' | 'en';
  dir?: 'rtl' | 'ltr';
  mode?: 'light' | 'dark';
  adapters?: readonly Adapter[];
  viewport?: { width: number; height: number };
  /** What the case itself reads from the address. */
  params?: Record<string, string>;
}

/** Opens one fixture case and waits until every requested adapter has mounted. */
export async function openCase(page: Page, id: string, options: OpenOptions = {}): Promise<void> {
  const lang = options.lang ?? 'en';
  const params = new URLSearchParams({
    case: id,
    lang,
    dir: options.dir ?? (lang === 'ar' ? 'rtl' : 'ltr'),
    mode: options.mode ?? 'light',
    adapters: (options.adapters ?? ADAPTERS).join(','),
    ...options.params,
  });
  if (options.viewport) await page.setViewportSize(options.viewport);
  const errors: string[] = [];
  const output: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => output.push(`${message.type()}: ${message.text()}`));
  await page.goto(`/?${params}`).catch((error: Error) => {
    // The report of a run shows the message only, so it carries what the page said.
    throw new Error(`${error.message}\nConsole of the page: ${output.slice(-10).join(' | ') || 'empty'}`, { cause: error });
  });
  await page.waitForFunction(() => document.body.dataset.fixtureReady === 'true' || document.body.dataset.fixtureError !== undefined);
  const failure = await page.evaluate(() => document.body.dataset.fixtureError ?? null);
  expect(failure, `fixture ${id} failed to mount`).toBeNull();
  expect(errors, `page errors while mounting ${id}`).toEqual([]);
}

/** The section that holds one adapter's rendering. */
export function section(page: Page, adapter: Adapter): Locator {
  return page.locator(`section[data-adapter="${adapter}"]`);
}

interface GapEntry {
  id: string;
  case: string;
  adapter: string;
  observed: string;
  expected: string;
  evidence: string;
}

/**
 * Marks the running test as an expected failure for a known package defect
 * recorded in tests/host/gaps.json. Playwright fails the test once the defect
 * is fixed, which forces the marker and the gaps entry to be removed.
 */
export function knownGap(id: string): GapEntry {
  const entry = (gaps as { gaps: GapEntry[] }).gaps.find((gap) => gap.id === id);
  if (!entry) throw new Error(`tests/host/gaps.json has no entry ${id}.`);
  return entry;
}

/** Computed style values of one element, in a fixed property order. */
export async function computed(locator: Locator, properties: readonly string[], pseudo?: string): Promise<Record<string, string>> {
  return locator.evaluate(
    (node, [names, pseudoElement]) => {
      const style = getComputedStyle(node, pseudoElement ?? undefined);
      return Object.fromEntries((names as string[]).map((name) => [name, style.getPropertyValue(name)]));
    },
    [properties, pseudo ?? null] as const,
  );
}

/** Rounded border box of an element relative to the viewport. */
export async function box(locator: Locator): Promise<{ left: number; top: number; right: number; bottom: number; width: number; height: number }> {
  return locator.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    const round = (value: number) => Math.round(value * 10) / 10;
    return { left: round(rect.left), top: round(rect.top), right: round(rect.right), bottom: round(rect.bottom), width: round(rect.width), height: round(rect.height) };
  });
}

/** Brings up an on-screen keyboard that leaves `height` pixels of the window free, or takes it away with `null`. No browser of a
 * test has one, so the visible part of the window says what it would say on a phone. */
export async function screenKeyboard(page: Page, height: number | null): Promise<void> {
  await page.evaluate((value) => {
    const visual = window.visualViewport!;
    if (value === null) delete (visual as { height?: number }).height;
    else Object.defineProperty(visual, 'height', { configurable: true, value });
    visual.dispatchEvent(new Event('resize'));
  }, height);
}

/** Gives the next programmatic focus the keyboard modality, so :focus-visible matches. */
export async function keyboardFocus(page: Page, locator: Locator): Promise<void> {
  await page.keyboard.press('Shift');
  await locator.focus();
  expect(await locator.evaluate((node) => node.matches(':focus-visible'))).toBe(true);
}

/** Colours (rgba strings) of the middle pixel row of a PNG screenshot, decoded in the page. */
export async function middleRow(page: Page, png: Buffer): Promise<string[]> {
  return page.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const row = Math.floor(image.naturalHeight / 2);
    const data = context.getImageData(0, row, image.naturalWidth, 1).data;
    const colours: string[] = [];
    for (let index = 0; index < data.length; index += 4) colours.push(`${data[index]},${data[index + 1]},${data[index + 2]},${data[index + 3]}`);
    return colours;
  }, png.toString('base64'));
}

/** A colour as the browser paints it on the page. Chromium gives the system colour Highlight an opacity of 80 % on Linux, which its computed value hides. */
export async function paintedColour(page: Page, colour: string): Promise<string> {
  const id = 'painted-colour';
  await page.evaluate(([name, value]) => {
    const probe = document.createElement('i'); probe.id = name!;
    probe.style.cssText = `position: fixed; inset-block-start: 0; inset-inline-start: 0; z-index: 99999; inline-size: 16px; block-size: 16px; background: linear-gradient(${value}, ${value}), Canvas; forced-color-adjust: none`;
    document.body.append(probe);
  }, [id, colour]);
  const row = await middleRow(page, await page.locator(`#${id}`).screenshot());
  await page.locator(`#${id}`).evaluate((node) => node.remove());
  return row[8]!;
}
