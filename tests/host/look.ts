import type { Locator, Page } from '@playwright/test';
import { computed, openCase, section, type Adapter, type OpenOptions } from './support';

/** What the reader sees of one control. Colours are flat: an alpha colour is laid on what is under it. */
export interface Look {
  text: string;
  fill: string;
  edge: string;
  /** What is around the control. */
  around: string;
  cursor: string;
  height: number;
  radius: string;
}
/** The focus ring of one control, with its contrast to what it lies on. */
export interface Ring { style: string; width: string; offset: string; around: number; inside: number }
interface Tools {
  look(element: Element, text?: Element): Look;
  flat(color: string, under: string): string;
  fill(element: Element | null): string;
  token(element: Element, name: string): string;
  /** The box of the first or the last line of the text in an element. */
  line(element: Element, which: 'first' | 'last'): DOMRect;
}
declare global { interface Window { hwLook: Tools } }

/** Opens a case with the measuring functions in the page. Without `motion` a state is complete at once. */
export async function openLook(page: Page, id: string, { motion, ...options }: OpenOptions & { motion?: boolean } = {}): Promise<void> {
  if (!motion) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
    const channels = (color: string) => { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data]; };
    const flat = (color: string, under: string) => { const [r, g, b, alpha] = channels(color), base = channels(under), share = alpha! / 255; return `rgb(${[r, g, b].map((value, index) => Math.round(value! * share + base[index]! * (1 - share))).join(', ')})`; };
    const fill = (element: Element | null): string => element ? flat(getComputedStyle(element).backgroundColor, fill(element.parentElement)) : 'rgb(255, 255, 255)';
    window.hwLook = {
      flat, fill,
      look(element, text = element) {
        const style = getComputedStyle(element), around = fill(element.parentElement), own = fill(element);
        const edge = style.borderInlineStartStyle === 'none' || !Number.parseFloat(style.borderInlineStartWidth) ? own : flat(style.borderInlineStartColor, own);
        return { text: flat(getComputedStyle(text).color, fill(text)), fill: own, edge, around, cursor: style.cursor, height: Math.round(element.getBoundingClientRect().height * 10) / 10, radius: style.borderStartStartRadius };
      },
      token(element, name) { const probe = document.createElement('i'); probe.style.color = `var(--hw-color-${name})`; element.append(probe); const color = flat(getComputedStyle(probe).color, 'rgb(255, 255, 255)'); probe.remove(); return color; },
      line(element, which) {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT), texts: Text[] = [];
        while (walker.nextNode()) if (walker.currentNode.textContent!.trim()) texts.push(walker.currentNode as Text);
        const range = document.createRange(); range.selectNodeContents(texts[which === 'first' ? 0 : texts.length - 1]!);
        const boxes = [...range.getClientRects()].filter((box) => box.width);
        return boxes[which === 'first' ? 0 : boxes.length - 1]!;
      },
    };
  });
  await openCase(page, id, options);
  await page.evaluate(() => document.fonts.ready);
}

/** Puts one theme and one density on the four adapters. */
export async function wear(page: Page, theme: string, density = 'comfortable'): Promise<void> {
  await page.evaluate(([name, size]) => { for (const node of document.querySelectorAll<HTMLElement>('section[data-adapter]')) { node.dataset.hwTheme = name; node.dataset.hwDensity = size; } }, [theme, density]);
}

/** WCAG contrast of two flat colours. */
export function ratio(a: string, b: string): number {
  const luminance = (color: string) => color.match(/\d+/g)!.map((value) => Number(value) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}

/** The look of the first element that `selector` finds in each named box of one adapter. `text` finds the element with its text. */
export async function looks(page: Page, adapter: Adapter, selector: string, text?: string): Promise<Record<string, Look>> {
  return section(page, adapter).evaluate((root, [part, words]) => Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-look]')].flatMap((holder) => {
    const element = holder.querySelector(part!); return element ? [[holder.dataset.look!, window.hwLook.look(element, words ? holder.querySelector(words)! : undefined)]] : [];
  })), [selector, text] as const);
}

/** Colour tokens as flat colours. */
export async function tokens(page: Page, ...names: string[]): Promise<Record<string, string>> {
  return section(page, 'vanilla').evaluate((root, all) => Object.fromEntries(all.map((name) => [name, window.hwLook.token(root, name)])), names);
}

/** Moves the keyboard focus from control to control and reads the ring of each. `drawn` names the ancestor that has the ring. */
export async function rings(page: Page, adapter: Adapter, controls: readonly (readonly [name: string, selector: string, drawn?: string])[]): Promise<Record<string, Ring>> {
  await page.keyboard.press('Shift');
  const found = await section(page, adapter).evaluate((root, all) => all.map(([name, selector, drawn]) => {
    const control = root.querySelector<HTMLElement>(`[data-look="${name}"] ${selector}`)!; control.focus();
    if (!control.matches(':focus-visible')) throw new Error(`${name} has no keyboard focus`);
    const element = drawn ? control.closest(drawn)! : control, style = getComputedStyle(element), around = window.hwLook.fill(element.parentElement), inside = window.hwLook.fill(element);
    return { name, style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset, around: [window.hwLook.flat(style.outlineColor, around), around], inside: [window.hwLook.flat(style.outlineColor, inside), inside] };
  }), controls);
  return Object.fromEntries(found.map(({ name, around, inside, ...ring }) => [name, { ...ring, around: ratio(around[0]!, around[1]!), inside: ratio(inside[0]!, inside[1]!) }]));
}

/** The colours that the browser painted across the starting edge of an element, halfway down, 3px on each side. They are
    pixels of the screen: a line that starts between two CSS pixels would lose its colour in a scaled picture. */
export async function paintedEdge(page: Page, element: Locator): Promise<string[]> {
  await element.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await element.boundingBox())!, { direction } = await computed(element, ['direction']);
  const image = await page.screenshot({ scale: 'device', clip: { x: Math.round(direction === 'rtl' ? x + width : x) - 3, y: Math.round(y + height / 2), width: 6, height: 1 } });
  return page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(await (await fetch(data)).blob()), context = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: 1 }).getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, bitmap.width, 1);
    return Array.from({ length: bitmap.width }, (_, index) => `rgb(${[...pixels.slice(index * 4, index * 4 + 3)].join(', ')})`);
  }, `data:image/png;base64,${image.toString('base64')}`);
}
