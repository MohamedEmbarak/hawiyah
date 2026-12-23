'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';
import { bindCarousel, getCarouselState, getCarouselVisible } from '@hawiyah/core/internal';
import type { CarouselMotion, CarouselState } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { cssValue, cx, rootLabel, text, useControllable, useControlRef } from './shared.js';
import type { RootName } from './shared.js';

interface CarouselBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'onChange'> {
  slides: readonly ReactNode[]; index?: number; defaultIndex?: number;
  onIndexChange?: (index: number) => void; previousLabel?: string; nextLabel?: string;
  /** Name of each slide, and of each indicator and the live status while one slide is in view; `position` is one-based. */
  getSlideLabel?: string | ((position: number, total: number) => string); loop?: boolean;
  /** How many slides stand side by side at most: two from 40rem of the width of the carousel, three from 64rem, four from
   * 80rem. `index` is the first one in view, and the arrows, the indicators and a swipe turn a page. Default 1. */
  slidesPerView?: 1 | 2 | 3 | 4;
  /** Name of each indicator and the live status while several slides are in view, "Page {page} of {pages}". Required with
   * `slidesPerView` above 1. */
  getPageLabel?: string | ((page: number, pages: number) => string);
  /** Shows the start of the next slide at the end of the row; a press on it turns a page. Default false. */
  peek?: boolean;
  emptyLabel: string; carouselDescription?: string; slideDescription?: string;
  /** Whether a finger or a pen turns the slides. Default true. */
  swipe?: boolean;
}
/** `indicatorsLabel` names the indicator group and is required unless `showIndicators` is false. */
export type CarouselProps = CarouselBaseProps & RootName & { showIndicators?: boolean; indicatorsLabel?: string };
export function Carousel({ slides, label, index, defaultIndex = 0, onIndexChange,
  previousLabel, nextLabel, getSlideLabel, loop = false, showIndicators = true, indicatorsLabel, emptyLabel,
  carouselDescription, slideDescription, swipe = true, slidesPerView = 1, getPageLabel, peek = false, className, style, ref, ...props
}: CarouselProps) {
  const most = getCarouselVisible(slidesPerView), several = most > 1;
  const copy = { label: rootLabel('Carousel', props, label), previous: text('Carousel', 'previousLabel', previousLabel), next: text('Carousel', 'nextLabel', nextLabel), slide: text('Carousel', 'getSlideLabel', getSlideLabel), empty: text('Carousel', 'emptyLabel', emptyLabel), indicators: showIndicators ? text('Carousel', 'indicatorsLabel', indicatorsLabel, 'showIndicators is on') : undefined, page: several ? text('Carousel', 'getPageLabel', getPageLabel, 'slidesPerView is above 1') : undefined };
  const slideLabel = (number: number) => copy.slide?.(number + 1, total) || undefined;
  const [stored, setIndex] = useControllable(index, defaultIndex, onIndexChange);
  const total = slides.length;
  // Unknown on the server and in the first render, when the stylesheet alone lays the slides out.
  const [fit, setFit] = useState<number>();
  const stateOf = (held: number) => getCarouselState(held, total, getCarouselVisible(most, fit), loop);
  const state = stateOf(stored), current = state.index, end = current + state.visible;
  const pageLabel = (page: number) => state.visible > 1 ? copy.page?.(page + 1, state.starts.length) || undefined : slideLabel(state.starts[page]!);
  const [root, attach] = useControlRef<HTMLElement>(ref), track = useRef<HTMLDivElement>(null);
  useEffect(() => { cssValue('--hw-carousel-index', current).ref(root.current); }, [root, current]);
  const select = (request: (from: CarouselState) => number | undefined) => setIndex(held => {
    const from = stateOf(held), next = request(from);
    return next === undefined || next === from.index ? held : next;
  });
  // Another width keeps the first slide in view, except at the end of the row.
  const widen = (room: number) => { const visible = getCarouselVisible(most, room); if (visible !== state.visible) setIndex(getCarouselState(current, total, visible, loop).index); };
  const latest = useRef({ state, swipe, select, widen }); latest.current = { state, swipe, select, widen };
  const motion = useRef<CarouselMotion>(undefined);
  useLayoutEffect(() => {
    const bound = motion.current = bindCarousel(root.current!, track.current!, {
      getState: () => latest.current.state, canSwipe: () => latest.current.swipe,
      onTurn: direction => latest.current.select(from => direction > 0 ? from.next : from.previous),
      onFit: (room, first) => { setFit(room); if (!first) latest.current.widen(room); },
    });
    return bound.destroy;
  }, [root]);
  useLayoutEffect(() => motion.current!.measure(), [most]);
  return <section {...props} ref={attach} className={cx('hw-carousel', className)} data-hw-carousel-ready="" data-hw-swipe={swipe ? undefined : 'false'} data-hw-slides-per-view={several ? most : undefined} data-hw-peek={peek ? '' : undefined} style={{...style, '--hw-carousel-index': current} as CSSProperties} role="region" aria-roledescription={carouselDescription || undefined} aria-label={copy.label}>
    <div className="hw-carousel-viewport hw-carousel-slides"><div className="hw-carousel-track" ref={track}>{slides.map((slide, number) => {
      const away = number < current || number >= end;
      return <div className="hw-carousel-slide" key={number} role="group" aria-roledescription={slideDescription || undefined} aria-label={slideLabel(number)} hidden={away} inert={away} aria-hidden={away ? 'true' : undefined} data-hw-peeking={peek && number === end ? '' : undefined}>{slide}</div>;
    })}</div>{!total && copy.empty && <p className="hw-carousel-empty">{copy.empty}</p>}</div>
    <div className="hw-carousel-controls hw-inline" data-hw-slide-count={several ? total : undefined}>
      {showIndicators && total > 0 && <div className="hw-carousel-pagination" role="group" aria-label={copy.indicators}>{state.starts.map((start, page) => <button className="hw-carousel-dot" key={page} type="button" aria-label={pageLabel(page)} aria-current={page === state.page ? 'true' : undefined} onClick={() => select(() => start)} />)}</div>}
      <div className="hw-carousel-arrows"><Button className="hw-carousel-arrow" variant="secondary" type="button" data-hw-previous="" aria-label={copy.previous} disabled={state.starts.length < 2} aria-disabled={state.starts.length > 1 && state.previous === undefined ? true : undefined} onClick={() => select(from => from.previous)} /><Button className="hw-carousel-arrow" variant="secondary" type="button" data-hw-next="" aria-label={copy.next} disabled={state.starts.length < 2} aria-disabled={state.starts.length > 1 && state.next === undefined ? true : undefined} onClick={() => select(from => from.next)} /></div>
      <span className="hw-carousel-status hw-sr-only" role="status" aria-live="polite">{total ? pageLabel(state.page) : copy.empty}</span>
    </div>
  </section>;
}
