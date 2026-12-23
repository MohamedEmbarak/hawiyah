// What slider.spec.ts and range-slider.spec.ts share: where a thumb stands, moving it with the pointer, what the component
// reported, and which part of a track the browser has painted in the colour of the brand.
import { expect, type Locator, type Page } from '@playwright/test';
import { middleRow, paintedColour, section, type Adapter } from './support';

/** The size of a thumb and of the line around it in px, as slider.css draws them. */
export const THUMB = 20, EDGE = 1;

/** The centre of the thumb of a range input on the page, for its value or for another one of its scale. */
export const centre = (input: Locator, value?: number): Promise<{ x: number; y: number }> => input.evaluate((node, [given, size]) => {
  const { min, max, valueAsNumber } = node as HTMLInputElement, box = node.getBoundingClientRect(), share = ((given ?? valueAsNumber) - Number(min || 0)) / (Number(max || 100) - Number(min || 0));
  const from = size! / 2 + share * (box.width - size!);
  return { x: getComputedStyle(node).direction === 'rtl' ? box.right - from : box.left + from, y: box.top + box.height / 2 };
}, [value, THUMB] as const);

/** Presses at one value, moves over the other ones and lets go at the last. The way between two values has steps, as a hand has. */
export async function drag(page: Page, input: Locator, from: number, ...values: number[]): Promise<void> {
  await input.scrollIntoViewIfNeeded();
  const start = await centre(input, from);
  await page.mouse.move(start.x, start.y); await page.mouse.down();
  for (const value of values) { const point = await centre(input, value); await page.mouse.move(point.x, point.y, { steps: 6 }); }
  await page.mouse.up();
}

/** What one component of the case has reported since the last call, in order. */
export const reported = (page: Page, adapter: Adapter, id: string): Promise<[kind: string, value: unknown][]> => section(page, adapter).locator('.fixture-root').evaluate((root, name) => {
  const lines = (root.dataset.fixtureLog ?? '').split('\n').filter(Boolean); root.dataset.fixtureLog = lines.filter((line) => !line.startsWith(`${name} `)).map((line) => `${line}\n`).join('');
  return lines.filter((line) => line.startsWith(`${name} `)).map((line) => { const [, kind, value] = /^\S+ (\S+) (.*)$/.exec(line)!; return [kind!, JSON.parse(value!)] as [string, unknown]; });
}, id);

/** From where to where the middle line of an element is painted in the brand colour, in px from the side on which the scale
 * begins. A thumb counts, and it reaches one line further than its size. */
export async function painted(page: Page, track: Locator): Promise<[number, number]> {
  await page.mouse.move(0, 0);
  const { colour, width, rtl } = await track.evaluate((node) => ({ colour: getComputedStyle(node).getPropertyValue('--hw-color-primary').trim(), width: node.getBoundingClientRect().width, rtl: getComputedStyle(node).direction === 'rtl' }));
  const brand = await paintedColour(page, colour), row = await middleRow(page, await track.screenshot({ animations: 'disabled' })), scale = row.length / width;
  const found = row.flatMap((pixel, index) => pixel === brand ? [index / scale] : []); expect(found, `${colour} on the track`).not.toEqual([]);
  const first = found[0]!, last = found.at(-1)! + 1 / scale;
  return rtl ? [width - last, width - first] : [first, last];
}

/** The colours beside the centre of a thumb, `distance` px to the left and to the right of it. */
export async function besideThumb(page: Page, input: Locator, distance: number): Promise<[string, string]> {
  await input.scrollIntoViewIfNeeded();
  const { x, y } = await centre(input), reach = Math.ceil(distance) + 2;
  const row = await middleRow(page, await page.screenshot({ clip: { x: x - reach, y: y - 1.5, width: reach * 2, height: 3 }, animations: 'disabled' })), scale = row.length / (reach * 2);
  return [row[Math.floor((reach - distance) * scale)]!, row[Math.floor((reach + distance) * scale)]!];
}
