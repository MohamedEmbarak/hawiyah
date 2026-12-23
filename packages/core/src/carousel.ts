// What the carousels of the four adapters share: which slides are in view, where the arrows lead, how many slides there is
// room for, and the finger on them.
import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { createSwipe } from './swipe.js';

const DRAG = '--hw-carousel-drag';
const SWIPING = 'data-hw-swiping';
/** What the stylesheet writes on the track: for how many slides side by side the carousel is wide enough. */
const FIT = '--_hw-carousel-fit';
/** The stylesheet puts no more slides side by side. */
const MOST = 4;

export interface CarouselState {
  /** The first slide in view, a whole number inside the row. */
  index: number;
  /** How many slides are in view. */
  visible: number;
  /** The first slide of each page. */
  starts: readonly number[];
  /** The page in view: the last one that starts at `index` or before it. */
  page: number;
  /** The slide to which the previous and the next arrow lead, undefined where the row ends. */
  previous?: number;
  next?: number;
}

/** How many slides are in view: as many as there is room for, and never more than the application asks for. Until the page
 * is measured, and on a server, that is the largest number. */
export function getCarouselVisible(slidesPerView: number, fit = MOST): number {
  return Math.max(1, Math.min(MOST, fit, Number.isFinite(slidesPerView) ? Math.floor(slidesPerView) : 1));
}

/**
 * Where a carousel stands. A page has as many slides as are in view, and the last one ends with the last slide, so it has no
 * empty place: seven slides with three in view start at 0, 3 and 4. With `loop` the arrows go on at the other end.
 */
export function getCarouselState(index: number, total: number, visible: number, loop: boolean): CarouselState {
  const last = Math.max(0, total - visible); const starts: number[] = [];
  for (let start = 0; start < last; start += visible) starts.push(start);
  if (total > 0) starts.push(last);
  const first = Math.max(0, Math.min(last, Number.isFinite(index) ? Math.floor(index) : 0));
  const more = starts.length > 1;
  return {
    index: first, visible, starts, page: Math.max(0, starts.filter(start => start <= first).length - 1),
    previous: starts.filter(start => start < first).at(-1) ?? (loop && more ? last : undefined),
    next: starts.find(start => start > first) ?? (loop && more ? 0 : undefined),
  };
}

export interface CarouselMotionOptions {
  /** What is in view now. */
  getState(): CarouselState;
  /** Whether a finger may turn the slides. Asked at every press. */
  canSwipe(): boolean;
  /** Turns a page, as the arrow of this direction does. */
  onTurn(direction: -1 | 1): void;
  /** There is room for `fit` slides side by side now, from 1 to 4. The `first` report looks at the page as it is; each one after
   * it is a change of the width. A carousel without `data-hw-slides-per-view` gets no report. */
  onFit(fit: number, first: boolean): void;
}
export interface CarouselMotion {
  /** Measures again, after the application has asked for another number of slides. */
  measure(): void;
  destroy(): void;
}

/**
 * Lets a finger or a pen turn the pages of a carousel. While it moves, `root` carries `data-hw-swiping` and `track` the
 * length `--hw-carousel-drag`, to the right, which the stylesheet adds to the place of the row. Both go before `onTurn`, so a
 * carousel whose application keeps the slide returns to it.
 *
 * A press on the start of the slide after the last one in view, which `data-hw-peeking` shows and which is inert, turns a page
 * as well. And it tells how many slides there is room for, which only the stylesheet knows.
 */
export function bindCarousel(root: HTMLElement, track: HTMLElement, { getState, canSwipe, onTurn, onFit }: CarouselMotionOptions): CarouselMotion {
  const view = getView(root); if (!view) return { measure() {}, destroy() {} };
  const viewport = track.parentElement!; const scope = createCleanup(); let fit: number | undefined;
  const measure = () => {
    if (scope.destroyed || !root.hasAttribute('data-hw-slides-per-view')) return;
    // Without the stylesheet there is no number.
    const room = Number(view.getComputedStyle(track).getPropertyValue(FIT)); if (!(room >= 1) || room === fit) return;
    const first = fit === undefined; fit = room; onFit(room, first);
  };
  scope.add(createSwipe(viewport, {
    getIndex: () => getState().index,
    getCount: () => canSwipe() ? getState().starts.length : 0,
    canMove: direction => getState()[direction > 0 ? 'next' : 'previous'] !== undefined,
    onMove(px) { root.setAttribute(SWIPING, ''); writeProperty(track, DRAG, pixels(px)); },
    onEnd(direction) { root.removeAttribute(SWIPING); removeProperties(track, DRAG); if (direction) onTurn(direction); },
  }).destroy);
  scope.listen(viewport, 'click', event => {
    const { target, clientX } = event as MouseEvent; const beside = track.querySelector(':scope > [data-hw-peeking]'); const last = beside?.previousElementSibling;
    // A press on a slide in view is that slide's own, and a key on a control in it has no place on the page.
    if (!last || (target !== viewport && target !== track)) return;
    const { left, right } = last.getBoundingClientRect();
    if (beside.getBoundingClientRect().left > left ? clientX > right : clientX < left) onTurn(1);
  });
  if (view.ResizeObserver) { const width = new view.ResizeObserver(measure); width.observe(root); scope.add(() => width.disconnect()); }
  measure();
  return { measure, destroy: scope.destroy };
}
