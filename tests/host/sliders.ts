// What slider.spec.ts and range-slider.spec.ts share: where a thumb stands, moving it with the pointer, what the component
// reported, and which part of a track the browser has painted in the colour of the brand.
import { expect, type Locator, type Page } from '@playwright/test';
import { middleRow, paintedColour, section, type Adapter } from './support';

/** The size of a thumb in px, and how far its colour reaches from its centre, as slider.css draws them. */
export const THUMB = 20, REACH = 9.5;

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

/** Whether two painted colours are the same to the eye: where a round line ends, the browser mixes it with what lies beside it. */
const alike = (one: string, other: string) => { const [a, b] = [one, other].map((colour) => colour.split(',').map(Number)); return a!.every((value, index) => Math.abs(value - b![index]!) <= 48); };

/** From where to where the middle line of an element is painted in the brand colour, in px from the side on which the scale
 * begins. A thumb counts: it reaches 8px from its centre, and with the line around it 11px. */
export async function painted(page: Page, track: Locator): Promise<[number, number]> {
  await page.mouse.move(0, 0);
  const { colour, width, rtl } = await track.evaluate((node) => ({ colour: getComputedStyle(node).getPropertyValue('--hw-color-primary').trim(), width: node.getBoundingClientRect().width, rtl: getComputedStyle(node).direction === 'rtl' }));
  const brand = await paintedColour(page, colour), row = await middleRow(page, await track.screenshot({ animations: 'disabled' })), scale = row.length / width;
  const found = row.flatMap((pixel, index) => alike(pixel, brand) ? [index / scale] : []); expect(found, `${colour} on the track`).not.toEqual([]);
  const first = found[0]!, last = found.at(-1)! + 1 / scale;
  return rtl ? [width - last, width - first] : [first, last];
}

/** Whether the focus ring stands to the left and to the right of a thumb. slider.css draws it 13 to 15px from the centre. */
export async function ringBeside(page: Page, input: Locator): Promise<[left: boolean, right: boolean]> {
  await input.scrollIntoViewIfNeeded();
  const ring = await paintedColour(page, await input.evaluate((node) => getComputedStyle(node).getPropertyValue('--hw-color-focus-contrast').trim())), { x, y } = await centre(input), reach = 18;
  const row = await middleRow(page, await page.screenshot({ clip: { x: x - reach, y: y - 1.5, width: reach * 2, height: 3 }, animations: 'disabled' })), scale = row.length / (reach * 2);
  const seen = (from: number, to: number) => row.slice(Math.floor((reach + from) * scale), Math.ceil((reach + to) * scale)).some((pixel) => alike(pixel, ring));
  return [seen(-17, -12), seen(12, 17)];
}
