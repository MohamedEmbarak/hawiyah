import { expect, type Locator, type Page } from '@playwright/test';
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
/** The focus ring of one control with its colour, its contrast to what it lies on, the edge of the focused control, and the texts beside the control that the ring covers. */
export interface Ring { ring: { style: string; width: string; offset: string }; color: string; edge: string; around: number; inside: number; covers: string[] }
/** The text of a label, a hint or an error, and its distance to what is above it; for a label, to what is below it. */
export interface Words { text: string; gap: number }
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

/** What another adapter must show too. Each browser counts a height in fractions of a pixel of its own, which change with the place on the page. */
export function like(all: Record<string, Look>): Record<string, Look> {
  return Object.fromEntries(Object.entries(all).map(([name, look]) => [name, { ...look, height: expect.closeTo(look.height, 0) as unknown as number }]));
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
    const color = window.hwLook.flat(style.outlineColor, inside);
    const own = element.getBoundingClientRect(), reach = Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth), walker = document.createTreeWalker(element.closest('[data-look]')!, NodeFilter.SHOW_TEXT), covers: string[] = [];
    while (walker.nextNode()) {
      const text = walker.currentNode, range = document.createRange(); range.selectNodeContents(text);
      if (text.textContent!.trim() && !element.contains(text) && !text.parentElement!.closest('.hw-sr-only') && [...range.getClientRects()].some((box) => Math.min(box.right, own.right + reach) - Math.max(box.left, own.left - reach) > 0.5 && Math.min(box.bottom, own.bottom + reach) - Math.max(box.top, own.top - reach) > 0.5)) covers.push(text.textContent!.trim());
    }
    return { name, ring: { style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset }, color, edge: window.hwLook.look(element).edge, covers, around: [window.hwLook.flat(style.outlineColor, around), around], inside: [color, inside] };
  }), controls);
  return Object.fromEntries(found.map(({ name, around, inside, ...rest }) => [name, { ...rest, around: ratio(around[0]!, around[1]!), inside: ratio(inside[0]!, inside[1]!) }]));
}

/** The label, the hint and the error in each named box whose name ends in `state`. */
export async function wording(page: Page, adapter: Adapter, state: string): Promise<Record<string, Record<'label' | 'hint' | 'error', Words | null>>> {
  return section(page, adapter).evaluate((root, end) => Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-look]')].filter((holder) => holder.dataset.look!.endsWith(` ${end}`)).map((holder) => {
    const seen = [...holder.querySelectorAll('*')].filter((element) => element.getClientRects().length && !element.closest('.hw-sr-only'));
    const part = (selector: string, side: 'above' | 'below') => {
      const element = holder.querySelector(selector); if (!element) return null;
      const style = getComputedStyle(element), { top, bottom } = element.getBoundingClientRect();
      const boxes = seen.filter((other) => element.compareDocumentPosition(other) === (side === 'above' ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING)).map((other) => other.getBoundingClientRect());
      return { text: `${style.fontSize}/${style.lineHeight} ${style.fontWeight} ${style.color}`, gap: Math.round(side === 'above' ? top - Math.max(...boxes.map((box) => box.bottom)) : Math.min(...boxes.map((box) => box.top)) - bottom) };
    };
    return [holder.dataset.look!, { label: part('legend, .hw-label', 'below'), hint: part('.hw-hint', 'above'), error: part('.hw-error', 'above') }];
  })), state);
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

/** Whether one of the painted colours is `color`. On a curve, a browser that draws without a graphics card mixes a tenth of the ground into it. */
export function painted(colors: readonly string[], color: string): boolean {
  const channels = (value: string) => value.match(/\d+/g)!.map(Number), wanted = channels(color);
  return colors.some((value) => channels(value).every((channel, index) => Math.abs(channel - wanted[index]!) <= 24));
}
