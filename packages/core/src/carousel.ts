// What the carousels of the four adapters share: which slide is in view, where the arrows lead, and the finger on the slides.
import { pixels, removeProperties, writeProperty } from './custom-properties.js';
import { createSwipe } from './swipe.js';

const DRAG = '--hw-carousel-drag';
const SWIPING = 'data-hw-swiping';

export interface CarouselState {
  /** The first slide in view, a whole number inside the row. */
  index: number;
  /** The first slide of each page. */
  starts: readonly number[];
  /** The page in view: the last one that starts at `index` or before it. */
  page: number;
  /** The slide to which the previous and the next arrow lead, undefined where the row ends. */
  previous?: number;
  next?: number;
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
    index: first, starts, page: Math.max(0, starts.filter(start => start <= first).length - 1),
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
}

/**
 * Lets a finger or a pen turn the pages of a carousel. While it moves, `root` carries `data-hw-swiping` and `track` the
 * length `--hw-carousel-drag`, to the right, which the stylesheet adds to the place of the row. Both go before `onTurn`, so a
 * carousel whose application keeps the slide returns to it.
 */
export function bindCarousel(root: HTMLElement, track: HTMLElement, { getState, canSwipe, onTurn }: CarouselMotionOptions): { destroy(): void } {
  return createSwipe(track.parentElement!, {
    getIndex: () => getState().index,
    getCount: () => canSwipe() ? getState().starts.length : 0,
    canMove: direction => getState()[direction > 0 ? 'next' : 'previous'] !== undefined,
    onMove(px) { root.setAttribute(SWIPING, ''); writeProperty(track, DRAG, pixels(px)); },
    onEnd(direction) { root.removeAttribute(SWIPING); removeProperties(track, DRAG); if (direction) onTurn(direction); },
  });
}
