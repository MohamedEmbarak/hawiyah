// The four adapters show the same carousel, so their tests share these checks. Each test file mounts its own adapter.
import { expect, it } from 'vitest';
import { countListeners } from './layout.js';
import { drag, giveSize, send, slowly, type Point } from './swipe.js';

export interface CarouselGiven { count?: number; index?: number; loop?: boolean; swipe?: boolean }
export interface MountedCarousel {
  root: HTMLElement;
  /** The indexes that the component reported. */
  changed: number[];
  /** What the application gives next. */
  update(next: CarouselGiven): Promise<void>;
  /** Runs `step` and lets the adapter show what came of it. */
  run(step: () => void): Promise<void>;
  /** Takes the component away. */
  end(): void;
}
export const carouselTexts = { label: 'News', previousLabel: 'Previous slide', nextLabel: 'Next slide', indicatorsLabel: 'Choose a slide', getSlideLabel: '{position} of {total}', emptyLabel: 'No news' };
/** The content of the slides: a link in each. */
export const slideNames = (count: number) => Array.from({ length: count }, (_, index) => `Story ${index + 1}`);

export const find = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T => { const found = root.querySelector<T>(selector); if (!found) throw new Error(`no ${selector}`); return found; };
/** The positions of the slides that a reader can use. The three ways to take one away always agree. */
export function inView(root: HTMLElement): number[] {
  return [...root.querySelectorAll<HTMLElement>('.hw-carousel-slide')].flatMap((slide, index) => {
    const away = [slide.hidden, slide.inert || slide.hasAttribute('inert'), slide.getAttribute('aria-hidden') === 'true']; expect(new Set(away).size, `slide ${index}`).toBe(1);
    return away[0] ? [] : [index];
  });
}
const dragged = (root: HTMLElement) => [root.hasAttribute('data-hw-swiping'), find(root, '.hw-carousel-track').style.getPropertyValue('--hw-carousel-drag')];
const status = (root: HTMLElement) => find(root, '[role="status"]').textContent;
/** The part of the page that a finger moves, with a width. */
const area = (root: HTMLElement, width = 300) => { const viewport = find(root, '.hw-carousel-viewport'); giveSize(viewport, { clientWidth: width }); return viewport; };
const press = (target: Element) => { const event = new MouseEvent('click', { bubbles: true, cancelable: true }); target.dispatchEvent(event); return event; };

/** The checks of what a carousel does in every adapter. */
export function testCarousel(mount: (given: CarouselGiven) => Promise<MountedCarousel>): void {
  it('[carousel-swipe] the row follows the finger, and a fifth of the width turns one slide with one report', async () => {
    const { root, run, changed } = await mount({ count: 3 }), slide = area(root).querySelector('a')!; let finger = drag(slide, slowly(-60));
    expect(dragged(root)).toEqual([true, '-60px']); expect(inView(root)).toEqual([0]); await run(finger.lift); expect(dragged(root)).toEqual([false, '']); expect(changed).toEqual([]); expect(inView(root)).toEqual([0]);
    finger = drag(slide, slowly(-250)); await run(finger.lift); expect(changed).toEqual([1]); expect(inView(root)).toEqual([1]); expect(status(root)).toBe('2 of 3'); expect(find(root, '.hw-carousel-track').hasAttribute('style')).toBe(false);
    finger = drag(root.querySelectorAll('.hw-carousel-slide a')[1]!, slowly(70)); await run(finger.lift); expect(changed).toEqual([1, 0]); expect(status(root)).toBe('1 of 3');
  });

  it('[carousel-swipe] a short swipe that ends fast turns too, and the focus stays where it is', async () => {
    const { root, run, changed } = await mount({ count: 3 }), slide = area(root).querySelector('a')!, next = find(root, '[data-hw-next]'); next.focus();
    const quick: Point[] = [[200, 50, 0], [180, 50, 30], [165, 50, 80]]; await run(drag(slide, quick).lift); expect(changed).toEqual([1]); expect(document.activeElement).toBe(next);
    await run(drag(slide, [[200, 50, 0], [180, 50, 30], [165, 50, 80], [165, 50, 400]]).lift); expect(changed).toEqual([1]);
  });

  it('[carousel-swipe] where the row ends it follows a third of the way and returns, and with loop it goes on', async () => {
    const { root, run, changed, update } = await mount({ count: 3 }), slide = area(root).querySelector('a')!; let finger = drag(slide, slowly(150));
    expect(dragged(root)).toEqual([true, '50px']); await run(finger.lift); expect([changed, inView(root)]).toEqual([[], [0]]);
    await update({ loop: true }); finger = drag(slide, slowly(150)); expect(dragged(root)).toEqual([true, '150px']); await run(finger.lift); expect([changed, inView(root)]).toEqual([[2], [2]]);
    const single = await mount({ count: 1, loop: true }); finger = drag(area(single.root).querySelector('a')!, slowly(150)); expect(dragged(single.root)).toEqual([false, '']); await single.run(finger.lift); expect(single.changed).toEqual([]);
  });

  it('[carousel-swipe] turns in the direction of the text', async () => {
    // jsdom does not hand the direction down.
    const { root, run, changed } = await mount({ count: 3 }), viewport = area(root), slide = viewport.querySelector('a')!; root.style.direction = viewport.style.direction = 'rtl';
    await run(drag(slide, slowly(100)).lift); expect(changed).toEqual([1]); await run(drag(slide, slowly(-100)).lift); expect(changed).toEqual([1, 0]);
  });

  it('[carousel-swipe] a press on a link works, and the click that ends a swipe is held back once', async () => {
    const { root, run } = await mount({ count: 3 }), slide = area(root).querySelector('a')!; let heard = 0; root.addEventListener('click', event => { heard += 1; event.preventDefault(); });
    await run(drag(slide, [[200, 50, 0], [204, 50, 60]]).lift); press(slide); expect(heard).toBe(1);
    await run(drag(slide, slowly(-100)).lift); expect(press(slide).defaultPrevented).toBe(true); expect(heard).toBe(1); press(slide); expect(heard).toBe(2);
  });

  it('[carousel-swipe] is off where the application says so, on the way down the page, and with a second finger', async () => {
    const { root, run, changed, update } = await mount({ count: 3, swipe: false }), slide = area(root).querySelector('a')!; expect(root.dataset.hwSwipe).toBe('false');
    await run(drag(slide, slowly(-100)).lift); expect([changed, dragged(root)]).toEqual([[], [false, '']]);
    await update({ swipe: true }); expect(root.hasAttribute('data-hw-swipe')).toBe(false); await run(drag(slide, [[200, 50, 0], [195, 90, 100], [60, 95, 400]]).lift); expect(changed).toEqual([]);
    slide.setAttribute('data-hw-no-swipe', ''); await run(drag(slide, slowly(-100)).lift); expect(changed).toEqual([]); slide.removeAttribute('data-hw-no-swipe');
    const finger = drag(slide, slowly(-100)); expect(dragged(root)).toEqual([true, '-100px']); await run(() => { send(document.body, 'pointerdown', [10, 10, 1100], { pointerId: 2 }); }); expect(dragged(root)).toEqual([false, '']); await run(finger.lift); expect([changed, inView(root)]).toEqual([[], [0]]);
  });

  it('[carousel-swipe] leaves no listener behind, also when it goes in the middle of a swipe', async () => {
    // React listens on the element it renders into, which is a main in these tests, for as long as that exists.
    const left = countListeners(), ours = () => left().filter(name => name.includes('pointer') && !name.startsWith('main:'));
    const { root, end } = await mount({ count: 3 }); drag(area(root).querySelector('a')!, slowly(-100)); expect(ours()).not.toEqual([]); end(); expect(ours()).toEqual([]);
  });
}
