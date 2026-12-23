// The four adapters show the same carousel, so their tests share these checks. Each test file mounts its own adapter.
import { expect, it, vi } from 'vitest';
import { countListeners, FakeResizeObserver, report, stubObservers, watched } from './layout.js';
import { drag, giveSize, send, slowly, type Point } from './swipe.js';

export interface CarouselGiven { count?: number; index?: number; loop?: boolean; swipe?: boolean; slidesPerView?: 1 | 2 | 3 | 4; peek?: boolean }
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
export const carouselTexts = { label: 'News', previousLabel: 'Previous slide', nextLabel: 'Next slide', indicatorsLabel: 'Choose a slide', getSlideLabel: '{position} of {total}', getPageLabel: 'Page {page} of {pages}', emptyLabel: 'No news' };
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
const press = (target: Element, clientX = 0) => { const event = new MouseEvent('click', { bubbles: true, cancelable: true, clientX }); target.dispatchEvent(event); return event; };
const dots = (root: HTMLElement) => [...root.querySelectorAll<HTMLButtonElement>('.hw-carousel-dot')].filter(dot => !dot.hidden);
/** The names of the dots, with a star at the one of the page in view. */
const dotNames = (root: HTMLElement) => dots(root).map(dot => `${dot.getAttribute('aria-label')}${dot.getAttribute('aria-current') === 'true' ? '*' : ''}`);
const arrows = (root: HTMLElement) => [find<HTMLButtonElement>(root, '[data-hw-previous]'), find<HTMLButtonElement>(root, '[data-hw-next]')] as const;
const peeking = (root: HTMLElement) => [...root.querySelectorAll('.hw-carousel-slide')].flatMap((slide, index) => slide.hasAttribute('data-hw-peeking') ? [index] : []);
/** The stylesheet finds room for so many slides after the carousel has got another width. */
const widen = (root: HTMLElement, fit: number) => { find(root, '.hw-carousel-track').style.setProperty('--_hw-carousel-fit', String(fit)); report(FakeResizeObserver, [root]); };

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
    const left = countListeners(), ours = () => left().filter(name => name === 'div:click' || (name.includes('pointer') && !name.startsWith('main:'))); stubObservers();
    const { root, end } = await mount({ count: 3 }); drag(area(root).querySelector('a')!, slowly(-100)); expect(ours()).toContain('div:click'); expect(watched()).toBe(1); end(); expect(ours()).toEqual([]); expect(watched()).toBe(0);
  });

  it('[carousel-slides-per-view] seven slides with three in view start at 0, 3 and 4, and what is outside cannot be used', async () => {
    const { root, run, changed } = await mount({ count: 7, slidesPerView: 3 }), [previous, next] = arrows(root), controls = find(root, '.hw-carousel-controls');
    expect([root.dataset.hwSlidesPerView, controls.dataset.hwSlideCount]).toEqual(['3', '7']); expect(inView(root)).toEqual([0, 1, 2]); expect(dotNames(root)).toEqual(['Page 1 of 3*', 'Page 2 of 3', 'Page 3 of 3']); expect(status(root)).toBe('Page 1 of 3');
    expect([...root.querySelectorAll('.hw-carousel-slide')].map(slide => slide.getAttribute('aria-label'))).toEqual(['1 of 7', '2 of 7', '3 of 7', '4 of 7', '5 of 7', '6 of 7', '7 of 7']); expect(previous.getAttribute('aria-disabled')).toBe('true');
    await run(() => next.click()); expect([inView(root), changed, status(root)]).toEqual([[3, 4, 5], [3], 'Page 2 of 3']); await run(() => next.click()); expect([inView(root), changed, status(root)]).toEqual([[4, 5, 6], [3, 4], 'Page 3 of 3']); expect(root.style.getPropertyValue('--hw-carousel-index')).toBe('4');
    expect([next.getAttribute('aria-disabled'), next.disabled]).toEqual(['true', false]); await run(() => next.click()); expect(changed).toEqual([3, 4]); await run(() => previous.click()); expect(changed).toEqual([3, 4, 3]);
    await run(() => dots(root)[2]!.click()); await run(() => dots(root)[0]!.click()); expect(changed).toEqual([3, 4, 3, 4, 0]); await run(drag(area(root), slowly(-100)).lift); expect(changed.at(-1)).toBe(3); expect(peeking(root)).toEqual([]);
  });

  it('[carousel-slides-per-view] another width keeps the first slide in view and reports nothing, except at the end of the row', async () => {
    stubObservers(); const { root, run, changed } = await mount({ count: 7, slidesPerView: 3 }), [, next] = arrows(root); await run(() => widen(root, 4)); expect(inView(root)).toEqual([0, 1, 2]); await run(() => next.click()); expect(changed).toEqual([3]);
    await run(() => widen(root, 2)); expect([inView(root), dotNames(root)]).toEqual([[3, 4], ['Page 1 of 4', 'Page 2 of 4*', 'Page 3 of 4', 'Page 4 of 4']]); await run(() => widen(root, 1)); expect([inView(root), status(root)]).toEqual([[3], '4 of 7']); expect(dotNames(root)).toEqual(['1 of 7', '2 of 7', '3 of 7', '4 of 7*', '5 of 7', '6 of 7', '7 of 7']); expect(changed).toEqual([3]);
    await run(() => dots(root)[6]!.click()); expect(changed).toEqual([3, 6]); await run(() => widen(root, 3)); expect([inView(root), changed]).toEqual([[4, 5, 6], [3, 6, 4]]); await run(() => widen(root, 1)); expect([inView(root), changed]).toEqual([[4], [3, 6, 4]]);
  });

  it('[carousel-slides-per-view] a carousel starts with the slide of the application, and with loop the last page is followed by the first', async () => {
    const { root, run, changed } = await mount({ count: 5, index: 9, loop: true, slidesPerView: 2 }), [previous, next] = arrows(root); expect([inView(root), status(root), changed]).toEqual([[3, 4], 'Page 3 of 3', []]);
    await run(() => next.click()); await run(() => previous.click()); expect(changed).toEqual([0, 3]); expect(inView(root)).toEqual([3, 4]);
  });

  it('[carousel-slides-per-view] where all slides are in view nothing turns', async () => {
    const { root, run, changed, update } = await mount({ count: 3, slidesPerView: 3, loop: true }); expect(inView(root)).toEqual([0, 1, 2]); expect(arrows(root).map(arrow => arrow.disabled)).toEqual([true, true]); expect(find(root, '.hw-carousel-controls').dataset.hwSlideCount).toBe('3');
    await run(drag(area(root), slowly(-100)).lift); expect(changed).toEqual([]);
    // The application asks for fewer.
    await update({ slidesPerView: 2 }); expect([inView(root), dotNames(root)]).toEqual([[0, 1], ['Page 1 of 2*', 'Page 2 of 2']]); await update({ slidesPerView: 1 }); expect([inView(root), root.hasAttribute('data-hw-slides-per-view'), find(root, '.hw-carousel-controls').hasAttribute('data-hw-slide-count')]).toEqual([[0], false, false]); expect(changed).toEqual([]);
  });

  it('[carousel-slides-per-view] the start of the next slide shows, stays out of reach, and a press on it turns a page', async () => {
    const { root, run, changed } = await mount({ count: 5, slidesPerView: 2, peek: true }), viewport = find(root, '.hw-carousel-viewport'), slides = [...root.querySelectorAll<HTMLElement>('.hw-carousel-slide')]; expect(root.hasAttribute('data-hw-peek')).toBe(true);
    const lay = (first: number, sign = 1) => slides.forEach((slide, index) => { const start = 400 + sign * (index - first) * 100, left = sign > 0 ? start : start - 90; slide.getBoundingClientRect = () => ({ left, right: left + 90, top: 0, bottom: 50, width: 90, height: 50, x: left, y: 0, toJSON: () => ({}) }); });
    lay(0); expect([peeking(root), inView(root)]).toEqual([[2], [0, 1]]); await run(() => press(viewport, 495)); expect(changed).toEqual([]); await run(() => press(slides[1]!.querySelector('a')!, 610)); expect(changed).toEqual([]);
    await run(() => press(viewport, 595)); expect(changed).toEqual([2]); expect(peeking(root)).toEqual([4]); lay(2, -1); await run(() => press(viewport, 595)); expect(changed).toEqual([2]); await run(() => press(find(root, '.hw-carousel-track'), 205)); expect(changed).toEqual([2, 3]);
    expect([peeking(root), inView(root)]).toEqual([[], [3, 4]]); lay(3, -1); await run(() => press(viewport, 205)); expect(changed).toEqual([2, 3]);
  });

  it('[carousel-slides-per-view] a missing name of the pages is reported once, and the pages stay without a name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); const { root, run } = await mount({ count: 5, slidesPerView: 2, getPageLabel: undefined } as CarouselGiven); await run(() => arrows(root)[1].click());
    expect(warn.mock.calls.map(([message]) => String(message)).filter(message => message.includes('getPageLabel'))).toEqual([expect.stringContaining('when slidesPerView is above 1')]); expect(status(root)).toBe(''); expect(dots(root).map(dot => dot.hasAttribute('aria-label'))).toEqual([false, false, false]);
  });
}
